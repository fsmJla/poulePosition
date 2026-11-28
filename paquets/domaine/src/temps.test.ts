import { describe, expect, it } from 'vitest';
import { formuleParDefaut, modificationFormule, validerFormule } from './epreuve';
import { appliquer, projectionVide, verifierEvenement, type Evenement } from './journal';
import { memesTemps, periodesParDefaut, TEMPS_PAR_DEFAUT, tempsDe, tempsValides } from './temps';
import { tempsDeLaVue, vueSaisie } from './vue-saisie';

const reglage = { poules: 2, periode: 2, periodes: 2, repos: 1, relais: 3 };

describe('US-161 temps de match', () => {
  it('CA-1 : une formule sans temps (d’avant US-161) prend ceux du règlement FIE', () => {
    expect(tempsDe(formuleParDefaut('individuelle'))).toEqual({
      poules: 3,
      periode: 3,
      periodes: 3,
      repos: 1,
      relais: 3,
    });
    expect(tempsDe({ touchesTableau: 10 }).periodes).toBe(2);
  });

  it('CA-1 : une période par tranche de 5 touches, de 1 à 3', () => {
    expect([1, 5, 6, 10, 15, 45].map(periodesParDefaut)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('CA-1 : le nombre de périodes suit les touches tant qu’il n’est pas réglé', () => {
    expect(tempsDe({ touchesTableau: 10, temps: { ...TEMPS_PAR_DEFAUT, poules: 2 } }).periodes).toBe(2);
    expect(tempsDe({ touchesTableau: 10, temps: { ...TEMPS_PAR_DEFAUT, periodes: 3 } }).periodes).toBe(3);
  });

  it('CA-2 : bornes des réglages', () => {
    expect(tempsValides(reglage)).toBe(true);
    expect(tempsValides({ ...reglage, periodes: null })).toBe(true);
    expect(tempsValides({ ...reglage, repos: 0 })).toBe(true);
    expect(tempsValides({ ...reglage, poules: 0 })).toBe(false);
    expect(tempsValides({ ...reglage, periode: 10 })).toBe(false);
    expect(tempsValides({ ...reglage, periodes: 4 })).toBe(false);
    expect(tempsValides({ ...reglage, repos: 6 })).toBe(false);
    expect(tempsValides({ ...reglage, relais: 2.5 })).toBe(false);
    expect(tempsValides({ ...reglage, poules: '3' })).toBe(false);
    expect(tempsValides({ poules: 3 })).toBe(false);
    expect(tempsValides({ ...reglage, autre: 1 })).toBe(false);
    expect(tempsValides(null)).toBe(false);
    expect(tempsValides([])).toBe(false);
  });

  it('CA-2 : seul un changement de temps entre dans la modification ; un temps hors bornes est refusé', () => {
    const courante = formuleParDefaut('individuelle');
    expect(modificationFormule(courante, { ...courante, temps: TEMPS_PAR_DEFAUT })).toEqual({});
    expect(modificationFormule(courante, { ...courante, temps: reglage })).toEqual({ temps: reglage });
    expect(memesTemps(undefined, TEMPS_PAR_DEFAUT)).toBe(true);
    expect(validerFormule({ temps: reglage })).toBeNull();
    expect(validerFormule({ temps: { ...reglage, poules: 12 } })).toBe('TEMPS_INVALIDES');
  });

  it('CA-2 : le journal enregistre les temps de la formule', () => {
    const base = {
      epreuveId: 'c1',
      clubId: 'pessac',
      version: 1,
      date: 1,
      auteur: 'a@b.fr',
      source: 'clavier',
    } as const;
    const creation = {
      ...base,
      seq: 1,
      type: 'EpreuveCreee',
      donnees: {
        nom: 'Sabre M13',
        arme: 'sabre',
        typeEpreuve: 'individuelle',
        categorie: 'M13',
        sexe: 'dames',
        date: null,
        horaires: { appel: null, scratch: null, debutPoules: null },
        lieu: null,
        commentaire: null,
        rattachement: { competitionId: 'cp' },
      },
    } as Evenement;
    const projection = appliquer(projectionVide(), creation);
    const proposition = { type: 'FormuleModifiee', donnees: { temps: reglage } } as const;
    expect(verifierEvenement(projection, proposition)).toBeNull();
    const apres = appliquer(projection, { ...base, seq: 2, ...proposition } as Evenement);
    expect(tempsDe(apres.epreuve!.formule)).toEqual(reglage);
    // CA-3 : la vue de saisie porte les temps.
    expect(vueSaisie(apres.epreuve!).temps).toEqual(reglage);
  });

  it('CA-3 : une vue d’un pilote d’avant US-161 donne les temps par défaut', () => {
    expect(tempsDeLaVue({ tableau: { touches: 10, taille: 8, matchs: [] } })).toEqual({
      poules: 3,
      periode: 3,
      periodes: 2,
      repos: 1,
      relais: 3,
    });
    expect(tempsDeLaVue({}).periodes).toBe(3);
    expect(tempsDeLaVue({ temps: { ...reglage, periodes: 1 } }).periodes).toBe(1);
  });
});
