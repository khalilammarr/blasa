# Guide JIRA du projet Blasa

Fichier généré par `scripts/build.py` : modifiez `data/` ou `config/`, puis relancez le build.

Ce guide met en place dans JIRA exactement ce que décrit le rendu TP2. La consigne du TP exige que le document et le projet JIRA soient cohérents. Si vous faites autrement à une étape, reportez-le dans `data/` et relancez le build.

## 1. Créer le site et le projet

1. Créez un site JIRA Cloud gratuit (plan Free, jusqu'à 10 utilisateurs). La personne qui crée le site en est l'administrateur : ce doit être le Scrum Master, car l'import CSV demande ce droit.
2. Créez un projet avec le modèle **Scrum**, de type **géré par l'entreprise** (company-managed). Le type « géré par l'équipe » n'accepte pas l'import qui garde la hiérarchie Epic → Story → Sous-tâche.
3. Nom : `Blasa`, clé : `BLS`.
4. Invitez les membres :
   - Membre 1 (à renseigner) (Product Owner)
   - Membre 2 (à renseigner) (Scrum Master)
   - Membre 3 (à renseigner) (Developer (back-end))
   - Membre 4 (à renseigner) (Developer (front-end))
5. Paramètres du tableau (Board settings) :
   - Colonnes : To Do, In Progress, Done (valeurs par défaut du modèle Scrum).
   - Estimation : Story Points.
   - Filtres rapides : un par membre (`assignee = …`).
6. Créez les versions (Releases), qui portent les jalons du Processus unifié :
   - `v0.1-elaboration`, date de fin 2026-11-29 (jalon Architecture de base)
   - `v0.2-construction`, date de fin 2026-12-13 (jalon Version bêta)
   - `v1.0-pilote`, date de fin 2026-12-20 (jalon Produit livré)

## 2. Importer le Product Backlog

Fichier : `jira/blasa-import-jira.csv` (UTF-8, séparateur virgule). Il contient 7 epics, 16 stories, 4 tasks et 52 sous-tâches. Les parents sont placés avant leurs enfants et référencés par leur `Issue Id`, comme l'exige l'importateur.

Chemin : Paramètres (roue dentée) → Système → *External System Import* (sous « Import and export ») → *Switch to the old experience* si l'option est proposée → **CSV**.

1. Choisissez le fichier. Dans les réglages avancés, vérifiez l'encodage **UTF-8** et le séparateur **,**.
2. Projet cible : `Blasa` (BLS).
3. Correspondance des colonnes :

| Colonne du CSV | Champ JIRA |
|---|---|
| Issue Id | Issue Id |
| Parent | Parent (ou Parent Id) |
| Issue Type | Issue Type |
| Summary | Summary |
| Description | Description |
| Priority | Priority |
| Story Points | le champ d'estimation proposé : « Story Points » ou « Story point estimate » selon le site |
| Labels (les deux colonnes) | Labels |

4. Correspondance des valeurs : `Epic` → Epic, `Story` → Story, `Task` → Tâche (Task), `Sub-task` → Sous-tâche (Sub-task) ; priorités `Highest`, `High`, `Medium`, `Low` vers les priorités du même nom.
5. Lancez l'import et téléchargez le journal.

Après l'import, vérifiez dans la vue Backlog :

- les 7 epics apparaissent dans le panneau Epics, et chaque story ou task est rattachée à la sienne ;
- chaque story a ses sous-tâches ;
- les story points s'affichent sur les stories et les tasks (AM1 n'en a pas, c'est voulu) ;
- l'ordre du backlog suit le rang de la section 2.3 du TP2.

Si le lien Parent ne s'est pas fait, l'administrateur doit vérifier que les sous-tâches sont activées (Paramètres → Tickets → Sous-tâches). Si le champ Story Points n'apparaît pas sur les tasks, ajoutez ce type de ticket au contexte du champ.

Sans droit d'administrateur, créez les tickets à la main à partir du tableau de la section 2.3 et des tableaux de la section 3.3 du TP2. Comptez environ une heure.

## 3. Assigner les tickets

| Ticket | Responsable | Sprint prévu |
|---|---|---|
| T1 · Initialiser le dépôt, les projets NestJS et Angular et la CI | Membre 2 (à renseigner) | Sprint 1 |
| US02 · Connexion du chauffeur | Membre 4 (à renseigner) | Sprint 1 |
| US08 · Ouvrir un départ | Membre 4 (à renseigner) | Sprint 1 |
| US05 · Réserver 1 à 4 places | Membre 3 (à renseigner) | Sprint 1 |
| US03 · Voir les départs d'une ligne | Membre 4 (à renseigner) | Sprint 1 |
| AM1 · Amélioration (rétrospective S1) : relecture des pull requests sous 12 h | Membre 2 (à renseigner) | Sprint 2 |
| US06 · Payer la réservation en ligne | Membre 3 (à renseigner) | Sprint 2 |
| US07 · Recevoir un billet à QR code | Membre 4 (à renseigner) | Sprint 2 |
| T2 · Environnement de recette pour le Product Owner | Membre 2 (à renseigner) | Sprint 3 |
| US09 · Enregistrer un passager payant en espèces | Membre 3 (à renseigner) | Sprint 3 |
| US10 · Scanner les billets à l'embarquement | Membre 4 (à renseigner) | Sprint 3 |
| US12 · Alerte SMS de départ imminent | Membre 3 (à renseigner) | Sprint 3 |
| US11 · Déclarer le départ | Membre 3 (à renseigner) | Sprint 4 |
| US04 · Places restantes mises à jour en direct | Membre 4 (à renseigner) | Sprint 4 |
| US13 · Annuler une réservation | Membre 3 (à renseigner) | Sprint 4 |
| US14 · Créer une ligne et son tarif réglementé | Membre 4 (à renseigner) | Sprint 4 |
| T3 · Déployer la version pilote | Membre 2 (à renseigner) | Sprint 4 |
| US15 · Gérer le tour de rôle des louages | Membre 4 (à renseigner) | Backlog |
| US01 · Compte voyageur vérifié par SMS | Membre 3 (à renseigner) | Backlog |
| US16 · Statistiques de ventes par canal | Membre 4 (à renseigner) | Backlog |

Les responsables des sous-tâches figurent entre parenthèses dans les tableaux de la section 3.3 du TP2 (PO, SM, BE, FE). Le PO est rapporteur (Reporter) de toutes les stories.

## 4. Créer les sprints

Dans la vue Backlog, créez les sprints suivants. Pour remplir un sprint, filtrez sur l'étiquette (`labels = planif-S1`), sélectionnez les tickets et glissez-les dans le sprint. Les sous-tâches suivent leur parent.

| Sprint | Début | Fin | Objectif (Sprint Goal) | Points |
|---|---|---|---|---|
| BLS Sprint 1 | 2026-11-23 | 2026-11-29 | Un voyageur peut réserver des places sur un départ ouvert par un chauffeur, et aucune place ne peut être attribuée deux fois. | 22 |
| BLS Sprint 2 | 2026-11-30 | 2026-12-06 | Un voyageur choisit un départ dans la liste, paie en ligne et obtient un billet à QR code. | 17 |
| BLS Sprint 3 | 2026-12-07 | 2026-12-13 | La station et l'application partagent le même compteur de places : vente en espèces, scan des billets et alerte SMS de départ imminent. | 17 |
| BLS Sprint 4 | 2026-12-14 | 2026-12-20 | La ligne pilote est exploitable : départ déclaré, annulation remboursée, lignes et tarifs administrés, places mises à jour en direct, version déployée. | 19 |

Attention : US03 a l'étiquette `planif-S1`. Elle n'est pas terminée au Sprint 1 ; à la clôture du sprint, JIRA propose de la déplacer vers le Sprint 2.

## 5. Créer les bugs au bon moment

Les bugs ne sont pas dans le CSV. Créez-les le jour indiqué, pour que JIRA enregistre l'ajout de périmètre.

- **BUG1 · Deux réservations simultanées obtiennent la dernière place** : type Bug, epic EP3, priorité Highest, 2 story points, assigné à Membre 3 (à renseigner). Créé le 2026-11-25, dans le sprint 1 (ajouté au sprint en cours ; JIRA prévient que le périmètre change : confirmez). Description : Trouvé le 25/11 par le test d'intégration de US05 : 2 succès sur 50 requêtes au lieu d'un seul. Cause : le service lisait le compteur puis l'incrémentait en deux requêtes séparées. Correctif : un seul UPDATE conditionnel et une contrainte CHECK en base.
- **BUG2 · Le compte à rebours de la tenue repart à 05:00 après rechargement de la page** : type Bug, epic EP3, priorité Medium, 1 story point, assigné à Membre 4 (à renseigner). Créé le 2026-11-29, dans le sprint 2 (créé pendant la Sprint Review du Sprint 1, placé dans le Sprint 2). Description : Remarqué par le Product Owner pendant la Sprint Review du 29/11. Le compte à rebours doit être calculé à partir de l'heure d'expiration renvoyée par le serveur.

## 6. Faire vivre le Sprint 1 dans JIRA

JIRA construit le Burndown et le Sprint Report à partir des dates réelles de lancement et de transition des tickets. On ne peut pas antidater un mouvement. Deux façons d'obtenir un projet JIRA cohérent avec le document :

1. Rejouer le sprint sur une semaine réelle : lancez le Sprint 1 un lundi et passez chaque ticket en Done le jour indiqué ci-dessous.
2. Mener le sprint à votre rythme, puis reporter vos vrais relevés dans `data/suivi_sprint1.csv` et les résultats dans `data/backlog.yaml` (`resultat_s1`). Le build recalcule les tableaux et les graphiques, et refuse les données incohérentes.

Relevé utilisé par le document :

| Jour | Date | Restant | Périmètre | Événement |
|---|---|---|---|---|
| J1 | 2026-11-23 | 22 | 22 | Sprint Planning : 22 points engagés |
| J2 | 2026-11-24 | 19 | 22 | T1 terminée (3) |
| J3 | 2026-11-25 | 18 | 24 | BUG1 ajouté (+2) ; US02 terminée (3) |
| J4 | 2026-11-26 | 15 | 24 | US08 terminée (3) |
| J5 | 2026-11-27 | 15 | 24 | aucune story terminée |
| J6 | 2026-11-28 | 13 | 24 | BUG1 corrigé (2) |
| J7 | 2026-11-29 | 5 | 24 | US05 terminée (8) ; US03 non terminée |

Le jour de la Sprint Review, cliquez sur *Complete sprint* et déplacez US03 vers le Sprint 2. Lancez ensuite le Sprint 2 avec son objectif.

## 7. Rapports et captures pour le document

Dans le menu du projet, ouvrez **Rapports** : Burndown Chart, Sprint Report, Velocity Chart. La vue **Timeline** donne la roadmap des epics.

Placez vos captures dans `captures/` sous ces noms exacts (PNG ou JPG) : le build les ajoute en annexe du TP2.

| Fichier | Contenu |
|---|---|
| `jira-backlog.png` | Vue Backlog avec les sprints planifiés |
| `jira-tableau.png` | Tableau Scrum pendant le Sprint 1 |
| `jira-timeline.png` | Timeline (roadmap) |
| `jira-burndown.png` | Burndown Chart du Sprint 1 |
| `jira-sprint-report.png` | Sprint Report du Sprint 1 |
| `jira-velocity.png` | Velocity Chart |

## 8. Relier GitHub

Installez l'application *GitHub for Jira* depuis la page des applications de JIRA et connectez le dépôt. Mettez la clé du ticket dans le nom de la branche et dans les commits, par exemple `feature/BLS-12-reserver-places` et `BLS-12 prise de places atomique`. La branche, les commits et la pull request s'affichent alors sur le ticket.