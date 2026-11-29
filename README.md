# Blasa : réserver sa place en louage

Projet du module « Processus unifiés et approches agiles » (INSAT, 2026-2027).
Blasa (« place » en darija) permet de réserver et de payer une place dans un louage de la ligne Tunis → Sousse, sans survente, avec une alerte SMS avant le départ.

Ce dépôt contient les rendus de la suite du TP1 (2TUP) et du TP2 (Scrum et JIRA), ainsi que les sources qui les produisent.

## Rendus

| Fichier | Contenu |
|---|---|
| `livrables/TP1-suite_2TUP_Blasa.pdf` | Exigences fonctionnelles et techniques, Y du projet, contraintes techniques et UC à risque |
| `livrables/TP2_Scrum_JIRA_Blasa.pdf` | Organisation Scrum, Product Backlog, architecture, sprints, critères d'acceptation, maquettes, suivi, JIRA |
| `jira/blasa-import-jira.csv` | Product Backlog à importer dans JIRA (epics, stories, tasks, sous-tâches) |
| `jira/GUIDE_JIRA.md` | Mise en place pas à pas du projet JIRA, cohérente avec le TP2 |
| `uml/*.puml` | Diagrammes PlantUML : Y, cas d'utilisation, architecture, classes, séquences, roadmap |

## Avant de rendre

1. Mettez les noms des membres dans `config/equipe.yaml` (et la classe, le lien du dépôt si besoin).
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
config/equipe.yaml       équipe, établissement, clé JIRA
data/backlog.yaml        Product Backlog : epics, stories, tasks, sous-tâches, critères, bugs
data/sprints.yaml        sprints, objectifs, phases et jalons du PU, capacité
data/exigences.yaml      exigences fonctionnelles et techniques (partagées par les deux rendus)
data/suivi_sprint1.csv   relevé quotidien du Sprint 1 (Burndown)
docs/templates/          gabarits des documents
uml/                     sources PlantUML (roadmap.puml est généré)
scripts/build.py         génération de tous les livrables
```
