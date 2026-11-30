# Blasa : réserver sa place en louage

Projet du module « Processus unifiés et approches agiles » (INSAT, 2026-2027).
Blasa (« place » en darija) permet de réserver et de payer une place dans un louage de la ligne Tunis → Sousse, sans survente, avec une alerte SMS avant le départ.

Ce dépôt contient :

- le code de l'application : API NestJS (`api/`) et PWA Angular (`web/`), dans l'état du jalon Architecture de base (Sprint 1, tag `v0.1-elaboration`) ;
- les rendus de la suite du TP1 (2TUP) et du TP2 (Scrum et JIRA), et les sources qui les produisent.

## Application

État au Sprint 1 : un chauffeur se connecte (US02) et ouvre un départ quand son louage est en tête du tour de rôle (US08) ; un voyageur réserve de 1 à 4 places, tenues 5 minutes (US05). La prise de places passe par un seul `UPDATE` conditionnel et une contrainte `CHECK` : le test d'intégration envoie 50 demandes simultanées sur la dernière place et vérifie qu'une seule réussit. La liste des départs (US03) et le paiement (US06) arrivent au Sprint 2.

```bash
docker compose up -d postgres          # PostgreSQL de développement (bases blasa et blasa_test)
cd api && npm install
npm run db:seed                        # ligne Tunis → Sousse, 3 louages, mot de passe des chauffeurs : blasa-demo
npm run start:dev                      # API sur http://localhost:3000/api
npm test && npm run test:e2e           # tests unitaires, puis tests d'intégration sur blasa_test

cd ../web && npm install && npm start  # PWA sur http://localhost:4200 (les appels /api passent au port 3000)
```

Chauffeurs de démonstration : `22 100 001` (en tête de la file), `22 100 002`, `22 100 003`.

| Route | Rôle | Usage |
|---|---|---|
| `POST /api/auth/chauffeurs/connexion` | public | connexion du chauffeur ; 5 échecs bloquent le compte 15 minutes |
| `POST /api/auth/voyageurs/session` | public | session voyageur par numéro de téléphone |
| `GET /api/chauffeurs/moi` | chauffeur | louage, position dans la file, départ ouvert |
| `POST /api/departs` | chauffeur | ouvrir un départ (tête du tour de rôle, un seul à la fois) |
| `GET /api/departs/:id` | public | places libres, tarif |
| `POST /api/departs/:id/reservations` | voyageur | tenir 1 à 4 places 5 minutes ; 409 si complet |

La CI (`.github/workflows/ci.yml`) exécute à chaque pull request le lint, le build et les tests de l'API avec un service PostgreSQL, puis les tests et le build de la PWA. Les règles de travail (branches, pull requests, clés JIRA) sont dans `CONTRIBUTING.md`.

## Documents

| Fichier | Contenu |
|---|---|
| `livrables/TP1-suite_2TUP_Blasa.pdf` | Exigences fonctionnelles et techniques, Y du projet, contraintes techniques et UC à risque |
| `livrables/TP2_Scrum_JIRA_Blasa.pdf` | Organisation Scrum, Product Backlog, architecture, sprints, critères d'acceptation, maquettes, suivi, JIRA |
| `jira/blasa-import-jira.csv` | Product Backlog à importer dans JIRA (epics, stories, tasks, sous-tâches) |
| `jira/GUIDE_JIRA.md` | Mise en place pas à pas du projet JIRA, cohérente avec le TP2 |
| `uml/*.puml` | Diagrammes PlantUML : Y, cas d'utilisation, architecture, classes, séquences, roadmap |

## Avant de rendre

1. Vérifiez `config/equipe.yaml` : noms, rôles, classe (la ligne « classe » est vide pour l'instant).
2. Mettez en place le projet JIRA avec `jira/GUIDE_JIRA.md`.
3. Le Sprint 1 décrit dans le TP2 suit `data/suivi_sprint1.csv`. Faites vivre ce sprint dans JIRA, ou remplacez ces données par vos vrais relevés : le document et JIRA doivent dire la même chose.
4. Déposez vos captures JIRA dans `captures/` (noms listés dans le guide) : elles s'ajoutent en annexe du TP2.
5. Relancez le build.

Tant qu'un nom contient « à renseigner », les PDF portent le suffixe `_BROUILLON`.

## Construire les documents

Prérequis : Python 3 avec `jinja2`, `pyyaml` et `matplotlib`, Java, Google Chrome ou Chromium, PlantUML (`tools/plantuml.jar`, la variable `PLANTUML_JAR` ou la commande `plantuml`).

```bash
python3 scripts/build.py            # diagrammes, graphiques, CSV JIRA, guide, PDF
python3 scripts/build.py --sans-pdf # tout sauf les PDF
```

Le script vérifie la cohérence des données avant de produire quoi que ce soit : format des user stories, points en suite de Fibonacci, parents existants, totaux du Burndown égaux à ceux du backlog.

## Organisation

```
api/                     API NestJS : contrôleurs, services, dépôts TypeORM, migrations, tests
web/                     PWA Angular : espace chauffeur, réservation
config/equipe.yaml       équipe, établissement, clé JIRA
data/backlog.yaml        Product Backlog : epics, stories, tasks, sous-tâches, critères, bugs
data/sprints.yaml        sprints, objectifs, phases et jalons du PU, capacité
data/exigences.yaml      exigences fonctionnelles et techniques (partagées par les deux rendus)
data/suivi_sprint1.csv   relevé quotidien du Sprint 1 (Burndown)
docs/templates/          gabarits des documents
uml/                     sources PlantUML (roadmap.puml est généré)
scripts/build.py         génération de tous les livrables
```
