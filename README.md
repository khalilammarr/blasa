<p align="center">
  <img src="docs/assets/banniere.svg" alt="Blasa : réserver sa place en louage, Tunis → Sousse" width="100%">
</p>

<p align="center">
  <a href="https://github.com/khalilammarr/blasa/actions/workflows/ci.yml"><img src="https://github.com/khalilammarr/blasa/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white" alt="NestJS 12">
  <img src="https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white" alt="Angular 22">
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 17">
  <img src="https://img.shields.io/badge/jalon-Architecture%20de%20base-c62828" alt="Jalon : Architecture de base">
</p>

<p align="center">
  <b>Processus unifiés et approches agiles</b> · INSAT · 2026-2027<br>
  <a href="#livrables">Livrables</a> · <a href="#architecture">Architecture</a> · <a href="#démarrer">Démarrer</a> · <a href="#équipe">Équipe</a>
</p>

Blasa (« place » en darija) permet de réserver et de payer une place de louage sur la ligne Tunis → Sousse. Les 8 places d'un louage se vendent en même temps en ligne et en espèces à la station : tout le projet est construit pour qu'une place ne soit jamais vendue deux fois.

## Livrables

| | Document | Contenu |
|---|---|---|
| **TP1** | [Suite TP1 : 2TUP](livrables/TP1-suite_2TUP_Blasa.pdf) | Exigences fonctionnelles et techniques, Y du projet, contrainte qui désigne l'UC à risque |
| **TP2** | [Pilotage Scrum et JIRA](livrables/TP2_Scrum_JIRA_Blasa.pdf) | Équipe, backlog priorisé, architecture, sprints, critères d'acceptation, maquettes, suivi |
| **JIRA** | [Backlog à importer](jira/blasa-import-jira.csv) · [guide](jira/GUIDE_JIRA.md) | 7 epics, 16 stories, 4 tasks, 52 sous-tâches |

**Incrément du Sprint 1**, tag `v0.1-elaboration` :

- [x] **US02** Connexion du chauffeur : 5 échecs bloquent le compte 15 minutes
- [x] **US08** Ouvrir un départ : seul le louage en tête du tour de rôle, un départ à la fois
- [x] **US05** Réserver 1 à 4 places, tenues 5 minutes ; 50 demandes simultanées sur la dernière place donnent 1 succès et 49 refus
- [ ] **US03** Liste des départs, **US06** paiement en ligne, **US07** billet à QR code : Sprint 2

## Architecture

```mermaid
flowchart LR
  V["Voyageur · PWA Angular"] --> C
  H["Chauffeur · PWA Angular"] --> C
  subgraph API["API NestJS"]
    direction LR
    C[Contrôleurs] --> S[Services] --> R[Dépôts TypeORM]
  end
  R -->|"UPDATE conditionnel + CHECK"| DB[(PostgreSQL)]
```

La prise de places tient en une requête. PostgreSQL verrouille la ligne et réévalue la condition après chaque écriture concurrente, et une contrainte `CHECK` refuse tout compteur au-delà de la capacité.

```sql
UPDATE depart
   SET places_occupees = places_occupees + :n
 WHERE id = :id AND statut = 'EN_CHARGEMENT'
   AND places_occupees + :n <= capacite;   -- 0 ligne modifiée : HTTP 409 « complet »
```

## Démarrer

```bash
docker compose up -d postgres                                  # bases blasa et blasa_test
cd api && npm install && npm run db:seed && npm run start:dev  # API : http://localhost:3000/api
cd web && npm install && npm start                             # PWA : http://localhost:4200
```

> [!TIP]
> Chauffeurs de démonstration : `22 100 001` (en tête de la file), `22 100 002`, `22 100 003`, mot de passe `blasa-demo`.

Tests : `npm test` pour les tests unitaires, `npm run test:e2e` pour les tests d'intégration sur PostgreSQL. La CI les exécute à chaque pull request ; les règles de travail sont dans [CONTRIBUTING.md](CONTRIBUTING.md).

<details>
<summary><b>Routes de l'API</b></summary>

| Route | Rôle | Usage |
|---|---|---|
| `POST /api/auth/chauffeurs/connexion` | public | Connexion du chauffeur |
| `POST /api/auth/voyageurs/session` | public | Session voyageur par numéro de téléphone |
| `GET /api/chauffeurs/moi` | chauffeur | Louage, position dans la file, départ ouvert |
| `POST /api/departs` | chauffeur | Ouvrir un départ |
| `GET /api/departs/:id` | public | Places libres, tarif |
| `POST /api/departs/:id/reservations` | voyageur | Tenir 1 à 4 places pendant 5 minutes |

</details>

<details>
<summary><b>Organisation du dépôt et génération des documents</b></summary>

```
api/                 API NestJS : contrôleurs, services, dépôts, migrations, tests
web/                 PWA Angular : espace chauffeur, réservation
config/equipe.yaml   équipe, établissement, clé JIRA
data/                backlog, sprints, exigences, relevé du Sprint 1
docs/templates/      gabarits des deux rendus
uml/                 diagrammes PlantUML
scripts/build.py     génération des PDF, des diagrammes et de l'import JIRA
```

Les PDF sont générés à partir de `config/` et `data/` : on modifie les données, puis on lance `python3 scripts/build.py`. Il faut Python 3 (`jinja2`, `pyyaml`, `matplotlib`), Java, Chrome ou Chromium et PlantUML. Le script vérifie d'abord la cohérence : format des user stories, points en suite de Fibonacci, parents existants, Burndown égal au backlog.

</details>

## Équipe

| Membre | Rôle Scrum |
|---|---|
| Sabri Ben Ammar | Product Owner |
| Mariem Ben Abid | Scrum Master |
| Louay Saidani | Developer, back-end |
| Yasmine Ouerghi | Developer, front-end |
| Khalil Ammar | Developer, tests et DevOps |

<sub>Enseignante : Hajer Taktak.</sub>
