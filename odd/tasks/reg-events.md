# REG events: integration, notification email, listing
Unattended run on 2026-11-28 until 20:30. Commits on branches only: no merge to `main`, no push.
Branches: frontend `feat/reg-events` (worktree `wt-front-reg`), backend `feat/event-notification` (worktree `wt-back-event-mail`).

## Specs
- S1: integrate `feat/eventos-crud` and use the same notifications as the point of interest screens.
- S2: creating an event emails the users who have the point of interest in their favorites; a mail failure or missing mail settings never fails the creation.
- S3: event creation validates who may create (proposal RN13/RN14): an admin always; a creator on a public point (`privado` false) or on a point they own; anybody else is rejected.
- S4: "`Listado de Evento` => Detalle muestra nombre del evento, una imagen de la actividad, tipo de evento, fecha más próxima y horario." Assumptions accepted by the user: the image is the point of interest image; the type is the event tags.
- Out of scope: favorite events list (RN22 conflict), new database fields.

## Tasks
- T1 (S1) inline: done, 4ea4111 and 87e08b5.
- T2 (S2, S3) delegated (parallel unit, backend): done, backend 2184e5d; verification pending.
- T3 (S4) delegated (parallel unit, frontend): done, ae52b0e; verification pending.
- T4: independent verification, commits, Notion ficha: pending.

## Log
- L1 (2026-11-28, user, verbatim): "Deja programadas las tareas entonces para poder avavnzar. Configura que las tareas puedan relizar commits en branches así no se qeudan colgando esperando mi aprobación, ya q no vuelvo hasta las 20.30"
- L2: plan accepted earlier: integration, create event plus mail with create permission, event listing, then commits and Notion ficha. Mail credentials are loaded by the user into the backend `.env`.
- L3: backend unit tests 28 passing and build ok, run without a database. `.env.example` was not created (permission denied to the worker); variables are in the backend README. Navbar: creators get the mobile menu below 1050px because the new link wrapped.
