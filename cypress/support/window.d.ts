import type { Map } from 'maplibre-gl';

declare global {
  interface Window {
    /** The map of the /map page, only set when Cypress runs the app. */
    __discoverMap?: Map;
  }
}
