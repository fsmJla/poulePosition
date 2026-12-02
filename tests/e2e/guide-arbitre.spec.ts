// US-215 : guide de l'arbitre (planche 66, panneaux B1 et B2) : « ? » sur les matchs de la piste, retour sans perte,
// lien public `/aide/arbitre` sans compte, lecture hors ligne, pas de « ? » pendant la saisie d'un match.
import { expect, test } from '@playwright/test';
import { entrerArbitre, poulesLancees, telephone } from './saisie-outils';

test('US-215 CA-4 : le lien public ouvre le guide sans compte', async ({ page }) => {
  await page.goto('/aide/arbitre');
  await expect(page).toHaveURL(/\/aide\/arbitre$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide de l’arbitre');
  await expect(page.getByRole('heading', { level: 2, name: 'Saisir un score' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Saisie suspendue' })).toBeVisible();
  // Sur le lien public, il n'y a pas de saisie où revenir.
  await expect(page.getByRole('button', { name: /Retour à la saisie/ })).toHaveCount(0);
});

test('US-215 CA-1 à CA-3 et hors ligne : « ? » ouvre le guide sur les matchs de la piste, le retour ne perd rien @reel', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont simulés dans le projet « pc »');
  test.setTimeout(180_000);
  const { arbitres } = await poulesLancees(page, 6);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  await entrerArbitre(arbitre, arbitres, 'Paul Girard', 1);
  const saisir = arbitre.getByRole('button', { name: 'Saisir le score' }).first();
  await expect(saisir).toBeVisible({ timeout: 30_000 });
  const guide = arbitre.getByRole('dialog', { name: 'Guide de l’arbitre' });

  // CA-1 : « ? » ouvre le guide, au format smartphone, avec « ‹ Retour à la saisie ».
  await arbitre.getByRole('button', { name: 'Guide de l’arbitre' }).click();
  await expect(guide.getByRole('heading', { level: 1 })).toHaveText('Guide de l’arbitre');
  await expect(guide.getByRole('heading', { level: 2, name: 'Le mode arbitrage' })).toBeVisible();
  const largeurs = await arbitre.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(largeurs[0]).toBeLessThanOrEqual(largeurs[1] as number);

  // CA-3 : le retour ramène aux matchs de la piste, telle qu'on l'avait quittée.
  await guide.getByRole('button', { name: '‹ Retour à la saisie' }).click();
  await expect(guide).toHaveCount(0);
  await expect(saisir).toBeVisible();
  await expect(arbitre.getByText('Piste 1 · Poule 1')).toBeVisible();

  // Pas de « ? » pendant la saisie d'un match : on ne quitte pas un match par erreur.
  await saisir.click();
  await expect(arbitre.getByRole('button', { name: 'Envoyer à la table' })).toBeVisible();
  await expect(arbitre.getByRole('button', { name: 'Guide de l’arbitre' })).toHaveCount(0);
  await arbitre.getByRole('button', { name: 'Retour', exact: true }).click();

  // Hors ligne : le guide fait partie de l'application déjà chargée.
  await contexte.setOffline(true);
  await arbitre.getByRole('button', { name: 'Guide de l’arbitre' }).click();
  await expect(guide.getByRole('heading', { level: 2, name: 'Saisie suspendue' })).toBeVisible();
  await contexte.setOffline(false);
  await contexte.close();
});
