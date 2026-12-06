import { CREADOR_ROSARIO, iniciarSesion, puntoPorNombre } from '../support/e2e';

const PUNTO = 'Parque de la Independencia';

/** YYYY-MM-DD of the day after tomorrow, in the browser's calendar. */
const diaDeAfterTomorrow = () => {
  const dia = new Date();
  dia.setDate(dia.getDate() + 2);
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
};

// Google Calendar wants UTC stamps such as 20261208T210000Z.
const aGoogle = (fecha: string, hora: string) =>
  new Date(`${fecha}T${hora}:00-03:00`).toISOString().replace(/[-:]|\.\d{3}/g, '');

describe('Use case: create an event, find it in the upcoming ones and save it to the agenda', () => {
  it('lets a creator publish an event, see it among the upcoming ones and add it to Google Calendar', () => {
    const titulo = `E2E Feria de otoño ${Date.now()}`;
    const dia = diaDeAfterTomorrow();

    iniciarSesion(CREADOR_ROSARIO);

    // 1. Create the event from the page of a public point of its own locality.
    puntoPorNombre(PUNTO).then((punto) => cy.visit(`/pdi/${punto.id}`));
    cy.contains('button', 'Nuevo evento').click();
    cy.contains('[role="radio"]', 'No periódico').click();
    cy.contains('button', 'Siguiente').click();
    cy.get('input[name="titulo"]').type(titulo);
    cy.get('textarea[name="descripcion"]').type('Feria de productores y música en vivo.');
    cy.contains('button', 'Siguiente').click();
    cy.get('input[name="fecha"]').type(dia);
    cy.get('input[name="horaDesde"]').type('18:00');
    cy.get('input[name="fechaFin"]').type(dia);
    cy.get('input[name="horaHasta"]').type('21:00');
    cy.contains('button', 'Siguiente').click();
    // The step shows a few tags and hides the rest behind "+N más".
    cy.contains('button', /^\+\d+ más$/).click();
    cy.contains('button', '#Familiar').click();
    cy.contains('button', 'Crear evento').click();
    cy.contains('Evento creado').should('be.visible');

    // 2. It shows up in the upcoming events (Rosario is the creator's own locality).
    cy.visit('/eventos');
    cy.contains('button', titulo).should('be.visible').click();

    // 3. Add it to the agenda.
    cy.contains('button', 'Agendar').click();
    cy.contains('Evento agregado a tu agenda').should('be.visible');
    cy.contains('button', 'Quitar de mi agenda').should('be.visible');

    // 4. The agenda lists it, with a link that opens Google Calendar already filled in.
    cy.visit('/agenda');
    cy.contains('h3', titulo).should('be.visible');
    // The link of this event's own card, in case the agenda holds other events.
    cy.contains('h3', titulo)
      .parents()
      .filter((_, tarjeta) => tarjeta.querySelector('a[href*="calendar.google.com"]') !== null)
      .first()
      .contains('a', 'Agregar a Google Calendar')
      .should('have.attr', 'target', '_blank')
      .invoke('attr', 'href')
      .then((href) => {
        const enlace = new URL(href as string);
        expect(enlace.origin + enlace.pathname).to.equal('https://calendar.google.com/calendar/render');
        expect(enlace.searchParams.get('action')).to.equal('TEMPLATE');
        expect(enlace.searchParams.get('text')).to.equal(titulo);
        expect(enlace.searchParams.get('dates')).to.equal(`${aGoogle(dia, '18:00')}/${aGoogle(dia, '21:00')}`);
        expect(enlace.searchParams.get('location')).to.contain(PUNTO).and.to.contain('Rosario');
        // A single event does not repeat.
        expect(enlace.searchParams.has('recur')).to.equal(false);
      });

    // 5. "Ver lugar" goes back to the point where the event happens.
    cy.contains('h3', titulo)
      .parents()
      .filter((_, tarjeta) => tarjeta.querySelector('a[href*="calendar.google.com"]') !== null)
      .first()
      .contains('button', 'Ver lugar')
      .click();
    cy.location('pathname').should('match', /^\/pdi\/\d+$/);
    cy.contains(titulo).should('be.visible');
  });

  it('shows the points of interest on the OpenStreetMap map and opens one from its popup', () => {
    // The map tiles come from OpenStreetMap: a blank tile keeps the test off the network.
    cy.intercept('https://tile.openstreetmap.org/**', { fixture: 'tile.png' }).as('teselas');

    puntoPorNombre(PUNTO).then((punto) => {
      cy.visit('/map');
      cy.get('canvas.maplibregl-canvas').should('be.visible');
      cy.wait('@teselas');

      // The page hands its map to the test only when Cypress is running it (see MapPage).
      cy.window().should((win) => {
        expect(win.__discoverMap?.getLayer('pdis-layer'), 'layer of points').to.not.equal(undefined);
      });
      cy.window().then((win) => {
        const mapa = win.__discoverMap!;
        mapa.jumpTo({ center: [punto.lng as number, punto.lat as number], zoom: 15 });
        return new Cypress.Promise<void>((resolve) => {
          mapa.once('idle', () => resolve());
        }).then(() => mapa.project([punto.lng as number, punto.lat as number]));
      }).then(({ x, y }) => {
        cy.get('canvas.maplibregl-canvas').click(x, y);
      });

      cy.get('.maplibregl-popup').should('contain', PUNTO).and('contain', 'Rosario');
      cy.contains('.maplibregl-popup a', 'Ver detalles').click();
      cy.location('pathname').should('eq', `/pdi/${punto.id}`);
    });
  });
});
