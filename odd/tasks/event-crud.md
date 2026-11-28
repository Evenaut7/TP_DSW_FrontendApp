# Event CRUD cleanup (REG step 1 of 4)
Branch: `feat/eventos-crud` (worktree `wt-front-eventos`), frontend only. Delivery: ask-on-risk.
Status: committed; manual test by the user passed. Not pushed. Commits only when the user asks. No test runner (tests postponed by the user). Checks: tsc, eslint (no new warnings), vite build, mocked browser probe.

## Intent
Leave one tidy, reliable place to manage events, so the REG item "CRUD Evento" can be ticked and the later steps (create + email, listing, favorites) build on it.

## Approaches
- A (chosen by the user): a single page, `/creator/pdi/:id/events`; the embedded list in the PDI editor becomes a button. Least code to maintain; one extra click from the editor.
- B (rejected): keep both screens with a shared list and hook. Keeps convenience; two contexts to adapt and verify.

## Specs
- S1: The existing events page (`/creator/pdi/:id/events`) is the only place to manage events. Remove `ListadoEventosEditable`; the PDI editor shows an "Administrar eventos" button in its place. The back button ("Volver") returns to the screen the user came from, falling back to `/creator`.
- S2: Create, edit and delete report success and failure with the shared toasts and `translateApiError`; no `alert()` and no console-only errors. The form stays open when saving fails.
- S3: Delete uses the shared confirm dialog (`useConfirm`, danger variant), says the event also leaves users' agendas, and asks once. Remove `DeleteEventConfirmationModal`.
- S4: Remove the "Favoritos" button that does nothing from the public event list, and the "Agotado" state, which neither the form nor the backend allows.
- S5: The description is limited to 255 characters in the form (database column size).
- S6: The form has a start date and an end date (end defaults to start). The end must be after the start as date plus time, so events that cross midnight can be saved. Cards show the end date when it differs.

## Non-goals
Backend changes, restyling the events page, create permissions (public/private rule), email, general event listing, favorite events, new entity fields (type, creator, several points of interest), a stepper for the event modal, an unsaved-changes warning in the PDI editor.

## Constraints
- Another session is editing `main`: `ConfirmDialog`, `TagsSelector`, `CreatorDashboard` and `useCreatorDashboard` have uncommitted changes. Do not edit `TagsSelector` or `ConfirmDialog`; rebase on that work once it is committed.

## Tasks
- T1 (S5, S6) inline: form limits and end date. Done, 54ae1cf.
- T2 (S2, S3) inline: toasts and shared confirm dialog on the events page. Done, 54ae1cf.
- T3 (S1, S4) inline: single management place and dead UI removal. Done, c9d5b9a, 54ae1cf (Agotado), 608c1f0.

## Log
- L1 (2026-11-28, user request, verbatim): "quiero que abras un wortree para realizar el CRUD de eventos y emprolijar todo lo referente a ello."
- L2 (2026-11-28): order agreed: CRUD, create + email, listing, favorite events. Backend may be touched (user told the backend teammate); step 1 stays frontend only.
- L3 (2026-11-28): approach A chosen.
- L4 (2026-11-28): evidence from code: `CreatorEventModal` has one date field and requires `horaDesde < horaHasta`, while the seed has an event from 20:00 to 06:00 the next day. `SHOW COLUMNS evento` (run by the user): `descripcion` varchar(255), hours are datetime.
- L5 (2026-11-28, user, verbatim): "Para, porque no hay que crear la rueda. Ya funciona el crear eventos desde la pagina /puntos-de-interes. En cada PDI, hay una opcion de eventos: puedo crear, editar o eliminarlos desde ahi"
- L6 (2026-11-28): trimmed scope proposed (page restyle dropped, S7); user answered "dale".
- L7 (2026-11-28): tsc ok; eslint 0 errors, 9 warnings (same count as baseline); vite build ok; mocked browser probe 26/26 pass. No test-first run (no test runner). Assessment: medium, review_due false (under_budget). Risk: none. Not tested against the real backend.
- L8 (2026-11-28, user, verbatim): "probé y funciona bien, hacé el commit"
