import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Chauffeur } from '../domaine/index.js';
import { hacherMotDePasse, verifierMotDePasse } from './mot-de-passe.js';
import { Role } from './roles.js';
import { normaliserTelephone } from './telephone.js';

export const ECHECS_AVANT_BLOCAGE = 5;
export const DUREE_BLOCAGE_MS = 15 * 60 * 1000;

const IDENTIFIANTS_INCORRECTS = 'Téléphone ou mot de passe incorrect.';

@Injectable()
export class AuthService {
  // Empreinte factice : un numéro inconnu coûte le même temps de calcul qu'un numéro connu.
  private readonly empreinteFactice = hacherMotDePasse('mot-de-passe-factice');

  constructor(
    private readonly ds: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async connecterChauffeur(
    telephoneSaisi: string,
    motDePasse: string,
    maintenant = new Date(),
  ): Promise<{ jeton: string }> {
    const telephone = normaliserTelephone(telephoneSaisi);
    const chauffeur = telephone
      ? await this.ds.getRepository(Chauffeur).findOneBy({ telephone })
      : null;
    if (!chauffeur) {
      await verifierMotDePasse(motDePasse, await this.empreinteFactice);
      throw new UnauthorizedException(IDENTIFIANTS_INCORRECTS);
    }
    if (chauffeur.bloqueJusqua && chauffeur.bloqueJusqua > maintenant) {
      throw this.compteBloque(chauffeur.bloqueJusqua);
    }
    if (!(await verifierMotDePasse(motDePasse, chauffeur.motDePasseHash))) {
      // Compteur incrémenté en une seule requête : deux échecs simultanés comptent pour deux.
      const [lignes] = (await this.ds.query(
        `UPDATE chauffeur
            SET echecs_connexion = CASE WHEN echecs_connexion + 1 >= $2 THEN 0 ELSE echecs_connexion + 1 END,
                bloque_jusqua    = CASE WHEN echecs_connexion + 1 >= $2 THEN $3::timestamptz ELSE bloque_jusqua END
          WHERE id = $1
      RETURNING bloque_jusqua`,
        [chauffeur.id, ECHECS_AVANT_BLOCAGE, new Date(maintenant.getTime() + DUREE_BLOCAGE_MS)],
      )) as [{ bloque_jusqua: Date | null }[], number];
      const bloqueJusqua = lignes[0]?.bloque_jusqua;
      if (bloqueJusqua && bloqueJusqua > maintenant) {
        throw this.compteBloque(bloqueJusqua);
      }
      throw new UnauthorizedException(IDENTIFIANTS_INCORRECTS);
    }
    await this.ds.query(
      'UPDATE chauffeur SET echecs_connexion = 0, bloque_jusqua = NULL WHERE id = $1',
      [chauffeur.id],
    );
    return { jeton: await this.signer(chauffeur.id, 'chauffeur') };
  }

  /**
   * Session voyageur identifiée par le numéro de téléphone (nécessaire aux alertes SMS).
   * La vérification du numéro par code SMS arrive avec US01.
   */
  async ouvrirSessionVoyageur(telephoneSaisi: string): Promise<{ jeton: string }> {
    const telephone = normaliserTelephone(telephoneSaisi);
    if (!telephone) {
      throw new HttpException('Numéro de téléphone tunisien invalide.', HttpStatus.BAD_REQUEST);
    }
    const [voyageur] = (await this.ds.query(
      `INSERT INTO voyageur (telephone) VALUES ($1)
       ON CONFLICT (telephone) DO UPDATE SET telephone = EXCLUDED.telephone
       RETURNING id`,
      [telephone],
    )) as { id: number }[];
    return { jeton: await this.signer(voyageur.id, 'voyageur') };
  }

  private signer(id: number, role: Role): Promise<string> {
    return this.jwt.signAsync({ sub: id, role });
  }

  private compteBloque(jusqua: Date): HttpException {
    const heure = jusqua.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
    return new HttpException(
      { message: `Trop d'échecs : compte bloqué jusqu'à ${heure}.`, bloqueJusqua: jusqua },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
