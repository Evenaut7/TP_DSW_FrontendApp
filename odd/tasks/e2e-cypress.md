# E2E con Cypress sobre la base `travel_e2e`
Objetivo: un test E2E de punta a punta (login, crear evento, verlo en próximos, agendar, enlace a Calendar, mapa) sobre una base propia y reproducible.
Ramas: back `feat/e2e-seed`, front `feat/e2e-cypress`. Entrega: la decide el usuario (sin push). Runner: Cypress (front), mocha (back).

## Specs
- S1: "que corra en la bd travel_e2e, despues vemos si aplicamos el seed en la bd principal..." El reseteo se niega a correr si la base no se llama `travel_e2e`.
- S2: "el seed siempre corra antes del test e2e".
- S3: "los usuarios sean los sufucientes para poder estar repartidos por localidades (aprox 5 por localidad, todos con la misma contraseña '123456', y con el dominio del correo 'dswdiscover.com'. Los usuarios de Valentino Laveggi y Joaquin Morua van a tener dominio gmail".
- S4: "haya al menos 5 valoraciones por cada PDI por usuarios de la localidad".
- S5: "Que hayan 3 PDI por localidad, con 3 eventos cada PDI (2 periodicos que se repiten en la semana y 2 no periodicos con fecha de inicio y de fin de diciembre, así todos los PDI tienen al menos un evento como 'historial'" (acordado: 4 eventos por PDI).
- S6: "en los PDI más importantes de cada localida haya al menos 1 o 2 historias".
- S7: "en la localidad de rosario haya una festividad, capaz la navidad el 25 de diciembre, haciendo referencia a una localidad católica que celebra el nacimiento del niño jesús".
- S8: "Desde el login, la creacion, verificacion desde el panel de proximos eventos, y capaz el agendarlo" + "Guardar en agenda con Calendar" + "Integrar PDI y eventos con mapas (acordado: OpenStreetMap, no Google Maps)".
- S9: usar Cypress ("lo lógico o adecuado sería que utilicemos cypress").

## Tasks
- [x] T1 (S3-S7) seed data-driven (`seed.datos.ts`, `seed.poblar.ts`) con 11 tests; back 232 tests y build bien (sin el de integración) — inline
- [x] T1b (S1) `e2e:reset` corrido contra `travel_e2e` real: base reseteada y poblada
- [x] T2 (S1,S2) `e2e:reset` (se niega si `select database()` no es `travel_e2e`) y `start:e2e` (puerto 3001, sin SMTP) probados — inline
- [x] T3 (S8,S9) Cypress 16.5; 2 tests (CUU y mapa) pasan en Chrome — inline
- [x] T4 (S2,S8) `pnpm e2e` (reset + back 3001 + front 5174 + cypress) pasa 2/2 desde base reseteada — inline

## Log
- L1 (2026-12-06) Pedido original: ver S8. Decisión posterior: Cypress; base `travel_e2e`; 4 eventos por PDI.
- Espejo Engram: pendiente (proyecto ambiguo en este workspace).
- 2026-12-06: fechas del seed relativas a la corrida (historial = hoy-5 días, próximo = hoy+14) para que no caduquen; en diciembre caen en diciembre. El admin pasa a dominio dswdiscover.com; Valentino y Joaquín siguen en gmail y Gabriel quedó con su Gmail por una edición manual de `seed.poblar.ts`.
- 2026-12-06: por error se corrió el test de integración del back (escribe y borra `tester@utn.edu.ar`) contra la base de `.env`.
- 2026-12-06: la primera corrida pegó contra el back y el front de desarrollo del usuario (puertos 3000/5173 ocupados). Desde entonces el E2E usa 3001/5174. Electron sin GPU no tiene WebGL: el E2E usa Chrome.
