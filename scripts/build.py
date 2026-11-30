#!/usr/bin/env python3
"""Construit les livrables de Blasa à partir des données du dépôt.

Étapes : validation des données, roadmap PlantUML, rendu des diagrammes,
graphiques de suivi, CSV d'import JIRA, guide JIRA, puis les deux PDF.

Usage : python3 scripts/build.py [--sans-pdf]
Prérequis : Python 3 (jinja2, pyyaml, matplotlib), Java, Google Chrome ou Chromium,
PlantUML (variable PLANTUML_JAR, commande « plantuml » ou tools/plantuml.jar).
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
UML_SRC = ROOT / "uml"
UML_OUT = BUILD / "uml"
FIG_OUT = BUILD / "fig"
LIVRABLES = ROOT / "livrables"
JIRA_DIR = ROOT / "jira"
CAPTURES = ROOT / "captures"

FIBONACCI = {1, 2, 3, 5, 8, 13}
PRIORITES = ["Highest", "High", "Medium", "Low"]
PRIORITE_FR = {"Highest": "Très haute", "High": "Haute", "Medium": "Moyenne", "Low": "Basse"}
JOURS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."]
MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
             "septembre", "octobre", "novembre", "décembre"]

# Palette (skill dataviz, palette de référence, mode clair)
BLEU = "#257de0"
GRIS_PLAN = "#b8c0cc"
TEXTE = "#191919"
TEXTE_2 = "#666666"
GRILLE = "#e6e9ee"


def role_court(role: str) -> str:
    """Abréviation du rôle pour les tableaux (les noms complets figurent en 1.1 du TP2)."""
    r = role.lower()
    if "product owner" in r:
        return "PO"
    if "scrum master" in r:
        return "SM"
    if "back" in r:
        return "BE"
    if "front" in r:
        return "FE"
    if "devops" in r:
        return "OPS"
    return "Dev"


def ordonner(backlog, planning) -> list:
    """Rang dans le Product Backlog : sprint planifié, puis ordre du fichier ; non planifiés en dernier."""
    ordre = {s["id"]: i for i, s in enumerate(planning["sprints"])}
    return sorted(backlog["items"], key=lambda it: ordre.get(it["sprint"], len(ordre)))


class ErreurDonnees(Exception):
    pass


def qr_svg(taille: int = 25, graine: int = 7) -> str:
    """Motif de QR code factice pour les maquettes (trois repères et modules pseudo-aléatoires)."""
    import random

    rnd = random.Random(graine)
    cases = [[rnd.random() < 0.45 for _ in range(taille)] for _ in range(taille)]

    def repere(x0, y0):
        for y in range(-1, 8):
            for x in range(-1, 8):
                xx, yy = x0 + x, y0 + y
                if 0 <= xx < taille and 0 <= yy < taille:
                    bord = x in (0, 6) or y in (0, 6)
                    coeur = 2 <= x <= 4 and 2 <= y <= 4
                    cases[yy][xx] = (0 <= x <= 6 and 0 <= y <= 6) and (bord or coeur)

    repere(0, 0)
    repere(taille - 7, 0)
    repere(0, taille - 7)
    rects = "".join(f'<rect x="{x}" y="{y}" width="1" height="1"/>'
                    for y in range(taille) for x in range(taille) if cases[y][x])
    return (f'<svg viewBox="-2 -2 {taille + 4} {taille + 4}" xmlns="http://www.w3.org/2000/svg" '
            f'shape-rendering="crispEdges"><rect x="-2" y="-2" width="{taille + 4}" height="{taille + 4}" '
            f'fill="#fff"/><g fill="#111">{rects}</g></svg>')


# --------------------------------------------------------------------------- utilitaires
def lire_yaml(chemin: Path):
    with chemin.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


def date(s: str) -> dt.date:
    return dt.date.fromisoformat(s)


def date_courte(s: str) -> str:
    d = date(s)
    return f"{d.day:02d}/{d.month:02d}"


def date_longue(s: str) -> str:
    d = date(s)
    jour = "1er" if d.day == 1 else str(d.day)
    return f"{jour} {MOIS_LONG[d.month - 1]} {d.year}"


def typo_fr(html: str) -> str:
    """Espaces insécables avant : ; ! ? » et après «, hors code, style et SVG."""
    sortie, profondeur = [], 0
    for morceau in re.split(r"(<[^>]+>)", html):
        if morceau.startswith("<"):
            m = re.match(r"<(/?)(style|script|pre|code|svg)\b", morceau, re.I)
            if m and not morceau.endswith("/>"):
                profondeur += -1 if m.group(1) else 1
            sortie.append(morceau)
            continue
        if profondeur <= 0:
            morceau = re.sub(r"(?:(?<=\S)|^) ([:;!?»])", " \\1", morceau)
            morceau = morceau.replace("« ", "« ")
        sortie.append(morceau)
    return "".join(sortie)


# --------------------------------------------------------------------------- chargement et validation
def charger():
    equipe = lire_yaml(ROOT / "config" / "equipe.yaml")
    planning = lire_yaml(ROOT / "data" / "sprints.yaml")
    backlog = lire_yaml(ROOT / "data" / "backlog.yaml")
    with (ROOT / "data" / "suivi_sprint1.csv").open(encoding="utf-8") as f:
        suivi = list(csv.DictReader(f))
    exigences = lire_yaml(ROOT / "data" / "exigences.yaml")
    return equipe, planning, backlog, suivi, exigences


def valider(equipe, planning, backlog, suivi) -> dict:
    erreurs: list[str] = []
    membres = {m["id"]: m for m in equipe["membres"]}
    sprints = {s["id"]: s for s in planning["sprints"]}
    epics = {e["id"]: e for e in backlog["epics"]}
    ids: set[str] = set()

    def verifier_id(i):
        if i in ids:
            erreurs.append(f"identifiant en double : {i}")
        ids.add(i)

    for e in backlog["epics"]:
        verifier_id(e["id"])
    for it in backlog["items"]:
        verifier_id(it["id"])
        if it["type"] not in ("Story", "Task"):
            erreurs.append(f"{it['id']} : type inconnu {it['type']}")
        if it["epic"] not in epics:
            erreurs.append(f"{it['id']} : epic inconnue {it['epic']}")
        if it["points"] not in FIBONACCI and not (it.get("amelioration") and it["points"] == 0):
            erreurs.append(f"{it['id']} : {it['points']} points hors Fibonacci")
        if it["priorite"] not in PRIORITES:
            erreurs.append(f"{it['id']} : priorité inconnue {it['priorite']}")
        if it["sprint"] and it["sprint"] not in sprints:
            erreurs.append(f"{it['id']} : sprint inconnu {it['sprint']}")
        if it["assignee"] not in membres:
            erreurs.append(f"{it['id']} : membre inconnu {it['assignee']}")
        if not it.get("criteres"):
            erreurs.append(f"{it['id']} : aucun critère d'acceptation")
        if it["type"] == "Story":
            h = it["histoire"]
            if not (h.startswith("En tant que") and "je souhaite" in h and "afin d" in h):
                erreurs.append(f"{it['id']} : histoire hors format « En tant que… je souhaite… afin de… »")
        for t in it.get("taches", []):
            if t["assignee"] not in membres:
                erreurs.append(f"{it['id']} / {t['titre']} : membre inconnu {t['assignee']}")
    for b in backlog["bugs"]:
        verifier_id(b["id"])
        if b["sprint"] not in sprints:
            erreurs.append(f"{b['id']} : sprint inconnu")

    # Engagement de chaque sprint : items planifiés + items reportés vers ce sprint + bugs planifiés
    # au Sprint Planning. Les bugs ajoutés en cours de sprint (ajoute_le > début) sont comptés à part.
    stats = {}
    for s in planning["sprints"]:
        sid = s["id"]
        engages = [it for it in backlog["items"] if it["sprint"] == sid or it.get("sprint_reporte") == sid]
        bugs_planifies = [b for b in backlog["bugs"] if b["sprint"] == sid and date(b["ajoute_le"]) < date(s["debut"])]
        bugs_ajoutes = [b for b in backlog["bugs"] if b["sprint"] == sid and date(b["ajoute_le"]) >= date(s["debut"])]
        engage = sum(i["points"] for i in engages) + sum(b["points"] for b in bugs_planifies)
        ajoute = sum(b["points"] for b in bugs_ajoutes)
        stats[sid] = {
            "items": engages,
            "bugs_planifies": bugs_planifies,
            "bugs_ajoutes": bugs_ajoutes,
            "engage": engage,
            "ajoute": ajoute,
        }

    # Sprint 1 terminé : réalisé = items et bugs marqués done
    s1 = stats["S1"]
    faits = [i for i in s1["items"] if i.get("resultat_s1") == "done"] + \
            [b for b in s1["bugs_ajoutes"] if b.get("resultat_s1") == "done"]
    non_faits = [i for i in s1["items"] if i.get("resultat_s1") != "done"]
    s1["faits"] = faits
    s1["non_faits"] = non_faits
    s1["realise"] = sum(x["points"] for x in faits)

    # Cohérence du relevé quotidien avec le backlog
    if int(suivi[0]["restant"]) != s1["engage"]:
        erreurs.append(f"suivi_sprint1.csv : départ {suivi[0]['restant']} ≠ engagement {s1['engage']}")
    if int(suivi[-1]["perimetre"]) != s1["engage"] + s1["ajoute"]:
        erreurs.append("suivi_sprint1.csv : périmètre final ≠ engagement + ajouts")
    restant_attendu = s1["engage"] + s1["ajoute"] - s1["realise"]
    if int(suivi[-1]["restant"]) != restant_attendu:
        erreurs.append(f"suivi_sprint1.csv : reste final {suivi[-1]['restant']} ≠ {restant_attendu}")
    if len(suivi) != (date(sprints["S1"]["fin"]) - date(sprints["S1"]["debut"])).days + 1:
        erreurs.append("suivi_sprint1.csv : nombre de jours ≠ durée du sprint")

    if erreurs:
        raise ErreurDonnees("\n".join(erreurs))
    return stats


# --------------------------------------------------------------------------- roadmap PlantUML
def generer_roadmap(planning, backlog):
    sprints = {s["id"]: s for s in planning["sprints"]}
    couleurs = {"EP1": "#eef1f5/#5b6573", "EP2": "#dce9f9/#2f5d9a", "EP3": "#fbe3e1/#a12a2a",
                "EP4": "#f9e3cf/#a35a1f", "EP5": "#e6e1f7/#5a45b0", "EP6": "#d9eedc/#2e6b39",
                "EP7": "#fff1c7/#8a6a00"}
    lignes = [
        "@startgantt roadmap",
        "' Fichier généré par scripts/build.py à partir de data/ : ne pas modifier à la main.",
        "language fr",
        "printscale daily zoom 1",
        "skinparam defaultFontName \"Noto Sans\"",
        f"Project starts {planning['etude_preliminaire']['debut']}",
        "-- Phases du Processus unifié et sprints --",
        f"[Étude préliminaire] starts {planning['etude_preliminaire']['debut']} and ends {planning['etude_preliminaire']['fin']}",
        "[Étude préliminaire] is colored in #eef1f5/#5b6573",
    ]
    for s in planning["sprints"]:
        nom = f"{s['iteration_up']} {s['phase_up']} · Sprint {s['id'][1:]}"
        lignes.append(f"[{nom}] starts {s['debut']} and ends {s['fin']}")
        lignes.append(f"[{nom}] is colored in #ffffff/#3d4a5c")
    lignes.append("-- Epics (dates déduites des sprints de leurs items) --")
    for e in backlog["epics"]:
        sids = [it["sprint"] for it in backlog["items"] if it["epic"] == e["id"] and it["sprint"]]
        sids += [it["sprint_reporte"] for it in backlog["items"] if it["epic"] == e["id"] and it.get("sprint_reporte")]
        if not sids:
            continue
        debut = min(sprints[x]["debut"] for x in sids)
        fin = max(sprints[x]["fin"] for x in sids)
        nom = f"{e['id']} {e['titre']}"
        lignes.append(f"[{nom}] starts {debut} and ends {fin}")
        lignes.append(f"[{nom}] is colored in {couleurs.get(e['id'], '#eef1f5/#5b6573')}")
    lignes.append("-- Jalons et tags Git --")
    lignes.append(f"[Jalon {planning['etude_preliminaire']['jalon']}] happens {planning['etude_preliminaire']['fin']}")
    for s in planning["sprints"]:
        if s["tag"]:
            lignes.append(f"[Jalon {s['jalon']} ({s['tag']})] happens {s['fin']}")
    lignes.append("@endgantt")
    (UML_SRC / "roadmap.puml").write_text("\n".join(lignes) + "\n", encoding="utf-8")


# --------------------------------------------------------------------------- PlantUML
def trouver_plantuml() -> list[str]:
    jar = os.environ.get("PLANTUML_JAR")
    if jar and Path(jar).exists():
        return ["java", "-jar", jar]
    if (ROOT / "tools" / "plantuml.jar").exists():
        return ["java", "-jar", str(ROOT / "tools" / "plantuml.jar")]
    if shutil.which("plantuml"):
        return ["plantuml"]
    raise SystemExit("PlantUML introuvable : définissez PLANTUML_JAR ou installez plantuml.")


def rendre_uml():
    UML_OUT.mkdir(parents=True, exist_ok=True)
    sources = sorted(p for p in UML_SRC.glob("*.puml"))
    cmd = trouver_plantuml()
    for fmt in ("svg", "png"):
        r = subprocess.run(cmd + ["-charset", "UTF-8", f"-t{fmt}", "-failfast2", "-o", str(UML_OUT)]
                           + [str(p) for p in sources], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit(f"Erreur PlantUML :\n{r.stdout}\n{r.stderr}")
    # PlantUML écrit un avertissement dans l'image en cas de skinparam obsolète : on le refuse.
    for svg in UML_OUT.glob("*.svg"):
        if "is ignored" in svg.read_text(encoding="utf-8", errors="ignore"):
            raise SystemExit(f"Avertissement PlantUML visible dans {svg.name}")


# --------------------------------------------------------------------------- graphiques
def style_axes(ax):
    for cote in ("top", "right"):
        ax.spines[cote].set_visible(False)
    for cote in ("left", "bottom"):
        ax.spines[cote].set_color("#c5ccd6")
    ax.tick_params(colors=TEXTE_2, labelsize=9)
    ax.yaxis.grid(True, color=GRILLE, linewidth=0.8)
    ax.set_axisbelow(True)


def graphiques(planning, stats, suivi):
    FIG_OUT.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({"font.family": "Noto Sans", "svg.fonttype": "none", "font.size": 9})

    # Burndown du Sprint 1
    jours = list(range(len(suivi)))
    restant = [int(r["restant"]) for r in suivi]
    s1 = stats["S1"]
    ideal = [s1["engage"] - s1["engage"] * j / (len(suivi) - 1) for j in jours]
    etiquettes = []
    for r in suivi:
        d = date(r["date"])
        etiquettes.append(f"{JOURS[d.weekday()]}\n{d.day}/{d.month}")

    fig, ax = plt.subplots(figsize=(7.2, 3.6))
    style_axes(ax)
    ax.plot(jours, ideal, color=GRIS_PLAN, linewidth=2, linestyle=(0, (4, 3)), label="Restant idéal")
    ax.step(jours, restant, where="post", color=BLEU, linewidth=2, label="Restant réel")
    ax.plot(jours, restant, "o", color=BLEU, markersize=6, markeredgecolor="white", markeredgewidth=1.5)
    ax.set_xticks(jours, etiquettes)
    ax.set_ylabel("Story points restants", color=TEXTE_2)
    ax.set_ylim(0, max(restant + [s1["engage"] + s1["ajoute"]]) + 4)
    ax.set_xlim(-0.2, len(suivi) - 0.6)
    i_bug = next(i for i, r in enumerate(suivi) if "BUG1 ajouté" in r["evenement"])
    ax.annotate("+2 points : BUG1 ajouté\n(US02 terminée le même jour)", xy=(i_bug, restant[i_bug]),
                xytext=(i_bug + 0.25, restant[i_bug] + 5.5), fontsize=8.5, color=TEXTE,
                arrowprops=dict(arrowstyle="-", color=TEXTE_2, linewidth=0.8))
    ax.annotate(f"{restant[-1]} points restants :\nUS03 non terminée", xy=(jours[-1], restant[-1]),
                xytext=(jours[-1] - 1.95, restant[-1] + 6), fontsize=8.5, color=TEXTE,
                arrowprops=dict(arrowstyle="-", color=TEXTE_2, linewidth=0.8))
    ax.legend(frameon=False, loc="upper right", fontsize=8.5, labelcolor=TEXTE)
    fig.tight_layout()
    fig.savefig(FIG_OUT / "burndown-s1.svg")
    plt.close(fig)

    # Vélocité : engagé et réalisé par sprint
    noms = [f"Sprint {s['id'][1:]}" for s in planning["sprints"]]
    engage = [stats[s["id"]]["engage"] for s in planning["sprints"]]
    realise = [stats[s["id"]].get("realise") for s in planning["sprints"]]
    x = list(range(len(noms)))
    largeur = 0.36
    fig, ax = plt.subplots(figsize=(7.2, 3.2))
    style_axes(ax)
    b1 = ax.bar([i - largeur / 2 - 0.01 for i in x], engage, largeur, color=GRIS_PLAN, label="Engagé au Sprint Planning")
    b2 = ax.bar([i + largeur / 2 + 0.01 for i in x], [r or 0 for r in realise], largeur, color=BLEU, label="Réalisé (Done)")
    for rect, v in zip(b1, engage):
        ax.text(rect.get_x() + rect.get_width() / 2, v + 0.4, str(v), ha="center", va="bottom", fontsize=8.5, color=TEXTE)
    for rect, v in zip(b2, realise):
        txt = str(v) if v is not None else "à venir"
        ax.text(rect.get_x() + rect.get_width() / 2, (v or 0) + 0.4, txt, ha="center", va="bottom", fontsize=8.5,
                color=TEXTE if v is not None else TEXTE_2)
    ax.set_xticks(x, noms)
    ax.set_ylabel("Story points", color=TEXTE_2)
    ax.set_ylim(0, max(engage) + 6)
    ax.legend(frameon=False, loc="upper right", fontsize=8.5, ncol=2, labelcolor=TEXTE)
    fig.tight_layout()
    fig.savefig(FIG_OUT / "velocite.svg")
    plt.close(fig)


# --------------------------------------------------------------------------- JIRA
def generer_csv_jira(equipe, backlog, items_ordonnes):
    """CSV pour l'import « External System Import » (projet géré par l'entreprise).

    Les parents sont placés avant leurs enfants et référencés par « Issue Id »,
    comme l'exige l'importateur de JIRA Cloud.
    """
    JIRA_DIR.mkdir(exist_ok=True)
    rang = {p: i for i, p in enumerate(PRIORITES)}
    lignes = []
    ids_epic = {}
    for n, e in enumerate(backlog["epics"], start=1):
        ids_epic[e["id"]] = n
        enfants = [it for it in backlog["items"] if it["epic"] == e["id"]]
        prio = min((it["priorite"] for it in enfants), key=lambda p: rang[p]) if enfants else "Medium"
        desc = e["description"] + (f"\n\nCas d'utilisation : {e['uc']}" if e["uc"] else "")
        lignes.append([n, "", "Epic", f"{e['id']} · {e['titre']}", desc, prio, "", e["id"].lower(), ""])
    ids_item = {}
    for n, it in enumerate(items_ordonnes, start=101):
        ids_item[it["id"]] = n
        desc = it["histoire"] + "\n\nCritères d'acceptation :\n" + "\n".join(f"* {c}" for c in it["criteres"])
        sprint = it["sprint"]
        lignes.append([n, ids_epic[it["epic"]], it["type"], f"{it['id']} · {it['titre']}", desc, it["priorite"],
                       it["points"] or "", f"planif-{sprint}" if sprint else "backlog", f"moscow-{it['moscow'].lower()}"])
    n = 1001
    for it in items_ordonnes:
        for t in it.get("taches", []):
            lignes.append([n, ids_item[it["id"]], "Sub-task", t["titre"], f"Sous-tâche de {it['id']}.",
                           it["priorite"], "", f"planif-{it['sprint']}" if it["sprint"] else "backlog", ""])
            n += 1
    entete = ["Issue Id", "Parent", "Issue Type", "Summary", "Description", "Priority", "Story Points",
              "Labels", "Labels"]
    with (JIRA_DIR / "blasa-import-jira.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, quoting=csv.QUOTE_MINIMAL)
        w.writerow(entete)
        w.writerows(lignes)
    return {"epics": len(backlog["epics"]),
            "stories": sum(1 for i in backlog["items"] if i["type"] == "Story"),
            "tasks": sum(1 for i in backlog["items"] if i["type"] == "Task"),
            "subtasks": n - 1001,
            "bugs": len(backlog["bugs"])}


# --------------------------------------------------------------------------- HTML et PDF
def trouver_chrome() -> str:
    for nom in ("google-chrome-stable", "google-chrome", "chromium", "chromium-browser"):
        if shutil.which(nom):
            return nom
    raise SystemExit("Chrome ou Chromium est nécessaire pour produire les PDF.")


def html_vers_pdf(html: Path, pdf: Path):
    profil = BUILD / "chrome-profil"
    cmd = [trouver_chrome(), "--headless=new", "--disable-gpu", "--no-first-run",
           f"--user-data-dir={profil}", "--no-pdf-header-footer", "--print-to-pdf-no-header",
           "--virtual-time-budget=10000", f"--print-to-pdf={pdf}", html.as_uri()]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    if r.returncode != 0 or not pdf.exists():
        raise SystemExit(f"Échec de Chrome :\n{r.stderr[-2000:]}")


def captures_disponibles():
    attendues = [
        ("jira-backlog", "Product Backlog et sprints planifiés"),
        ("jira-tableau", "Tableau Scrum pendant le Sprint 1"),
        ("jira-timeline", "Roadmap (Timeline) du projet"),
        ("jira-burndown", "Burndown Chart du Sprint 1"),
        ("jira-sprint-report", "Sprint Report du Sprint 1"),
        ("jira-velocity", "Velocity Chart"),
    ]
    trouvees = []
    for nom, legende in attendues:
        for ext in ("png", "jpg", "jpeg"):
            p = CAPTURES / f"{nom}.{ext}"
            if p.exists():
                trouvees.append({"chemin": p.as_uri(), "legende": legende})
                break
    return trouvees


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--sans-pdf", action="store_true", help="tout générer sauf les PDF")
    args = ap.parse_args()

    equipe, planning, backlog, suivi, exigences = charger()
    try:
        stats = valider(equipe, planning, backlog, suivi)
    except ErreurDonnees as e:
        raise SystemExit(f"Données incohérentes :\n{e}")

    BUILD.mkdir(exist_ok=True)
    generer_roadmap(planning, backlog)
    rendre_uml()
    graphiques(planning, stats, suivi)
    compte_jira = generer_csv_jira(equipe, backlog, ordonner(backlog, planning))

    membres = {m["id"]: m for m in equipe["membres"]}
    epics = {e["id"]: e for e in backlog["epics"]}
    brouillon = any("à renseigner" in m["nom"] for m in equipe["membres"])

    env = Environment(loader=FileSystemLoader(str(ROOT / "docs" / "templates")),
                      undefined=StrictUndefined, autoescape=False, trim_blocks=True, lstrip_blocks=True)
    env.filters.update(date_courte=date_courte, date_longue=date_longue, prio_fr=lambda p: PRIORITE_FR[p])
    contexte = dict(
        e=equipe, planning=planning, backlog=backlog, stats=stats, suivi=suivi, membres=membres,
        exigences=exigences, court={m["id"]: role_court(m["role"]) for m in equipe["membres"]}, qr=qr_svg(),
        items_ordonnes=ordonner(backlog, planning),
        epics=epics, compte_jira=compte_jira, captures=captures_disponibles(), brouillon=brouillon,
        uml=lambda nom: (UML_OUT / f"{nom}.svg").as_uri(), fig=lambda nom: (FIG_OUT / f"{nom}.svg").as_uri(),
        total_points=sum(i["points"] for i in backlog["items"]),
    )

    # Guide JIRA (Markdown, versionné)
    guide = env.get_template("guide_jira.md.j2").render(**contexte)
    (JIRA_DIR / "GUIDE_JIRA.md").write_text(guide, encoding="utf-8")

    documents = [
        ("tp1_suite.html.j2", "TP1-suite_2TUP_Blasa"),
        ("tp2_scrum.html.j2", "TP2_Scrum_JIRA_Blasa"),
    ]
    LIVRABLES.mkdir(exist_ok=True)
    for gabarit, nom in documents:
        html = typo_fr(env.get_template(gabarit).render(**contexte))
        chemin_html = BUILD / f"{nom}.html"
        chemin_html.write_text(html, encoding="utf-8")
        if not args.sans_pdf:
            suffixe = "_BROUILLON" if brouillon else ""
            for ancien in LIVRABLES.glob(f"{nom}*.pdf"):
                ancien.unlink()
            html_vers_pdf(chemin_html, LIVRABLES / f"{nom}{suffixe}.pdf")

    print("Sprints :")
    for s in planning["sprints"]:
        st = stats[s["id"]]
        print(f"  {s['id']} engagé {st['engage']:>2} pts, ajouté {st['ajoute']} pts"
              + (f", réalisé {st['realise']} pts" if "realise" in st else ""))
    print(f"JIRA : {compte_jira}")
    if brouillon:
        print("\nATTENTION : noms des membres non renseignés dans config/equipe.yaml."
              "\nLes PDF portent le suffixe _BROUILLON. Remplissez les noms puis relancez.")


if __name__ == "__main__":
    main()
