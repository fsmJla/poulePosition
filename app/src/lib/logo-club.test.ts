import { describe, expect, it } from 'vitest';
import type { FichierJoint } from '@poule-position/protocole';
import { contenuLogo } from './logo-club';

const fichier = (
  proprietaire: FichierJoint['proprietaire'],
  proprietaireId: string,
  sorte: FichierJoint['sorte'],
  nom: string,
) =>
  ({ proprietaire, proprietaireId, sorte, nom, type: 'png', taille: 1, ajouteLe: 0, ajoutePar: 'x' }) as FichierJoint;

const chaine = [
  { proprietaire: 'epreuve' as const, id: 'e' },
  { proprietaire: 'competition' as const, id: 'c' },
  { proprietaire: 'manifestation' as const, id: 'm' },
];

describe('logo du club (US-173 CA-3)', () => {
  it('hérité de la compétition ou de la manifestation ; son contenu vient du client', async () => {
    const lus: string[] = [];
    const client = {
      lister: async () => ({
        ok: true as const,
        fichiers: [fichier('manifestation', 'm', 'logo', 'logo-m'), fichier('competition', 'c', 'affiche', 'a')],
      }),
      contenu: async (nom: string) => {
        lus.push(nom);
        return new Blob([nom]);
      },
    };
    expect(await contenuLogo(client, chaine)).toBeInstanceOf(Blob);
    expect(lus).toEqual(['logo-m']);
  });

  it('hors ligne, depuis la dernière copie ; sans logo ou en erreur : null', async () => {
    const contenu = async () => new Blob(['x']);
    const horsLigne = {
      lister: async () => ({
        ok: false as const,
        erreur: 'HORS_LIGNE' as const,
        copie: { cle: 'unique', copieLe: 0, fichiers: [fichier('competition', 'c', 'logo', 'logo-c')] },
      }),
      contenu,
    };
    expect(await contenuLogo(horsLigne as never, chaine)).toBeInstanceOf(Blob);
    expect(
      await contenuLogo({ lister: async () => ({ ok: true as const, fichiers: [] }), contenu }, chaine),
    ).toBeNull();
    expect(
      await contenuLogo(
        {
          lister: async () => {
            throw new Error('IndexedDB');
          },
          contenu,
        },
        chaine,
      ),
    ).toBeNull();
  });
});
