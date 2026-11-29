# Reviews (Comentario CRUD)

Branch: `main` in both repos; no commits until the user asks; no push. Backend runner: mocha (never run `integration.test.ts`: it writes to the real database). Frontend: typecheck, lint, build (no test runner).

## Specs

- S1: No response exposes a user's `password`.
- S2: `POST /api/valoraciones` needs a session; body `puntoDeInteres`, `cantEstrellas` (integer 1-5), `comentario` (required, trimmed, 1-255). The server sets the author and the date, ignoring both in the body. Unknown point: 404.
- S3: "una sola reseña por usuario": a second review of the same point by the same user answers 409.
- S4: `PUT /api/valoraciones/:id` (owner or admin) changes only `cantEstrellas` and `comentario`. `DELETE` stays owner or admin.
- S5: `GET /api/valoraciones` and `/:id` are public and show the author only as `{ id, nombre }`; `?puntoDeInteres=<id>` filters by point.
- S6: The point page has a "Reseñas" section: stars, author, date, text. Without a session, "Escribir reseña" opens the sign-in dialog. A user with a review sees no write button and can edit and delete their own; an admin can delete any. Deleting asks for confirmation. The average and count at the top follow the changes.

Assumption: "Comentario" is the `Valoracion` entity. No schema change; the one-per-user rule is checked by the application (two simultaneous requests could bypass it).

## Tasks

- T1 (S1-S5): backend, inline, implemented, commit `5e95cb9` (backend). RED 10 failing, GREEN 50 unit tests, build ok.
- T2 (S6): frontend, inline, implemented, committed with this file. Typecheck, lint, build ok; browser test pending.

## Log

- L1 (2026-11-29): "dale, arranquemos por Comentario" (accepting: fix the backend, including hiding `password`, then the screen).
- L2 (2026-11-29): proposal accepted: "una sola reseña por usuario, dale".
- Engram mirror pending: the workspace resolves to two projects.
- L3 (decision): text limit is 255, the current column size; 1024 would need a schema change.
- Review: backend granted, approved and acknowledged (`review-0cab3e422afb904b`). Non-blocking warnings: R1-001/R3-002 concurrent duplicate reviews; R3-001 the POST response omits the author name (the page reloads the list); R3-003 `puntoDeInteres` is now a bare id.
- Frontend assessed medium, `under_budget`: no review due.
- L4 (2026-11-29): "Genial, me encantó" and "Commitea".
- Pending: independent verification, push.
