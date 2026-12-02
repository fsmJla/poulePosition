// Captures du manuel utilisateur (US-210) : `npm run manuel:captures` ; tutoriels vidéo (US-216) : `npm run manuel:videos`. Lancé à la main quand l'interface change, jamais
// en CI ni contre la preview (quota des Durable Objects). Serveur et application dédiés (ports 8793 et 4283, build dans
// `app/dist-manuel`), avec un club de démonstration neuf à chaque lancement (CLUB_ID unique) : les captures ne montrent
// que des données inventées, jamais le club des E2E.
import { defineConfig, devices } from '@playwright/test';
import { PORT_APP_MANUEL, PORT_SERVEUR_MANUEL, SECRET_INSTALLATION_MANUEL } from './tests/manuel/demonstration';

if (process.env.BASE_URL || process.env.CI) {
  throw new Error('Les captures du manuel se produisent en local seulement (US-210).');
}

const club = `demonstration-${Date.now()}`;

export default defineConfig({
  testDir: 'tests/manuel',
  // Les captures partagent le club de démonstration : une à la fois, dans l'ordre.
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  timeout: 300_000,
  projects: [
    { name: 'captures', testMatch: 'captures.manuel.ts' },
    // US-216 : actions ralenties, pour qu'on les suive à l'écran.
    { name: 'videos', testMatch: 'videos.manuel.ts', use: { launchOptions: { slowMo: 250 } } },
  ],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT_APP_MANUEL}`,
    colorScheme: 'light',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  },
  webServer: [
    {
      command:
        `npm exec -w serveur -- wrangler dev --port ${PORT_SERVEUR_MANUEL} --persist-to .wrangler/manuel --var CLUB_ID:${club} ` +
        `--var POIVRE:poivre-manuel --var SECRET_INSTALLATION:${SECRET_INSTALLATION_MANUEL} --var SECRET_SESSION:session-manuel`,
      url: `http://localhost:${PORT_SERVEUR_MANUEL}/sante`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command:
        `npm exec -w app -- vite build --outDir dist-manuel && ` +
        `npm exec -w app -- vite preview --outDir dist-manuel --port ${PORT_APP_MANUEL} --strictPort`,
      url: `http://localhost:${PORT_APP_MANUEL}`,
      env: { VITE_URL_SERVEUR: `ws://localhost:${PORT_SERVEUR_MANUEL}` },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
