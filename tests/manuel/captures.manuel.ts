// Captures du manuel (US-210) : un scénario par capture citée dans les chapitres (`![légende](capture:<nom>)`). Lancé
// par `npm run manuel:captures` (playwright.manuel.config.ts), sur le club de démonstration, en mode clair.
import { expect, test, type Page } from '@playwright/test';
import { capturer, connecter, creerClubDemonstration, FORMATS, type Format } from './demonstration';

interface Scenario {
  format: Format;
  /** Amène la page à l'écran à capturer, l'administratrice étant connectée sur l'accueil. */
  preparer: (page: Page) => Promise<void>;
}

/** Une entrée par capture du manuel ; le nom est celui cité par les chapitres. */
export const SCENARIOS: Record<string, Scenario> = {
  'accueil-organisateur': {
    format: 'pc',
    preparer: async (page) => {
      await expect(page.getByText('Week-end des Championnats').first()).toBeVisible({ timeout: 20_000 });
    },
  },
};

test.beforeAll(async () => {
  await creerClubDemonstration();
});

for (const [nom, { format, preparer }] of Object.entries(SCENARIOS)) {
  test(`capture ${nom} (${format})`, async ({ page }) => {
    await page.setViewportSize(FORMATS[format]);
    await connecter(page);
    await preparer(page);
    await capturer(page, nom);
  });
}
