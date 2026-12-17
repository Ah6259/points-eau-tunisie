# Points d'eau Tunisie (points-eau-tunisie)

## EN TOUT PREMIER (24/11/2026, problème vu par Ahmed)
- La mémoire générale, les « update workflow » et le journal de TOUS les sites sont dans le dépôt PRIVÉ **`Ah6259/projets-ahmed`**
  (le dépôt général), PAS ici. Une session ouverte sur ce seul dépôt ne voit donc pas le dernier travail d'Ahmed (le 24/11, une session
  a répondu « dernier update workflow : 22/11 » alors qu'il y en avait deux le jour même dans projets-ahmed).
- **Au début de CHAQUE session, avant de répondre quoi que ce soit** : si `../projets-ahmed` n'existe pas, le brancher
  (`add_repo` Ah6259/projets-ahmed, puis `git clone --depth 30 https://github.com/Ah6259/projets-ahmed ../projets-ahmed`) ; sinon `git pull` ;
  puis `python3 "debut de session.py" points-eau` dans `../projets-ahmed` et en résumer le résultat à Ahmed.
- « Dernier workflow / dernière mise à jour » = regarder `git log` de projets-ahmed ET de ce dépôt (toutes branches), jamais un seul.

Fichier lu par Claude Code au début de chaque session. **Dépôt PUBLIC : rien de personnel ni de secret.** Répondre à Ahmed
**en français**, simplement. Toujours `git pull` avant de modifier, commit + push à la fin (Ahmed travaille aussi du téléphone).
Nouveau PC : `git config user.name Ah6259` et `git config user.email 200752748+Ah6259@users.noreply.github.com`.
Règles communes : `../../regles communes a tous les sites.md`.

## Le site (créé le 09/10/2026, idée d'Ahmed : « où trouver les sources d'eau, robinets publics, majels de Djerba et du Sud »)
- **https://eau.clicvia.com/** (depuis le 11/10/2026 ; l'ancienne adresse ah6259.github.io/points-eau-tunisie/ redirige seule) —
  **21 langues** depuis le 13/10/2026 (`LANGUES` de `tools/pages_langues.py` : fr, ar, en, tr, id, ur, de, es, it, pt, nl, zh, ja,
  ko, hi, ru, vi, th, tl, sv, ro ; détail plus bas). Au départ (09/10/2026) : FR, AR, EN écrits dans les pages ; turc, indonésien,
  ourdou, allemand, espagnol dans `assets/langues.js` (clé = texte français exact ; tout nouveau texte y est traduit, le test le vérifie). Site SÉPARÉ de Prix des Eaux (décision d'Ahmed : sinon les
  visiteurs ne comprennent pas le lien) ; liens dans les deux sens (carte sur l'accueil + pied de page).
- Accueil : carte Leaflet (fond OpenStreetMap, cdnjs) des points (`donnees/points_eau.js`), filtres par type (jamais un filtre
  à 0), « Autour de moi » (5 plus proches, itinéraire Google Maps par lien), signalement, « c'est vrai » / « n'existe plus ».
  Avertissement « Eau non contrôlée » en tête (obligatoire). Google Maps : SEULEMENT des liens (recherche, itinéraire) ;
  jamais de données Google copiées (conditions de Google), la clé Places du dossier dispatch n'est PAS utilisée ici.
- `coran-et-eau/` : versets et hadiths sur l'eau (déplacés du site Prix des Eaux le 09/10/2026, demande d'Ahmed).
- Partie payante : AUCUNE (décision prise sans Ahmed, à lui confirmer : un site d'entraide / sadaqa).

## Données et robots
- `tools/points_eau_osm.py` (robot `osm.yml`, tous les 3 mois : 1er janvier, avril, juillet, octobre) : OpenStreetMap, 5 serveurs Overpass, aire du pays admin_level=2 ;
  sources, fontaines, robinets/points d'eau, citernes, puits (privés exclus) → `donnees/points_osm.json` (ancien gardé en panne).
- `tools/signalements_points.py` (robot `signalements.yml`, toutes les 2 h ; depuis le 10/10/2026 commit SEULEMENT si un point change, ou chaque semaine : `doit_ecrire`) : lit le CSV PUBLIC du Google Forms du site Prix des
  Eaux (même formulaire : format POINT / POINT-OK / POINT-KO, marque = « type|nom » ou id, lieu = « lat,lon|jeton »).
  Le robot du site des Eaux ignore ces lignes. Règles dans `tools/points_eau.py` (Tunisie, type, nom nettoyé, 10/navigateur,
  doublon < 40 m = confirmation, statut signalé/confirmé, retiré si « n'existe plus » majoritaire ≥ 2, ≥ 3 pour OSM).
  **Feuille illisible (23/10/2026, § 17 + § 38)** : erreur réseau, page HTML (connexion Google), réponse vide ou colonnes
  manquantes = relue 2 fois (2 puis 4 min) ; toujours illisible : carte non touchée, début noté dans
  `donnees/signalements_etat.json`, robot ROUGE si la panne dure plus de 2 jours. Feuille lisible sans nouveau signalement = vert.
  Test : `tools/test_signalements_points.py` (sans réseau).
- **Alertes (23/10/2026, comme Mosquées)** : `signalements.yml` et `osm.yml` ouvrent une issue « alerte-robot » en cas d'échec
  (e-mail à Ahmed) et la referment seuls au passage suivant réussi.

## Fabrication et tests
- Pages : `python tools/construire.py` (gabarits `tools/gabarits/`, une seule version `VERSION`) ; accueil écrit à la main.
- Tests : `node tools/test_site.mjs`, `python tools/test_points.py`, `python tools/test_sabotage.py` (9 sabotages),
  `node tools/test_sw.mjs`, `node tools/test_avis.mjs`, `python tools/test_signalements_points.py` ; tous dans `tests.yml`.
- **« Tunisie et monde » (09/10/2026, demande d'Ahmed : que les visiteurs sachent que la carte couvre le monde)** : nom affiché
  (en-tête, pied de page, manifeste) « Points d'eau de Tunisie et du monde / نقاط الماء في تونس والعالم » (adresse du site inchangée)
  + bandeau `.monde-bande` juste au-dessus de la carte : « 🌍 Le monde entier est sur la carte », villes d'exemple (`data-ville-ex`,
  La Mecque, Istanbul, Paris, Le Caire → recherche Nominatim, une requête par appui) et « Voir le monde » (`data-monde-vue`).
  Nom SANS tiret (demande d'Ahmed du 09/10) ; sur téléphone il passe sur 2-3 lignes (`.logo-nom`, media 560 px) ; titre Google
  « Où trouver de l'eau en Tunisie et dans le monde : … » ; recherche de ville : `chercherVille` de points-eau.js (CSP : nominatim).

- **Adresse depuis le 11/10/2026 : https://eau.clicvia.com/** (domaine clicvia.com d'Ahmed, ligne DNS `CNAME eau → ah6259.github.io` nuage gris, fichier `CNAME`). L'ancienne adresse ah6259.github.io/points-eau-tunisie/ redirige seule. Site à la racine « / » : `BASE_SITE` de assets/page.js (sw.js, vidéo) ; GoatCounter garde le préfixe `/points-eau-tunisie`. Si l'outil vidéo réécrit le bloc VIDEO_SITE, remettre `"base": BASE_SITE` et l'ORIGINE eau.clicvia.com.

- **11/10/2026 — les 5 photos de l'accueil défilent seules sur téléphone** (demande d'Ahmed : « ça donne une vie au site ») :
  assets/page.js ajoute une copie des 5 photos (`li.copie`, cachée aux lecteurs d'écran) et la classe `.defile` ; style.css les fait
  glisser de droite à gauche (15 s pour les 5, ≈ 3 s par photo ; pause au toucher ; même sens en arabe ; arrêt si « moins d'animations ») ;
  sur ordinateur (≥ 700 px) les 5 restent côte à côte, sans mouvement. Testé par test_site.mjs.
- **11/10/2026 — aperçu WhatsApp** : petite vignette chez un ami → ajout de og:url / og:site_name / og:locale (comme Prix des Eaux) et image renommée `assets/og-image-v2.jpg` (WhatsApp garde l'ancienne en mémoire : nouveau nom à chaque changement).

- **Visibilité Google (12/10/2026, règle commune § 8)** : liens vers nos autres sites en `https://<site>.clicvia.com/` (jamais `ah6259.github.io`), lien « Tous nos services » → https://clicvia.com/ dans le pied de page, `robots.txt` avec ligne Sitemap, `sitemap.xml` daté, JSON-LD sur l'accueil, clé IndexNow `377f054ba9c5ed40d6796adc8d87d1e8.txt` à la racine (ne pas supprimer : robot `indexnow` du portail). Contrôle : `node "outils visibilite/controle.mjs"` (dépôt projets-ahmed). Sitemap envoyé dans Search Console par Ahmed le 12/10/2026.

- **Google + Bing (12/10/2026)** : sitemap envoyé par Ahmed dans Google Search Console et dans Bing Webmaster Tools (site clicvia.com/), indexation de l'accueil demandée. Pour un nouveau site : mêmes gestes, voir `nouveau site - procedure.md` § 4 étape 5 (dépôt projets-ahmed).

- **UNE ADRESSE PAR LANGUE (12/10/2026, visibilité Google — demande d'Ahmed, même méthode que Mosquées)** : chaque page existe en
  français à son adresse d'origine ET dans `ar/`, `en/`, `tr/`, `id/`, `ur/`, `de/`, `es/` (28 pages), déjà écrite dans la langue
  (`<html lang>`, sens, titre = `<h1>` + nom du site, description = introduction, texte, adresse officielle, hreflang, x-default =
  anglais). `tools/construire.py` écrit les pages françaises puis `tools/pages_langues.py` en tire les 7 autres et refait
  `sitemap.xml` (32 adresses + vidéo) — **ne jamais modifier à la main un fichier de `ar/ … es/`**. Liens entre pages : dans le
  dossier de la langue ; `assets/`, `donnees/` : à la racine ; `video/` reste une seule page (`?lang=`).
  `assets/page.js` : la langue est celle de l'ADRESSE ; le bouton de langue ouvre l'autre adresse et garde le choix
  (`langue-points-eau`) ; ancien lien `?lang=ar` ou choix déjà fait → bonne adresse ; jamais de changement d'après la langue du
  téléphone seule (Google lirait de l'anglais sur la page française) : lien « English → » proposé sous le menu.
  Nouveau texte français : le traduire dans `assets/langues.js` ; la construction dit « N texte(s) resté(s) en anglais » (0 attendu).

- **21 LANGUES (13/10/2026, demande d'Ahmed : mêmes langues que Mosquées et The Message)** : it, pt, nl, zh, ja, ko, hi puis ru, vi, th, tl, sv, ro ajoutées
  aux 8 d'origine. 4 pages × 21 langues, 84 adresses dans le plan du site. Textes des 13 nouvelles langues :
  `tools/langues_plus/<langue>.txt` (une ligne « numéro<TAB>traduction » par texte de `_francais.json`, 193 textes), module
  `tools/langues_plus.py`. **Nouveau texte français** : l'ajouter dans `assets/langues.js` (5 langues) ET à la fin de
  `_francais.json` + une ligne dans chacun des 13 `.txt` (la construction s'arrête sinon).
  Page « Le Coran et l'eau » : versets = traduction OFFICIELLE QuranEnc de chaque langue (dans le gabarit, jamais traduits par
  nous) ; hadiths = « traduction approximative du sens », comme en français. Une page de langue ne garde que la traduction de
  sa langue et ne charge que son dictionnaire `assets/l/<langue>.js`. Traductions écrites par Claude, non relues par des natifs.

- **Test CSP des images (18/10/2026, VS.9, tous les sites qui affichent des images d'autres sites)** : test_site.mjs vérifie que
  chaque image d'un autre site (balise `<img>`, fond de carte OpenStreetMap, image citée par un script ou les données) est autorisée
  par la CSP `img-src` de SA page (cas vu sur Mosquées : 144 photos bloquées). Aucune violation ici. Nouveau serveur d'images = l'ajouter à `img-src`.

- **Carte Leaflet isolée (règle commune, 18/10/2026)** : `.leaflet-container{isolation:isolate;z-index:0}` dans assets/style.css (les couches Leaflet, 400+, ne passent plus devant une liste ou une fenêtre) ; listes et fenêtres au-dessus de la carte au z-index ≥ 1000 (`.langues-liste` 1100, `.help-pop` 1000) ; testé dans test_site.mjs. Recherche « au son » (§ 27) : rien à faire ici, la recherche de ville va à Nominatim (service extérieur, pas de filtre local).

- **19/10/2026 — Visiteur simulé : contrôle des ESPACES (§ 29)** : titre de la barre « Signaler » caché SOUS le bouton › dans les langues longues (it, es, ru) → coupé par « … » ; bouton « Envoyer » de la fenêtre centré (24 px au-dessus et au-dessous) ; version 20261019a ; 0 anomalie.

- **RÈGLE D'AHMED (25/10/2026, règle commune § 44) : la page « Comment fonctionne le site ? » (`a-propos/`, h1 « Comment fonctionne
  le site ? » / « كيف يعمل الموقع؟ », 21 langues) est mise à jour à CHAQUE modification visible, dans le même envoi** ; test `FONCTIONS`
  dans `tools/test_site.mjs` (repère dans le code ou les pages → phrase attendue dans la page : une fonction présente mais non
  expliquée = test rouge = publication bloquée). Nouvelle fonction = une ligne dans `FONCTIONS` + une ligne dans la liste
  « Comment s'en servir » de `tools/gabarits/a-propos.html` (fr, ar, en) + sa traduction dans `assets/langues.js` (5 langues) et à la
  fin de `tools/langues_plus/_francais.json` + chaque `.txt` (13 langues). Liens : sous le titre de l'accueil (`.lien-comment`) et
  dans le pied de page (`assets/page.js`). Version 20261025a.

- **08/11/2026 — plan SEO d'Ahmed appliqué à ce site (phase 2 ; contrôle commun `outils visibilite/controle_seo.mjs` de projets-ahmed ;
  plan : `consignes des taches/seo-eau.md`)** : `titre_seo()` / `desc_seo()` dans `tools/construire.py` et `tools/pages_langues.py`
  (titre <= 70 caractères, le suffixe « | nom du site » est gardé et la base coupée à un séparateur ; description <= 165 coupée en fin de
  phrase) ; accueil : titre « Où trouver de l'eau en Tunisie : sources, fontaines, majels (gratuit) », description 165. Les 84 pages
  des 21 langues refaites ; tests verts (site, points, sabotage, sw, avis, signalements). Page « Le Coran et l'eau » : les deux
  sous-titres passent de h3 à h2 (plus de saut h1 -> h3, contrôle en ligne du 08/11).

## 21/11/2026 — mode sombre lisible (signalé par Ahmed, tous les sites)
- En sombre, la couleur principale `--vert` devient claire (#5CC6CF) : le texte blanc posé dessus (« Carte », « Autour de moi », « Chercher »,
  « Envoyer ») était illisible (contraste 2,0). Nouvelle variable `--sur-vert` (blanc en clair, `--bg` foncé en sombre) dans assets/style.css
  pour tout texte posé sur `--vert` / `--avis-c` / `--p` ; bouton « Partager » de la vidéo sur `--carte` ; boutons « C'est vrai » des bulles
  de la carte avec une couleur de texte fixe. Contrôle : 0 texte sous 3 de contraste (clair et sombre). VERSION 20261121a.
- **21/11/2026 — outil vidéo réparé** : `tools/page_video.mjs` recopiait de la page modèle (À propos, à langue fixe) les liens hreflang et
  `data-fixe` / `data-chemin` : la page vidéo se croyait la page À propos. Il les retire maintenant ; anglais ajouté dans `tools/page_video.json`.
  Test n° 7 de `tools/test_video.mjs` (vérifié par sabotage). `node tools/page_video.mjs` peut de nouveau être relancé.

## 22/11/2026 — Google + IA (demande d'Ahmed : « que Google et les IA indexent nos sites »)
- État Search Console (21/11) : accueil « Crawled - currently not indexed » (dernière visite de Google le 12/10), coran-et-eau/ « Discovered » ;
  requêtes vues : « eau autour de moi », « source eau potable autour de moi » (position 4 à 7).
- Accueil (index.html, recopié dans les 21 langues par pages_langues.py) : JSON-LD WebSite (nom, autres noms, 21 langues) + éditeur
  `Organization` Clicvia (@id https://clicvia.com/#organisation, page Facebook) ; description française « … l'eau potable autour de vous ».
- robots.txt (assistants IA de recherche permis, entraînement refusé) et llms.txt (sans chiffre) déjà bons : inchangés.
  Pas de nouvelle phrase dans « Comment fonctionne le site ? » (21 langues : l'éditeur est dit dans le JSON-LD).

## 25/11/2026 — plan Google (B.2, « fais » d'Ahmed après la chute Google d'octobre)
- **lastmod HONNÊTE** : la fin de tools/construire.py passe le plan du site par `tools/lastmod.py` (outil COMMUN, copié tel quel) : date du
  dernier VRAI changement du contenu de chaque page (empreinte du titre, de la description, du texte et des images, SANS menus, pied,
  scripts, ?v= ni dates) gardée dans `donnees/lastmod.json` (enregistré avec les pages) au lieu de la date de VERSION pour toutes ;
  page noindex = hors du plan. Test : `python tools/test_lastmod.py donnees/lastmod.json` (tests.yml ; données inventées + vrai plan ;
  vérifié par sabotage). Pages maigres : aucune (4 pages × 21 langues, toutes de vraies traductions), rien en noindex.

## 28/11/2026 — « Les points d'eau en chiffres » (plan VIS.3 point 5 d'Ahmed : Google et les IA ne lisent que le TEXTE, pas la carte)
- Sous la carte de l'accueil (21 langues), partie `section#chiffres` repliée au départ (règle § 66 : titre + pastille du total), ÉCRITE
  dans la page par `bloc_chiffres()` de `tools/construire.py` entre les repères `<!--chiffres-->…<!--/chiffres-->` de index.html (ne pas
  l'écrire à la main) : nombre de points de la carte en Tunisie par type (types sans point non montrés, comme les filtres) et par source
  (OpenStreetMap, AJEM = majels de Djerba, visiteurs), total, « Date des chiffres » (`maj` de donnees/points_eau.js) et « Relevé
  OpenStreetMap du » (`osm_maj`) ; le compteur `#pe-total` du haut est lui aussi écrit dans la page (avant : 0 sans JavaScript).
  MÊMES données et même filtre que la carte (points retirés déjà exclus par points_eau.py, points « monde » exclus). Le 28/11 : 357 points
  (43 sources, 18 fontaines, 12 robinets, 212 majels, 72 puits ; 145 OpenStreetMap, 212 AJEM).
- **Par gouvernorat (28/11/2026, après-midi, « fais » d'Ahmed, même méthode que le site Mosquées)** : tableau « Par gouvernorat » replié dans la
  section (`details.pe-chiffres-gouv`, pastille = nombre de gouvernorats listés ; colonnes Gouvernorat + Nombre seulement, lisible à 390 px).
  Les données n'ont AUCUN champ gouvernorat : il est calculé d'après la POSITION du point par `tools/gouvernorats.py` (point dans le contour
  officiel) avec `tools/gouvernorats_tn.json` (geoBoundaries TUN ADM1, tiré d'OpenStreetMap, ODbL, simplifié à ~20 m) — COPIES IDENTIQUES de
  celles de mosquees-tunisie (les modifier là-bas puis recopier). Hors de tout contour : le plus proche à moins de 3 km, sinon ligne « Non classé »
  (jamais deviné d'après un nom). Seuls les gouvernorats avec au moins un point sont listés (la phrase sous le tableau le dit), triés par nombre.
  Noms : nom officiel en lettres latines, arabe en arabe ; dans les autres langues, mêmes noms que l'accueil de Mosquées (Sefâkus, 突尼斯市…),
  sinon le nom officiel ; 24 clés dans assets/langues.js et tools/langues_plus/. Le 28/11 : 20 gouvernorats, 0 non classé — Médenine 236 (majels
  de Djerba), Kébili 27, Gabès 16, Tataouine 9, Sfax 8… Test test_site.mjs : gouvernorat RECALCULÉ en JS d'après la position (21 langues), somme =
  total, tri, replié ; sabotage « nombre faux pour Sfax dans ar/ » dans test_sabotage.py. VERSION 20261128b.
- Les chiffres suivent les données : `signalements.yml` et `osm.yml` relancent `python tools/construire.py` avant d'enregistrer
  (pages des 21 langues comprises). Textes : `TEXTES_CHIFFRES` / `TYPES_CHIFFRES` / `SOURCES_CHIFFRES` de construire.py, traduits dans
  assets/langues.js (5 langues) et tools/langues_plus/ (13 langues). « Comment fonctionne le site ? » : ligne « Les points d'eau en
  chiffres » (… par type, par source et par gouvernorat) + FONCTIONS. Test test_site.mjs (21 langues, total = carte, sommes, dates, replié, sans NaN) vérifié par 2 sabotages (un
  nombre changé dans en/index.html ; un point retiré des données sans refaire les pages). VERSION 20261128a.

## 29/11/2026 — une page = une seule langue, y compris les textes CACHÉS (règle commune § 73, « corrige maintenant » d'Ahmed)
- Défauts vus en ligne (controle_seo.mjs) : sur ar/, placeholder « Ex. Paris, Istanbul, Le Caire… » et aria-label « Carte des points d'eau » en
  français ; dans les 20 autres langues aussi (placeholder, aria-label, alt restaient ceux de la page française) ; descriptions de coran-et-eau/ et
  majels-et-puits/ (et le titre des majels) en français + anglais + arabe sur la page française.
- `traduire_attributs()` de `tools/pages_langues.py` : tout élément qui porte `data-ph-ar` / `data-alt-ar` / `data-aria-ar` / `data-title-ar`
  (+ `-en`) reçoit placeholder / alt / aria-label / title dans la langue de la page (arabe et anglais : ces attributs ; les 18 autres : traduction
  du texte français par les dictionnaires, assets/langues.js + tools/langues_plus/, sinon compté « resté en anglais ») ; `data-…-fr` garde le
  français (clé des traductions faites par assets/page.js, qui traduit aussi `data-aria-*`). **Nouveau texte caché = ses attributs data-…-ar / -en
  + sa traduction dans les dictionnaires** (« Fermer », « Carte pour placer le point d'eau » ajoutés). Gabarits : titres et descriptions en français seul.
- Test `§ 73` de tools/test_site.mjs (toutes les pages construites) : page non arabe sans lettre arabe dans les textes cachés (ourdou non lu),
  page arabe sans phrase française, aucun texte caché resté en français sur une page d'une autre langue ; vérifié par sabotage. VERSION 20261129a.

## 05/12/2026 — DESIGN.1 (§ 77, même amélioration que voiture.clicvia.com)
- Contrôle commun `audit_accueils.mjs` : avant, liens du pied à 21 px (D6) et menu du haut qui défile sans signe (D5) ; après : 0 défaut (accueil FR et ar/, 390 et 1280 px).
  Bloc « DESIGN.1 » avant la fin d'assets/style.css (`footer nav a{min-height:44px}`, `.deborde-fin` estompé au bout, aussi en arabe / ourdou) et d'assets/page.js
  (classe `deborde-fin` sur `.menu .wrap` tant qu'il reste à voir, `window.majDebordement`). Test « DESIGN.1 » de tools/test_site.mjs (vérifié par sabotage). VERSION 20261205a.

## 05/12/2026 — page citerne/ (PE.CITERNE, demande d'Ahmed)
- Page « Une citerne d'eau à la maison » (`citerne/` + 20 langues ; gabarit `tools/gabarits/citerne.html`, fabriqué une fois par un script : modifier
  le gabarit puis `python tools/construire.py`) : principe en 2 lignes, schéma SVG DESSINÉ dans la page (classes `.ci-svg`, couleurs = variables
  du site, mode sombre lisible ; étiquettes = `<tspan data-l>`, aria-label via data-aria-ar/en), 13 pièces numérotées (mêmes numéros que le
  schéma), 8 étapes, tableaux « Quelle citerne ? » (≈ 100 L/personne/jour en coupure, guide KSB) et « Quel surpresseur ? » (0,5 / 0,75 / 1 CV),
  « Où acheter ? » (prix relevés le 05/12/2026, SEULEMENT ceux de l'étude `points d'eau Tunisie/etude citerne surpresseur 2026-12-05.md` de
  projets-ahmed ; Arkan et Brico Bouhlel sans prix ; liens `noopener nofollow`), FAQ (4 questions). Parties repliées (§ 66).
- JSON-LD FAQPage : `<script type="application/ld+json" data-faq>` rempli à la construction depuis les `details.faq` de la page, dans la langue
  de chaque page (`faq_jsonld()` / `faq_francaise()` de tools/pages_langues.py) : toute page peut s'en servir.
- 80 textes ajoutés (assets/langues.js + tools/langues_plus/, traductions écrites par Claude, non relues). Menu (6 rubriques), pied, carte
  sur l'accueil, ligne dans « Comment fonctionne le site ? » + FONCTIONS, test « PE.CITERNE » de test_site.mjs, 2 sabotages, 2 scénarios.
- Menu : sur ordinateur (≥ 760 px) les rubriques passent à la ligne ; au téléphone, menu défilé jusqu'au bout = estompé au début
  (`deborde-debut`, page.js). Version 20261205c. Les prix changent : les revérifier avant toute retouche de la page.
- Vu en passant (non corrigé, autre page) : l'audit de design signale sur majels-et-puits/ des liens de 17 px de haut (D6).


## 05/12/2026 — calculateur « Que faut-il acheter ? » en haut de citerne/ (demande d'Ahmed : « les gens disent juste combien de salles de bain… et le calcul se fait »)
- Après le principe, avant le schéma (`section#calcul`, 21 langues) : « 1. À remplir » (cadre pointillé, `form#ci-form`, gros boutons ≥ 44 px) : salles de bain
  (1 / 2 / 3 ou plus / je ne sais pas -> question « Surface » montrée : < 80 = 1, 80-150 = 2, > 150 = 3), étages alimentés, personnes (1-10), citerne déjà là
  (non / 300 / 500 / 1 000 / 2 000 L), coupures (quelques heures = 0,5 j / 1 j / 2-3 j = 3 j) -> « 2. Votre liste d'achat » (cadre vert), mise à jour à chaque choix.
- UNE source de vérité : `window.CITERNE_REGLES` d'`assets/citerne.js` (100 L/personne/jour ; plus petite de 300/500/1 000 L, sinon n × 1 000 L ; citerne déjà là :
  durée en jours, 2e citerne seulement si elle couvre < 75 % du besoin ; 1 SdB et ≤ 1 étage = 0,5 CV, 2 SdB = 0,75 CV, ≥ 3 SdB ou ≥ 2 étages = 1 CV + réducteur 3 bar).
  Liste = numéros du schéma (1, 2, 3, 4 si achat, 7, 8, 9, 10, 11 si 1 CV, 12, 13), mis en valeur sur le schéma (`g.num.dans-liste`) ; prix SEULEMENT ceux de l'étude
  (0,75 CV et 300 L : aucun prix) ; total en fourchette + « Non compté… » + « faites vérifier par un plombier ». Lignes du tableau « Quel surpresseur ? » réécrites
  sur la même règle. Test « citerne, calculateur » de test_site.mjs (cas d'Ahmed + tableaux = règles + ar/de), sabotage « litresParJour 150 », 2 scénarios du
  visiteur simulé, FONCTIONS + ligne dans « Comment fonctionne le site ? ». 57 textes ajoutés (Claude, non relus). Pas de bouton « Partager mon résultat ».
- § 77 : liens des listes `.sources` à 24 px de haut (majels-et-puits/ : 19 liens de 17 px) ; audit design 0 défaut. VERSION 20261205d.

## 05/12/2026 — image simple « Comment ça marche ? » sur citerne/ (Ahmed : « le schéma est pour les techniciens ; une image que TOUT LE MONDE comprend » + « n'oublie pas le flotteur »)
- `section#en-image` entre le principe et le calculateur : 2 vignettes SVG en aplats (« Quand l'eau de la ville coule » / « Pendant la coupure », conduite
  barrée d'une croix, niveau plus bas) : immeubles de la ville, conduite bleue, GRANDE citerne avec son niveau et son FLOTTEUR (boule dorée sur un bras, à
  l'arrivée en haut), surpresseur (éclair Tabler, MIT), maison avec douche qui coule et baignoire (Tabler, MIT), flèches bleues, gros numéros 1-4. AUCUN texte
  dans les dessins (`aria-hidden`, classe `ci-simple-svg`, jamais `ci-svg` : le calculateur entoure les `.ci-svg g.num`) ; phrases en HTML (`ol.ci-simple-etapes`,
  4 étapes + ligne du flotteur avec son icône). Couleurs : variables du site + `--ci-eau`, `--ci-eau-clair`, `--ci-ville`, `--ci-alerte` (mode sombre redéfini).
  Vignettes générées une fois par un script (dans le gabarit tools/gabarits/citerne.html : modifier le gabarit). Schéma technique renommé « Le circuit détaillé
  (pour le plombier) », REPLIÉ (§ 66, pastille 13), toujours entouré par le calculateur. 10 textes ajoutés (Claude, non relus), ligne « Image simple » dans
  « Comment fonctionne le site ? » + FONCTIONS. Test « citerne, image simple » (21 langues : avant le schéma, flotteur dessiné, aucun texte figé, 4 étapes +
  flotteur traduits), 2 sabotages, scénario du visiteur simulé ; le scénario du schéma arabe l'ouvre d'abord. VERSION 20261205e.

## 05/12/2026 — où acheter CHAQUE pièce, nom français + arabe (Ahmed : « pour chaque pièce, dis où l'acheter en Tunisie, et son nom en arabe et en français »)
- UNE source : `REGLES.pieces` / `REGLES.numeros` d'assets/citerne.js (fiches produits lues le 05/12/2026, section « Où acheter CHAQUE pièce » de
  l'étude `points d'eau Tunisie/etude citerne surpresseur 2026-12-05.md` de projets-ahmed) : fr / ar (+ mot du dialecte) = nom à dire au quincaillier,
  offres {b, u, p (ou {taille: prix}), q, r hors stock, c sur commande}, `somme` (disjoncteur + prise), `horsTotal` (tuyaux). Les prix des fiches
  remplacent la FAQ Sanitech (1 000 L : 640-659 DT au lieu de 1 290). Liste des pièces : 14 (14 = tuyaux PPR 25/32 + raccords, pas sur le schéma ;
  5 trop-plein = « montage : passe-paroi + tube PPR » ; 9 avec ballon 24 L), bloc `.ci-mag[data-piece]` (« Au magasin : » + `<bdi lang=fr>` + `<bdi
  lang=ar>`, les DEUX noms sur toutes les langues) ; calculateur : même bloc (`magasin()`), citerne 300 L = 346,501 DT + offres 350 L ; total =
  hors stock exclu s'il y a un autre prix (défaut : 1 031,528 à 1 098 DT). « Où acheter ? » : 8 boutiques (+ Bricola, Brico Direct ; Arkan, Primini,
  Brico Direct sans prix). La liste et « Où acheter ? » du gabarit ont été écrites par un script à partir des mêmes données : changer un prix =
  assets/citerne.js ET le gabarit (test « où acheter CHAQUE pièce » : 21 langues, liens, prix, noms ; 2 sabotages). 20 textes ajoutés (Claude, non
  relus), ligne dans « Comment fonctionne le site ? » + FONCTIONS. Noms du dialecte : usage oral, non vérifiés par écrit. VERSION 20261205f.

## 10/12/2026 — LANGUES.LIENS (liens de langue lisibles sans script, cause vue sur Documents : Bing montrait la page d'une autre langue)
- Cause : le seul menu de langue était fabriqué par `assets/page.js` ; sans script, aucune page n'avait de lien `<a>` vers ses 20 autres
  versions (Bing ne prend hreflang du `<head>` que comme indice faible) ; pas de `content-language` ; plan du site sans `xhtml:link` ;
  titres coupés par « … » ou > 60 caractères (suffixe « | nom du site »), quelques descriptions > 155.
- Réparation (générateur) : `tools/pages_langues.py` — `menu_langues()` (menu replié `nav.langues-pied` avant le pied de page, un lien
  `<a href hreflang rel="alternate" lang>` par autre version du `<head>`, noms des langues dans leur langue comme le menu de page.js,
  mot « Langue » dans la langue de la page, 44 px), `<meta http-equiv="content-language">` mis à la langue de chaque version,
  `titre_seo()` (≤ 60, ≤ 70 ar/ur, nom du site retiré d'abord, jamais « … ») et `desc_seo()` (≤ 155, complétée par le titre si < 40),
  `plan_alternes()` ; `tools/construire.py` (page française + accueil + plan du site avec `xmlns:xhtml`), `tools/page_video.mjs` (retire
  le menu de la page modèle), titre et description de l'accueil raccourcis dans `index.html`, CSS `.langues-pied`. Version 20261210a.
- Test qui bloque : bloc « LANGUES.LIENS » de `tools/test_site.mjs` (toutes les pages proposées à Google + le plan), vérifié par sabotage.
  Contrôle en ligne : `python "outils visibilite/liens_langues.py" eau --pages 4` (dépôt projets-ahmed) -> « LIENS LANGUES : OK ».

## 17/12/2026 — design system commun clicvia-ds (règle § 91, lot 4, accord d'Ahmed « continue avec les lots 2 à 5 »)
- Module copié dans `assets/clicvia-ds/` par `python "outils communs/design-system/synchroniser.py" --site points-eau` (projets-ahmed ; jamais modifié
  ici). `<html class="ds">`, `<link>` du module AVANT style.css (même ?v=), Google Fonts retiré (pages, CSP `font-src 'self'`, gabarit coran-et-eau) :
  `tools/construire.py` (tête des pages, accueil) et `tools/pages_langues.py` (préchargement de la police de l'écriture : Figtree ; ar/ur Noto Kufi
  Arabic ; zh, ja, ko, hi, th, ru : police du téléphone, le module n'a pas leurs écritures). `tools/page_video.mjs` relancé pour video/.
- style.css : polices = `var(--ds-police)` / `var(--ds-police-ar)` (`--police-page` pour les bulles de la carte), arrondis et ombre = jetons,
  `--p` = `--vert` (couleur du site inchangée), pied signé Clicvia (`.ds-signature`, assets/page.js). Coran et hadiths : Amiri Quran HÉBERGÉE
  (`assets/fonts/amiri-quran-arabic.woff2`, OFL, 45 Ko, chargée seulement sur coran-et-eau/). Photos de l'accueil 600 -> 400 px (288 -> 114 Ko).
- Test « clicvia-ds (§ 91) » de tools/test_site.mjs (toutes les pages). VERSION 20261217a.
