// Shared by every spec. Accounts come from the backend seed (`pnpm e2e:reset`), all with the same password.
export const SEED_PASSWORD = '123456';

/** The backend that `pnpm e2e` starts against the E2E database. */
const API_URL = 'http://localhost:3001';

export const CREADOR_ROSARIO = {
  email: 'creador.rosario@dswdiscover.com',
  password: SEED_PASSWORD,
};

/** Signs in through the login modal, as a visitor would, and closes the welcome message. */
export function iniciarSesion({ email, password }: { email: string; password: string }) {
  cy.visit('/');
  cy.get('.loginButton').first().click();
  cy.get('input[type="email"]').type(email);
  cy.get('input[type="password"]').type(password);
  cy.get('form button[type="submit"]').click();
  cy.contains('button', 'Comenzar a explorar').click();
}

interface PuntoDeLaApi {
  id: number;
  nombre: string;
  lat?: number;
  lng?: number;
}

/** Looks a point of interest up by name through the API, to get its id and coordinates. */
export function puntoPorNombre(nombre: string) {
  return cy
    .request<{ data: PuntoDeLaApi[] }>(`${API_URL}/api/puntosDeInteres`)
    .then(({ body }) => {
      const punto = body.data.find((p) => p.nombre === nombre);
      expect(punto, `punto "${nombre}" en la base E2E`).to.not.equal(undefined);
      return punto as PuntoDeLaApi;
    });
}
