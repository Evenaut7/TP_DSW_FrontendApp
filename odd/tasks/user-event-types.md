# User and event types

Branch: `feat/user-event-types` in both repos, one commit per task; push and PR only when the user asks (ask-on-risk). Backend runner: mocha, unit files only (`integration.test.ts` writes to a database). Frontend: typecheck, lint, build (no test runner). Design: `../../../DISENO-usuarios-eventos.md` (project root, outside the repos).

## Specs

- S1 (database): a machine working on the branch sets `DEV_DB_NAME=traveldb_dev`, a copy of `traveldb`; `main` ignores it and keeps using `traveldb`. Without the variable the branch behaves like `main`. The real database is backed up before the merged code first starts.
- S2 (user permissions): anonymous register only creates `usuario` or private `creador`; an admin creates any type. Editing: the user or an admin; `tipo` and `tipoCreador`: admin only. Delete and list: admin. Read one: the user or an admin.
- S3 (user types): `tipoCreador` is `privado` or `municipal`, only for `creador`; a creator without it counts as private. Locality is required at registration.
  - **RN02**: Un usuario puede ser **cliente** o **creador**, pero no ambos.
  - **RN07**: Un creador puede ser **municipal** o **privado**, no ambos.
  - **RN08**: Todo usuario (cliente o creador) debe pertenecer a **una única localidad**.
  - **RN37**: Una localidad tiene **un único usuario creador municipal**.
- S4 (events base; amended by L12: a creator manages only the own events on a public point, and the point page shows whether it is "Privado" or "Estatal" and lets creators add events on public ones): `tipo` is `noPeriodico` (default), `periodico` or `festividad`; `creador` is stored; type and point cannot change; only known fields are applied; description up to 255. One function computes the next occurrence; none means history. Agreed: one point per event (RN18 allows several).
  - **RN13**: Si el punto de interés es público, **cualquier creador** puede gestionar eventos en él.
  - **RN14**: Si el punto de interés es privado, **solo su dueño (creador privado)** puede gestionar eventos allí.
  - **RN18**: Un evento ocurre en **uno o varios puntos de interés** y tiene un **creador**.
  - **RN20**: Un evento puede ser **periódico, no periódico o festividad**.
  - **RN21**: Un evento tiene **fecha y hora de inicio y de fin**.
- S5 (festivities): repeat every year on the same day; description required, image optional; an admin may create one naming the municipal creator.
  - **RN23**: Las **festividades** son eventos creados exclusivamente por **creadores municipales**.
  - **RN24**: Un creador municipal solo puede gestionar festividades **dentro de su propia localidad**.
  - **RN25**: Las festividades pueden realizarse en puntos de interés **públicos o privados** de su localidad.
  - **RN26**: Una festividad requiere **descripción obligatoria**; la **imagen es opcional**.
- S6 (periodic): `dias` (1-7), `abreFeriado` (shown only), optional `repiteHasta` (not in the DER).
- S7 (optional): several dates for non periodic events.

Assumptions: the open decisions of design section 8 follow the proposed answers until the group says otherwise. Adding `fechaDeAgregacion` is out of scope.

## Tasks

| ID | Task | Specs | Repo | Status |
|---|---|---|---|---|
| T0.1 | Separate database for the branch | S1 | back | done, `2962fc0` |
| T0.2 | Permissions to register, edit, delete and read users | S2 | back | done, `b9c94f9` and fix `ed68f4a` |
| T0.3 | Adapt the screens that use users | S2 | front | done, with this file; browser test pending |
| T1.1 | `tipoCreador`, one municipal per locality, required locality, rejected changes | S3 | back | done, `22d10e2` |
| T1.2 | User administration: private or municipal, Cliente label | S3 | front | done, `9887358`; browser test pending |
| T1.3 | Registration with locality, seed data | S3 | both | done: seed in `22d10e2`, form with this file; browser test pending |
| T2.1 | `tipo` and `creador`, validation by type, restricted edit | S4 | back | done, `a3d6601` (only `noPeriodico` is accepted for now) |
| T2.2 | RN13 and RN14 permissions; no role change with upcoming events | S4 | back | done, `a3d6601` |
| T2.3 | Next occurrence and `proxima` in responses | S4 | back | done, `fa9a63a` |
| T2.4 | Point type badge, event actions by permission, creator picker for admins | S4 | front | done, `b7669a6`; browser test pending. Reading `proxima` goes with T2.3 |
| T3.1 | Festivity: permissions, locality, optional image | S5 | back | done, `fa9a63a` |
| T3.2 | Yearly repetition and email notice | S5 | back | done, `fa9a63a` |
| T3.3 | Step by step event form with type and image | S5 | front | done, `d0f5ca8`; browser test pending |
| T3.4 | Show festivities: lists, agenda, history, calendar | S5 | front | done, `d0f5ca8`; browser test pending |
| T4.1 | Periodic: fields, calculation, email notice | S6 | back | done, `e7ff9ed` |
| T4.2 | Periodic form | S6 | front | done, `7637946`; browser test pending |
| T4.3 | Show the repetition: lists, agenda, calendar | S6 | front | done, `7637946`; browser test pending |
| T5.1 | Optional: several dates | S7 | back | pending |
| T5.2 | Optional: several dates | S7 | front | pending |

All tasks run inline.

## Log

- L1 (2026-11-30): "Avanzá con el dieño de usuarios y de eventos. Yo tengo que avanzar con otras cosas. Planifica y diseña, todvía no apliques nd"
- L2 (2026-11-30): "Bien. Ahora sí, para estos cambios vamos a trabajar en branch y las vamos a terminar publicando. Con rspecto a RN18, lo charlé con los chicos y acordamos un solo lugar por evento."
- L3 (2026-11-30): "qué sería T0.1 resguardo y modo seguro q impide borrar? se me ocurre crear una branch, que al iniciar cree una base de datos nueva par alos campos nuevos"
- L4 (2026-11-30): accepted a one-time copy `traveldb_dev` instead of creating it on every start (the app's database user cannot create databases): "dale, avancemos"
- T0.1 (2026-11-30): 73 unit tests and build pass; the branch resolves `traveldb_dev`. `crear-base-dev.sh` (project root, outside the repos) tested against a temporary MySQL server: copy, grants, row counts, refusal to overwrite.
- T0.1 (2026-11-30): the user ran the script; 12 tables match, the app user connects to `traveldb_dev`, no pending schema changes.
- L5 (2026-11-30): "mandale" (start T0.2).
- T0.2: RED 12 failing, GREEN 97 unit tests; integration test 5 passing against `traveldb_dev`; build ok.
- T0.3: only the users page (restricted screen before the list error) and the point editor (users loaded for admins only) needed changes.
- L6 (2026-11-30): native review of the backend granted ("Revisar este cambio"), lineage `review-cf6a9e315a2e7f93`: closed as escalated.
- Review finding (R1-001/R3-001), reproduced: `PUT /api/usuarios/500e-2` passed as user 5 and loaded user 500, including with an admin id. Fixed in `ed68f4a` (RED 5 failing, GREEN 103 unit tests, build ok). The fix was not reviewed again.
- Review finding (R1-002/R3-002): the branch ignores `DB_NAME`. Expected by S1: restore `process.env.DB_NAME || 'traveldb'` before publishing or merging.
- L7 (2026-11-30): "listo genial, lo probe, sigamos" (phase 0 tested by the user; the offered independent verifier was not requested).
- T1.1: RED 17 failing, GREEN 122 unit tests, integration 5 passing against `traveldb_dev` (column `tipo_creador` already applied), build ok. Rejecting changes to a municipal creator with festivities moves to T3.1.
- T1.2, T1.3: typecheck, lint and build ok.
- L8 (2026-11-30): native review of phases 0-1 granted ("Revisar este cambio"), lineage `review-16c9c6aa409d530f`: correction for R1-001/R3-001, then approved and acknowledged.
- L9 (2026-11-30): "vamos con la A": the branch uses the copy only when the environment sets `DEV_DB_NAME` (S1 amended; the user added it to `.env`). Commit `0c6ddc9`; nothing to revert before publishing.
- R1-002 fixed in `92cc2cc` (RED 1 failing, then green), not reviewed yet. Open warnings: R3-002 an invalid session cookie may block registration; R3-003 concurrent writes could create two municipal creators in a locality.
- L10 (2026-11-30): frontend review granted ("Revisar este cambio"), lineage `review-a7cbab0e77420198`: approved and acknowledged. Open: R3-001 registration shows no loading or error state for the locality list; R3-002 (suggestion) editing an account without a locality requires choosing one (none exists in the data).
- L11 (2026-11-30): "Hay un error al editar el dueño de un PDI [...] me dice que \"El usuario es obligatorio\"" and "dale, limita a solo creadores." Tested by the user; backend `2ea4ed8` (138 unit tests), frontend `4abaf6b`.
- L12 (2026-11-30): "Tmb tenemos que solucionar cómo podemos hacer que un creador de contenido pueda crear un evento aunque no tenga PDI propios. Se me ocurre que en el listado de /pdi/:id a partir de ahora muestre un cartel al lado del titulo que sea \"privado\" o \"estatal\". [...] en caso de ser un usuario creador, en la seccion de \"Próximos eventos\" del PDI, que esté la posibilidad de crear un nuevo evento (claramente solo en los PDI estatales). Algo que va a tener q ser obligatorio es que un creador cualquiera puede crear, EDITAR, y PODER BORRAR sus propios eventos en un pdi estatal a pesar de no ser dueño."
- L13 (2026-11-30): "dale, vamos con la A": an account with upcoming events cannot stop being a creator until they are deleted or handed to another creator.
- Found, not fixed: deleting a user who owns points removes favorites, agenda and reviews before the database rejects it; a role change reaches the session token up to 7 days later.
- T2.1, T2.2: RED 11 failing, GREEN 159 unit tests, build ok. Event permissions read the role from the database. T2.4: typecheck, lint, build and 14 permission cases ok.
- L14 (2026-11-30): backend review of phase 2 granted ("Revisar este cambio"), lineage `review-86588471d34581e0`: approved and acknowledged. R3-001 fixed in `998bf7d` (RED 2 failing, then 159 passing). Open: R1-001 (suggestion) the municipal locality rule reads the role from the session token.
- L15 (2026-11-30): frontend review of phase 2 granted ("Revisar este cambio"), lineage `review-ee00d09d22d9583b`: R3-001 (removing the creator was silently ignored) corrected in `5d2d092`, then approved and acknowledged. Open: R3-002 the form sends the current creator for non-admins (the backend accepts the unchanged value, covered by a test); R3-003 no notice if the creator list fails to load; R3-004 the screen permission rules have no committed test (no frontend runner).
- L16 (2026-11-30): "genial, lo de eliminacion de usuraios bloqueado por eventos próximos anda. commitea" and "arranca con la sigueitne fase". Fixes committed (tag removal, user deletion). The step form was proposed and accepted with the phase.
- Decision to confirm (amends the design and S5): festivities belong to the municipal office of their locality. Whoever holds it manages them, so they do not block a role change or a deletion (blocking would deadlock: one municipal creator per locality, so there is nobody to hand them to first). An admin who creates one has the locality's municipal creator assigned.
- Phase 3: backend RED (module missing), GREEN 189 unit tests, build ok; frontend typecheck, lint, build and 12 rule cases ok. `recur=RRULE:FREQ=YEARLY` in the calendar link is untried.
- L17 (2026-11-30): backend review of phase 3 granted ("Revisar este cambio"), lineage `review-8ef2ac1e321ea818`: approved and acknowledged. R3-001 (multi day festivities drifted across February) and R3-002 (missing update tests) addressed in `097258f` and `9288d19`, which also covers an end on 29 February (194 unit tests). Neither commit was reviewed.
- L18 (2026-11-30): "Dale, genial. TODO ESTO DEJALO ANOTADO EN UNA FICHA." Confirms that festivities do not block a role change or a deletion. Notion Ficha 18 created.
- L19 (2026-11-30): "tildalos en notion, y continuemos con la fsae 4 para terminar lo de evento periódico. Ya probe y valide lo de festividades" (Cliente, Creador, Municipal and Privado ticked in Notion).
- Phase 4: backend RED 16 failing, GREEN 221 unit tests, build ok; frontend typecheck, lint, build and 12 display cases ok. Weekly `recur`/`ctz` in the calendar link is untried. Role change and deletion now compute each next occurrence.
- L20 (2026-11-30): "Si funciona. Commit" (periodic events tested by the user in the browser). Phases 0-4 are done; the optional phase 5 stays pending. Next: merge into `main`, backing up the real database first.
- Engram mirror pending: the workspace resolves to two projects.
