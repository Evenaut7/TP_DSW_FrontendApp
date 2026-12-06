# Trabajo Practico Desarrollo de Software <p> - Aplicacion Frontend

## Profesores

- Meca, Adrian
- Tabacman, Ricardo

## Integrantes

- Joaquin Murua
- Valentino Laveggi
- Gabriel Romero (com 304)

# 🗺️ TP DSW - Frontend App

Repositorio frontend para el Trabajo Práctico de DSW. Esta aplicación web permite a los usuarios visualizar, explorar y conocer detalles sobre diferentes Puntos de Interés (PDI) a través de un mapa interactivo.

🔗 **Backend asociado:** [TP_DSW_BackendApp](https://github.com/Evenaut7/TP_DSW_BackendApp)

🔗 **Demo en vivo:** [tp-dsw-frontend-app.vercel.app](https://tp-dsw-frontend-app.vercel.app)

---

## ✨ Características Principales

* **Mapa Interactivo:** Visualización de Puntos de Interés geolocalizados utilizando MapLibre GL.
* **Información Detallada:** Popups informativos integrados en el mapa con imágenes, descripciones y enlaces a los detalles de cada PDI.
* **Diseño Responsivo:** Interfaz construida con Tailwind CSS, optimizada para funcionar tanto en dispositivos móviles como en escritorio.
* **Gestión de Estado y API:** Consumo de la API REST del backend mediante custom hooks (`useApiGet`).
* **Manejo de Errores:** Modales personalizados para feedback visual durante la carga o ante fallos de red.

## 🛠️ Tecnologías Utilizadas

* **[React 18](https://react.dev/)** - Biblioteca principal para la construcción de interfaces.
* **[TypeScript](https://www.typescriptlang.org/)** - Tipado estático para mayor seguridad y mantenibilidad del código.
* **[Vite](https://vitejs.dev/)** - Herramienta de empaquetado y servidor de desarrollo ultrarrápido.
* **[MapLibre GL JS](https://maplibre.org/)** - Renderizado de mapas vectoriales interactivos.
* **[Tailwind CSS](https://tailwindcss.com/)** - Framework de CSS utility-first para estilos rápidos y a medida.

## 📦 Scripts Disponibles

* `npm run dev`: Inicia el servidor de desarrollo de Vite.
* `npm run build`: Compila la aplicación para producción (TypeScript + Vite).
* `npm run lint`: Ejecuta ESLint para analizar el código en busca de problemas.
* `npm run preview`: Previsualiza localmente el build generado para producción.

## 📱 Probar desde el celular

1. Iniciar el backend en el puerto 3000.
2. En VS Code, reenviar **solo el puerto 5173** (pestaña *Ports*) y copiar su dirección.
3. Iniciar el frontend indicando esa dirección:

   ```bash
   TUNNEL_URL=https://<direccion-del-tunel>-5173.brs.devtunnels.ms pnpm dev
   ```

Con `TUNNEL_URL`, Vite reenvía `/api` y `/public` al backend local, por lo que no hace falta publicar el puerto 3000. Sin esa variable, el comportamiento es el habitual.

> El túnel da acceso a la API y a sus datos: conviene mantenerlo privado y cerrarlo al terminar.

## 📁 Estructura del Proyecto

```text
src/
├── assets/         # Imágenes, iconos y otros archivos estáticos
├── components/     # Componentes reutilizables de React (Navbar, Modales, etc.)
├── pages/          # Vistas principales de la aplicación (MapPage, etc.)
├── utils/          # Utilidades, custom hooks (api.ts) y helpers
├── App.tsx         # Componente raíz y enrutamiento
├── main.tsx        # Punto de entrada de la aplicación
└── index.css       # Estilos globales (Tailwind imports)
```

*Proyecto desarrollado para la cátedra de DSW.*


## 🧪 Tests E2E (Cypress)

Recorren la aplicación real sobre una base propia, `travel_e2e`, con su propio back (puerto 3001) y front (puerto 5174), así que se pueden correr con el entorno de desarrollo encendido.

**Requisitos:** Chrome instalado, el repo del backend como carpeta hermana (`../TP_DSW_BackendApp`) y la base creada una vez con `crear-base-e2e.sh`.

| Comando | Qué hace |
|---|---|
| `pnpm e2e` | Resetea y puebla `travel_e2e`, levanta back y front, corre los tests y los apaga. |
| `pnpm e2e:ui` | Lo mismo que `pnpm e2e`, pero abre la ventana de Cypress para ver y repetir los tests; al cerrarla apaga los servidores. |
| `pnpm e2e:open` | Abre la interfaz de Cypress (antes levantar `pnpm --dir ../TP_DSW_BackendApp start:e2e` y `pnpm e2e:front`). |

Casos cubiertos (`cypress/e2e/evento-agenda-mapa.cy.ts`): un creador inicia sesión, crea un evento, lo encuentra en Eventos, lo agenda y verifica el enlace a Google Calendar; y el mapa de OpenStreetMap muestra los puntos y abre uno desde su popup.
