import { defineConfig } from 'cypress';

// The tests run against the `travel_e2e` database: `pnpm e2e` resets and seeds it first.
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5174',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: false,
    defaultCommandTimeout: 8000,
    setupNodeEvents(on) {
      // MapLibre needs WebGL; a machine without a GPU gets it from the software renderer.
      on('before:browser:launch', (_browser, launchOptions) => {
        launchOptions.args.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist');
        return launchOptions;
      });
    },
  },
});
