# -*- coding: utf-8 -*-
"""Fabrique les pages du site à partir de leur contenu (tools/gabarits/<page>.html) :
même en-tête technique partout (sécurité CSP, iPhone, aperçu de partage, polices, version ?v= des fichiers).
  python tools/construire.py            → écrit <page>/index.html pour chaque gabarit
Un gabarit commence par des lignes « clé: valeur » (titre, description, og_titre, og_description, tete, scripts, corps, faq),
puis une ligne « --- », puis le contenu de <body> (sans l'en-tête ni le pied, ajoutés par assets/page.js).
L'accueil (index.html) est écrit à la main ; sa version ?v= est remplacée ici aussi pour garder UNE version pour tout le site."""
import json, os, re, shutil, sys

ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI)
VERSION = "20261205d"           # à changer à chaque modification des fichiers assets/ (le test vérifie une seule version)


def titre_seo(t, maxi=70):
    """SEO (08/11/2026, plan d'Ahmed pour tous les sites) : Google coupe les titres vers 60-70 caractères : le suffixe « | nom du site »
    (qui dit la langue) est gardé, la partie qui précède est coupée à un séparateur, sinon au dernier mot entier avec « … »."""
    if len(t) <= maxi:
        return t
    base, _, suffixe = t.rpartition(" | ")
    if not suffixe or len(suffixe) > 45:
        base, suffixe = t, ""
    place = maxi - (len(suffixe) + 3 if suffixe else 0)
    if len(base) > place:
        coupe = None
        for sep in (" : ", ": ", " — ", " (", " – "):
            i = base.rfind(sep, 0, place)
            if i >= 25:
                coupe = base[:i].rstrip(" ,;:—-")
                break
        base = coupe if coupe else base[:place - 1].rsplit(" ", 1)[0].rstrip(" ,;:—-(") + "…"
    return base + (" | " + suffixe if suffixe else "")


def desc_seo(d, maxi=165):
    """Description <= 165 caractères : fin de la dernière phrase entière si possible, sinon dernier mot entier + « … »."""
    if len(d) <= maxi:
        return d
    coupe = d[:maxi]
    i = max(coupe.rfind(". "), coupe.rfind("۔ "), coupe.rfind("。"))
    if i >= 60:
        return coupe[:i + 1]
    return coupe[:maxi - 1].rsplit(" ", 1)[0].rstrip(" ,;:—-(،") + "…"
BASE = "https://eau.clicvia.com/"
sys.path.insert(0, ICI)
import pages_langues as PL  # noqa: E402
import langues_plus  # noqa: E402
import gouvernorats  # noqa: E402  (28/11/2026 : gouvernorat d’un point d’après sa position, copie de Mosquées)
LANGUES = PL.LANGUES            # une vraie page par langue : ar/, en/, tr/, id/, ur/, de/, es/ (tools/pages_langues.py, 12/10/2026)
CSP = ("default-src 'self'; script-src 'self' https://gc.zgo.at https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; "
       "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://cdnjs.cloudflare.com https://prix-eaux-tunisie.goatcounter.com; "
       "connect-src 'self' https://data.waterpointdata.org https://overpass-api.de https://maps.mail.ru https://overpass.kumi.systems https://overpass.private.coffee https://overpass.openstreetmap.fr https://prix-eaux-tunisie.goatcounter.com https://formspree.io https://docs.google.com; object-src 'none'; base-uri 'self'; "
       "form-action 'self' https://formspree.io https://docs.google.com")


def lire_gabarit(chemin):
    texte = open(chemin, encoding="utf-8").read()
    tete, corps = texte.split("\n---\n", 1)
    meta = {}
    for ligne in tete.splitlines():
        if ":" in ligne and not ligne.startswith("#"):
            k, v = ligne.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, corps


def page(chemin_page, meta, corps):
    profondeur = chemin_page.count("/")
    r = "../" * profondeur
    dossier = chemin_page.rsplit("index.html", 1)[0]
    alt = PL.liens_hreflang(BASE, dossier, LANGUES)
    # en-tête : traductions (langues.js, avant page.js), règles, page commune (+ « tete », ex. pass.js) ; bas de page : les scripts propres à la page (« scripts »)
    tete = ["langues.js", "page.js"] + [s.strip() for s in meta.get("tete", "").split(",") if s.strip()]
    bas = [s.strip() for s in meta.get("scripts", "").split(",") if s.strip()]
    faq = ""
    if meta.get("faq"):
        q = json.load(open(os.path.join(ICI, "gabarits", meta["faq"]), encoding="utf-8"))
        faq = ('<script type="application/ld+json">\n' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": a, "acceptedAnswer": {"@type": "Answer", "text": b}} for a, b in q]}, ensure_ascii=False) + "\n</script>\n")
    attr_corps = (" " + meta["corps"]) if meta.get("corps") else ""
    robots = '<meta name="robots" content="noai, noimageai">' if meta.get("index", "oui") == "oui" else '<meta name="robots" content="noindex, noai, noimageai">'
    return f"""<!doctype html>
<html lang="fr" dir="ltr" translate="no" data-racine="{r}" data-chemin="{dossier}" data-fixe>
<head>
<meta charset="utf-8">
<meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
{robots}
<title>{titre_seo(meta['titre'])}</title>
<meta name="description" content="{desc_seo(meta['description'])}">
<link rel="canonical" href="{BASE}{chemin_page.rsplit('index.html', 1)[0]}">
{alt}<link rel="icon" href="{r}assets/logo.svg" type="image/svg+xml">
<link rel="manifest" href="{r}manifest.webmanifest">
<link rel="apple-touch-icon" href="{r}assets/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Points d'eau">
<meta name="theme-color" content="#0B6E78">
<meta property="og:title" content="{meta.get('og_titre', meta['titre'])}">
<meta property="og:description" content="{meta.get('og_description', meta['description'])}">
<meta property="og:image" content="{BASE}assets/og-image-v2.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:type" content="website">
<meta property="og:url" content="{BASE}{chemin_page.rsplit('index.html', 1)[0]}">
<meta property="og:site_name" content="Points d'eau Tunisie">
<meta property="og:locale" content="fr_FR">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700;800&family=Noto+Kufi+Arabic:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}assets/style.css?v={VERSION}">
{faq}{chr(10).join(f'<script src="{r}assets/{s}?v={VERSION}"></script>' for s in tete)}
</head>
<body{attr_corps}>
<header class="entete" id="entete"></header>
{corps.strip()}
<footer id="pied"></footer>
{"".join(f'<script src="{r}assets/{s}?v={VERSION}"></script>' + chr(10) for s in bas)}<script data-goatcounter="https://prix-eaux-tunisie.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</body>
</html>
"""


# ---- « Les points d'eau en chiffres » (28/11/2026, plan VIS.3 point 5 d'Ahmed) : Google et les assistants d'IA ne lisent que le
# TEXTE d'une page, pas la carte (points chargés par JavaScript). On écrit donc dans l'accueil, à la construction, le nombre de
# points de la carte en Tunisie par type et par source, et la date des chiffres. MÊMES données et MÊME filtre que la carte
# (donnees/points_eau.js, points retirés déjà exclus par tools/points_eau.py, points « monde » exclus comme le compteur de
# assets/points-eau.js). Par gouvernorat (28/11/2026, même méthode que le site Mosquées) : les données n'ont PAS de champ
# gouvernorat ; il est calculé d'après la POSITION du point (tools/gouvernorats.py, copie identique de celle de Mosquées : le point
# est dans le contour officiel du gouvernorat, tools/gouvernorats_tn.json = geoBoundaries TUN ADM1 tiré d'OpenStreetMap, ODbL) ;
# hors de tout contour : le plus proche à moins de 3 km, sinon ligne « Non classé ». Rien n'est deviné d'après un nom de ville.
TYPES_CHIFFRES = [("source", "Source naturelle", "عين ماء", "Natural spring"),
                  ("fontaine", "Fontaine d'eau potable", "حنفية ماء صالح للشرب", "Drinking fountain"),
                  ("robinet", "Robinet / point d'eau public", "حنفية عمومية", "Public tap / water point"),
                  ("majel", "Majel public", "ماجل عمومي", "Public majel (cistern)"),
                  ("puits", "Puits", "بئر", "Well")]
SOURCES_CHIFFRES = [("osm", "OpenStreetMap (carte libre)", "⁨OpenStreetMap⁩ (خريطة حرة)", "OpenStreetMap (free map)"),
                    ("ajem", "Association AJEM (majels de Djerba)", "جمعية ⁨AJEM⁩ (مواجل جربة)", "AJEM association (Djerba majels)"),
                    ("visiteur", "Signalés par les visiteurs", "أضافها الزوار", "Reported by visitors")]


def lire_points():
    t = open(os.path.join(RACINE, "donnees", "points_eau.js"), encoding="utf-8").read()
    return json.loads(t[t.index("{"):t.rindex("}") + 1])


def compter_points(d):
    """(points de la carte en Tunisie, {type: n}, {source: n}) — même filtre que le compteur de la carte."""
    pts = [p for p in d.get("points", []) if not p.get("monde")]
    return pts, {t: sum(p["type"] == t for p in pts) for t, *_ in TYPES_CHIFFRES}, {s: sum(p.get("src") == s for p in pts) for s, *_ in SOURCES_CHIFFRES}


def _l(fr, ar, en):
    return f'<span data-l="fr">{fr}</span><span data-l="ar">{ar}</span><span data-l="en">{en}</span>'


def _date(iso):
    iso = (iso or "")[:10]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", iso):
        raise SystemExit(f"donnees/points_eau.js : date illisible « {iso} »")
    return f'<time datetime="{iso}">{iso[8:10]}/{iso[5:7]}/{iso[:4]}</time>'


TEXTES_CHIFFRES = {
    "titre": ("Les points d'eau en chiffres", "نقاط الماء بالأرقام", "Water points in figures"),
    "intro": ("Les points d'eau de la carte en Tunisie, par type, par source et par gouvernorat, calculés à partir des mêmes données que la carte.",
              "نقاط الماء على الخريطة في تونس، حسب النوع وحسب المصدر وحسب الولاية، محسوبة من نفس بيانات الخريطة.",
              "The water points on the map in Tunisia, by type, by source and by governorate, counted from the same data as the map."),
    "par_gouv": ("Par gouvernorat", "حسب الولاية", "By governorate"),
    "gouv": ("Gouvernorat", "الولاية", "Governorate"),
    "non_classe": ("Non classé", "غير مصنّف", "Not classified"),
    "methode": ("Le gouvernorat de chaque point est calculé d'après sa position : le point est dans le contour officiel du gouvernorat (OpenStreetMap). Seuls les gouvernorats qui ont au moins un point d'eau sur la carte sont listés.",
                "تُحسب ولاية كل نقطة حسب موقعها: النقطة داخل الحدود الرسمية للولاية (⁨OpenStreetMap⁩). لا تُذكر إلا الولايات التي لها نقطة ماء واحدة على الأقل على الخريطة.",
                "The governorate of each point is calculated from its position: the point is inside the official boundary of the governorate (OpenStreetMap). Only governorates with at least one water point on the map are listed."),
    "type": ("Type de point d'eau", "نوع نقطة الماء", "Type of water point"),
    "nombre": ("Nombre", "العدد", "Number"),
    "total": ("Total en Tunisie", "المجموع في تونس", "Total in Tunisia"),
    "source": ("Source", "المصدر", "Source"),
    "date": ("Date des chiffres :", "تاريخ الأرقام:", "Date of the figures:"),
    "osm": ("Relevé OpenStreetMap du :", "تاريخ مسح ⁨OpenStreetMap⁩:", "OpenStreetMap survey of:"),
    "monde": ("Ailleurs dans le monde, les points d'eau sont lus en direct quand vous déplacez la carte : ils ne sont pas comptés ici.",
              "في باقي العالم، تُقرأ نقاط الماء مباشرة عند تحريك الخريطة: لا تُحتسب هنا.",
              "Elsewhere in the world, water points are read live when you move the map: they are not counted here."),
}


def bloc_chiffres(d):
    """Bloc HTML (repères <!--chiffres--> de index.html) et total. Replié au départ (règle commune § 66 : titre + pastille du nombre)."""
    pts, par_type, par_src = compter_points(d)
    n = len(pts)
    if n != sum(par_type.values()) or n != sum(par_src.values()):
        raise SystemExit("points d'eau en chiffres : un point a un type ou une source inconnus (somme différente du total)")
    T = {k: _l(*v) for k, v in TEXTES_CHIFFRES.items()}
    lignes = "".join(f'<tr><td>{_l(fr, ar, en)}</td><td class="m">{par_type[t]}</td></tr>\n' for t, fr, ar, en in TYPES_CHIFFRES if par_type[t])
    c = {}
    for p in pts:                                   # chaque point compté une fois, dans le gouvernorat qui contient sa position
        g = gouvernorats.gouvernorat(p["lat"], p["lon"])
        c[g] = c.get(g, 0) + 1
    noms = {iso: (fr, ar) for iso, fr, ar in gouvernorats.GOUVERNORATS}
    par_g = sorted(((k, v) for k, v in c.items() if k), key=lambda x: (-x[1], noms[x[0]][0]))
    lignes_g = "".join(f'<tr data-gouv="{iso}"><td>{_l(noms[iso][0], noms[iso][1], noms[iso][0])}</td><td class="m">{v}</td></tr>\n' for iso, v in par_g)
    if c.get(None):
        lignes_g += f'<tr data-gouv=""><td>{T["non_classe"]}</td><td class="m">{c[None]}</td></tr>\n'
    print(f"points d'eau en chiffres : {len(par_g)} gouvernorats, non classés : {c.get(None, 0)}")
    lignes_src = "".join(f'<tr><td>{_l(fr, ar, en)}</td><td class="m">{par_src[s]}</td></tr>\n' for s, fr, ar, en in SOURCES_CHIFFRES if par_src[s])
    return (f'<!--chiffres-->\n<section class="carte pe-chiffres" id="chiffres" data-total="{n}">\n<details>\n'
            f'<summary><h2>{T["titre"]}</h2> <span class="pe-pastille">{n}</span></summary>\n'
            f'<p>{T["intro"]}</p>\n'
            f'<table class="bareme pe-chiffres-types"><thead><tr><th>{T["type"]}</th><th>{T["nombre"]}</th></tr></thead>\n<tbody>\n{lignes}'
            f'<tr class="ici"><td>{T["total"]}</td><td class="m">{n}</td></tr>\n</tbody></table>\n'
            f'<table class="bareme pe-chiffres-sources"><thead><tr><th>{T["source"]}</th><th>{T["nombre"]}</th></tr></thead>\n<tbody>\n{lignes_src}</tbody></table>\n'
            f'<details class="pe-chiffres-gouv"><summary><span>{T["par_gouv"]}</span> <span class="pe-pastille">{len(par_g)}</span></summary>\n'
            f'<table class="bareme pe-chiffres-gouvernorats"><thead><tr><th>{T["gouv"]}</th><th>{T["nombre"]}</th></tr></thead>\n<tbody>\n{lignes_g}</tbody></table>\n'
            f'<p class="aide">{T["methode"]}</p>\n</details>\n'
            f'<p class="aide pe-chiffres-date">{T["date"]} {_date(d.get("maj"))} · {T["osm"]} {_date(d.get("osm_maj"))}</p>\n'
            f'<p class="aide">{T["monde"]}</p>\n'
            f'</details>\n</section>\n<!--/chiffres-->'), n

def main():
    dossier = os.path.join(ICI, "gabarits")
    n = 0
    chemins = [""]                # pages proposées à Google (dossier depuis la racine ; « » = accueil)
    for nom in sorted(os.listdir(dossier)):
        if not nom.endswith(".html"):
            continue
        meta, corps = lire_gabarit(os.path.join(dossier, nom))
        chemin = nom[:-5].replace("__", "/") + "/index.html"      # « pass__conditions.html » → pass/conditions/index.html
        dest = os.path.join(RACINE, chemin)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, "w", encoding="utf-8", newline="\n").write(PL.faq_francaise(page(chemin, meta, corps)))
        n += 1
        if meta.get("index", "oui") == "oui":
            chemins.append(chemin.rsplit("index.html", 1)[0])
    # une seule version ?v= pour tout le site (accueil écrit à la main compris) ; même en-tête de langue que les autres pages
    acc = os.path.join(RACINE, "index.html")
    t = open(acc, encoding="utf-8").read()
    t2 = re.sub(r"\?v=\d{8}[a-z]", "?v=" + VERSION, t)
    bloc, total = bloc_chiffres(lire_points())
    if "<!--chiffres-->" not in t2:
        raise SystemExit("index.html : repères <!--chiffres--> … <!--/chiffres--> absents")
    t2 = re.sub(r"<!--chiffres-->.*?<!--/chiffres-->", lambda m: bloc, t2, count=1, flags=re.S)
    t2 = re.sub(r'<b id="pe-total">\d*</b>', f'<b id="pe-total">{total}</b>', t2, count=1)   # même nombre que la carte, lisible sans JavaScript
    t2 = re.sub(r'<html lang="fr" dir="ltr" translate="no"[^>]*>', '<html lang="fr" dir="ltr" translate="no" data-racine="" data-chemin="" data-fixe>', t2, count=1)
    t2 = re.sub(r'(?:<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n)+', lambda m: PL.liens_hreflang(BASE, "", LANGUES), t2, count=1)
    if t2 != t:
        open(acc, "w", encoding="utf-8", newline="\n").write(t2)
    # une vraie page par langue, tirée de chaque page française ; plan du site avec toutes les adresses
    trads = PL.lire_traductions(os.path.join(RACINE, "assets", "langues.js"))
    # les 7 langues ajoutées le 13/10/2026 (it, pt, nl, zh, ja, ko, hi) : tools/langues_plus/ ; mêmes textes que assets/langues.js
    plus, ui = langues_plus.charger()
    if set(ui) != set(trads["tr"]):
        raise SystemExit("tools/langues_plus/_francais.json n'a pas les mêmes textes que assets/langues.js : "
                         + " | ".join(sorted(set(trads["tr"]) ^ set(ui))[:5]))
    trads.update(plus)
    # un dictionnaire d'interface PAR langue (assets/l/<langue>.js) : une page de langue ne charge que le sien
    os.makedirs(os.path.join(RACINE, "assets", "l"), exist_ok=True)
    for l in PL.NOUVELLES:
        open(os.path.join(RACINE, "assets", "l", l + ".js"), "w", encoding="utf-8", newline="\n").write(
            "/* GÉNÉRÉ par tools/construire.py (assets/langues.js et tools/langues_plus/) — textes de cette langue, chargés\n"
            "   seulement par les pages de cette langue ; clé = texte français exact. */\n"
            f"window.TRADUCTIONS = window.TRADUCTIONS || {{}};\nwindow.TRADUCTIONS.{l} = "
            + json.dumps(trads[l], ensure_ascii=False, indent=0, sort_keys=True) + ";\n")
    for l in LANGUES[1:]:
        if os.path.isdir(os.path.join(RACINE, l)):
            shutil.rmtree(os.path.join(RACINE, l))
    adresses, manque = [], 0
    for c in chemins:
        fr = open(os.path.join(RACINE, c, "index.html"), encoding="utf-8").read()
        adresses.append(c)
        for l in LANGUES[1:]:
            texte, m = PL.variante(fr, BASE, c, l, LANGUES, trads.get(l, {}))
            dest = os.path.join(RACINE, l, c, "index.html")
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            open(dest, "w", encoding="utf-8", newline="\n").write(texte)
            manque += m
            adresses.append(f"{l}/{c}")
    maj = f"{VERSION[:4]}-{VERSION[4:6]}-{VERSION[6:8]}"        # date de la dernière modification (tirée de VERSION)
    sm = os.path.join(RACINE, "sitemap.xml")
    video = "".join(re.findall(r"  <url><loc>[^<]*/video/[^<]*</loc>.*?</url>\n", open(sm, encoding="utf-8").read())) if os.path.exists(sm) else ""
    open(sm, "w", encoding="utf-8", newline="\n").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{BASE}{a}</loc><lastmod>{maj}</lastmod></url>\n" for a in adresses) + video + "</urlset>\n")
    # plan Google du 25/11/2026 (B.2) : date du dernier VRAI changement de chaque page (empreinte gardée dans donnees/lastmod.json,
    # outil commun tools/lastmod.py) au lieu de la date de VERSION pour toutes ; une page noindex sort du plan
    sys.path.insert(0, ICI)
    import lastmod
    xml = open(sm, encoding="utf-8").read()
    xml2 = lastmod.honnete(xml, RACINE, BASE, "donnees/lastmod.json")
    if xml2 != xml:
        open(sm, "w", encoding="utf-8", newline="\n").write(xml2)
    print(f"{n} page(s) écrite(s) en {len(LANGUES)} langues ({len(adresses)} adresses), {manque} texte(s) resté(s) en anglais, version {VERSION}")


if __name__ == "__main__":
    sys.exit(main())
