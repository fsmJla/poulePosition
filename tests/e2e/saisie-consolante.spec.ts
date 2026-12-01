// Diffusion des matchs de classement et de la consolante (US-191) : l'arbitre voit sur son smartphone le match de la
// consolante appelé sur sa piste, avec le nom de son tableau, et le saisit aux touches de classement.
import { expect, test, type Page } from '@playwright/test';
import type { Proposition } from '@poule-position/domaine';
import { seConnecter } from './compte';
import { entrerArbitre, telephone } from './saisie-outils';
import { importerEpreuve, nomDe, ordreDesQualifiees, ouvrirTableau, poulesJouees } from './tableau-outils';

/**
 * PC pilote : 6 qualifiées (rangs 1 et 2 exempts), consolante en 10 touches ; les deux matchs du premier tour joués
 * (4 bat 5, 3 bat 6) ; la finale de la consolante (5 contre 6) appelée sur la piste 1, l'épreuve envoyée au serveur.
 */
async function consolanteAppelee(page: Page) {
  await seConnecter(page);
  const poules = poulesJouees({ nombre: 6 });
  const q = ordreDesQualifiees(poules);
  const score = (match: string, a: number, b: number): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: 15, touchesB: 9 },
  });
  const adresse = await importerEpreuve(page, [
    ...poules,
    { type: 'FormuleModifiee', donnees: { consolante: true, touchesClassement: 10 } },
    { type: 'TableauCree', donnees: { qualifies: q } },
    score('8-2', 4, 5),
    score('8-3', 3, 6),
    { type: 'MatchTableauAppele', donnees: { match: 'c-2-1', piste: 1 } },
  ]);
  await page.locator('[data-reprise]').getByRole('button', { name: 'Prendre la main et envoyer' }).click();
  await expect(page.locator('[data-retour="reprise"]')).toContainText('Main prise', { timeout: 20_000 });
  await page.goto(`${adresse}/parametres`);
  const acces = page.getByRole('region', { name: 'Accès par QR code' });
  await expect(acces.getByLabel('Lien des arbitres')).toHaveText(/#j=/, { timeout: 20_000 });
  const arbitres = (await acces.getByLabel('Lien des arbitres').textContent()) as string;
  await page.goto(adresse);
  await ouvrirTableau(page);
  return { arbitres, nom: (rang: number) => nomDe(q[rang - 1]!) };
}

test('US-191 CA-1 : le match de la consolante se voit et se saisit sur le smartphone, en 10 touches', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const { arbitres, nom } = await consolanteAppelee(page);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    const tableau = arbitre.getByRole('region', { name: 'Tableau' });
    await expect(tableau).toContainText('Consolante · Finale', { timeout: 20_000 });
    await tableau.getByRole('button', { name: /^Saisir le score : / }).click();
    await expect(arbitre.getByText(/^Piste 1 · .+ · en 10 touches$/)).toBeVisible();
    // Un pavé de 11 boutons (0 à 9 et « V »).
    const pave = arbitre.getByRole('group', { name: /^Score de / });
    await expect(pave.getByRole('button')).toHaveCount(11);
    await pave.getByRole('button', { name: /^V pour / }).click();
    await pave.getByRole('button', { name: /^4 pour / }).click();
    await arbitre.getByRole('button', { name: 'Envoyer à la table' }).click();
    await expect(arbitre.getByText(/^Enregistré par la table à \d+ h \d{2}$/)).toBeVisible({ timeout: 15_000 });

    // La table l'enregistre dans l'onglet « Consolante ».
    await page
      .getByRole('tablist', { name: 'Tableaux de l’épreuve' })
      .getByRole('tab', { name: /^Consolante/ })
      .click();
    await expect(page.getByRole('tablist', { name: 'Tableaux de l’épreuve' }).getByRole('tab').last()).toHaveText(
      'Consolanteterminé',
      { timeout: 15_000 },
    );
    await expect(page.getByRole('button', { name: new RegExp(`(${nom(5)}|${nom(6)}).*Terminé`) })).toBeVisible();
  } finally {
    await contexte.close();
  }
});
