// Tests de Points d'eau Tunisie (faux navigateur jsdom) — node tools/test_site.mjs [dossier]
// (accepte un dossier pour tester une copie sabotée ; jsdom : npm install --no-save --no-package-lock jsdom)
import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";

const require = createRequire(import.meta.url);
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require("jsdom")); }
catch (e) { ({ JSDOM, VirtualConsole } = createRequire(resolve(dirname(fileURLToPath(import.meta.url)), "../../../documents Tunisie/site/package.json"))("jsdom")); }

const root = process.argv[2] ? resolve(process.argv[2]) : join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => readFileSync(join(root, f), "utf8");
let erreurs = 0, total = 0;
const check = (d, ok) => { total++; if (ok) console.log("OK   " + d); else { erreurs++; console.log("FAIL " + d); } };
const BASE = "https://eau.clicvia.com/";

const PAGES = [];
(function parcourir(d) {
  for (const n of readdirSync(join(root, d))) {
    const p = d ? d + "/" + n : n;
    if (["node_modules", ".git", "tools"].includes(n)) continue;
    if (statSync(join(root, p)).isDirectory()) parcourir(p); else if (n === "index.html") PAGES.push(p);
  }
})("");

// Une adresse par langue (12/10/2026) : ar/…, en/…, tr/…, id/…, ur/…, de/…, es/… ; le français garde les adresses d'origine.
const AUTRES = ["ar", "en", "tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];
const langueDe = p => AUTRES.find(l => p.startsWith(l + "/")) || "fr";
const PAGES_FR = PAGES.filter(p => langueDe(p) === "fr");
const PAGES_LANGUE = PAGES.filter(p => langueDe(p) !== "fr");

// page(…, { lang }) ouvre l'ADRESSE de la langue (sauf video/, restée à une seule adresse ; adresseFr : ancien lien « ?lang= ») ;
// w.__allers note les changements d'adresse demandés par assets/page.js
async function page(chemin = "index.html", { stockage = { langue: "fr" }, lang, adresseFr = false } = {}) {
  if (lang && AUTRES.includes(lang) && !chemin.startsWith("video/") && !adresseFr) { chemin = lang + "/" + chemin; lang = ""; }
  const dossier = dirname(chemin);
  const html = lire(chemin).replace(/<script[^>]*gc\.zgo\.at[^>]*><\/script>/, "")
    .replace(/<script( defer)? src="((?:\.\.\/)*(?:assets|donnees)\/[^"?]+)(\?[^"]*)?"><\/script>/g, (_, d, f) => `<script>${lire(join(dossier, f).replace(/\\/g, "/"))}</script>`);
  const vc = new VirtualConsole(), js = [];
  vc.on("jsdomError", e => { if (!/Not implemented/.test(e.message)) js.push(e.message); });
  const url = BASE + (chemin === "index.html" ? "" : chemin.replace(/index\.html$/, "")) + (lang ? "?lang=" + lang : "");
  const dom = new JSDOM(html, { url, runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { for (const [k, v] of Object.entries(stockage)) w.localStorage.setItem(k, v);
      w.__allers = []; w.allerVers = u => w.__allers.push(u);
      w.__envois = []; w.IntersectionObserver = class { observe() {} disconnect() {} }; w.open = () => null; } });
  await new Promise(r => setTimeout(r, 60));
  return { w: dom.window, d: dom.window.document, js };
}

// ---- 1. toutes les pages : sécurité, installation
check(`pages : accueil, Majels & puits, Coran et l'eau, À propos (${PAGES.length})`, ["index.html", "majels-et-puits/index.html", "coran-et-eau/index.html", "a-propos/index.html"].every(p => PAGES.includes(p)));
const pb = [], versions = new Set();
for (const p of PAGES) {
  const h = lire(p);
  if (!/http-equiv="Content-Security-Policy"/.test(h) || !/noai, noimageai/.test(h) || !/translate="no"/.test(h) || !/strict-origin-when-cross-origin/.test(h)) pb.push(p + " sécurité");
  if (/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/.test(h) || /\son[a-z]+=/i.test(h)) pb.push(p + " script en ligne");
  if (!/apple-mobile-web-app-capable/.test(h)) pb.push(p + " iPhone");
  [...h.matchAll(/\?v=(\w+)/g)].forEach(m => versions.add(m[1]));
}
check(`toutes les pages : CSP, noai, pas de traduction auto, aucun script en ligne ${pb.join(" | ")}`, !pb.length);
check(`une seule version ?v= (${[...versions].join(", ")})`, versions.size === 1);
// carte Leaflet isolée (règle commune, 18/10/2026 : sur l'immobilier, une liste passait DERRIÈRE la carte) : couches Leaflet (400+)
// enfermées dans la carte ; listes et fenêtres qui s'ouvrent par-dessus (langues, fenêtres d'aide) au z-index ≥ 1000
{ const css = lire("assets/style.css"), z = sel => +((new RegExp("\\" + sel + "\\{[^}]*z-index:(\\d+)").exec(css) || [])[1] || 0);
  check("carte Leaflet isolée (.leaflet-container{isolation:isolate;z-index:0}) ; liste des langues et fenêtres au z-index ≥ 1000",
    /\.leaflet-container\{isolation:isolate;z-index:0\}/.test(css) && z(".langues-liste") >= 1000 && z(".help-pop") >= 1000); }
check("CSP de l'accueil : carte (cdnjs, tuiles OpenStreetMap) et envoi au formulaire Google autorisés", (() => { const h = lire("index.html");
  return /script-src[^;]*cdnjs\.cloudflare\.com/.test(h) && /img-src[^;]*tile\.openstreetmap\.org/.test(h) && /connect-src[^;]*docs\.google\.com/.test(h); })());
// ---- 18/10/2026 (règle VS.9, tous les sites qui affichent des images d'autres sites) : chaque image d'un autre site est autorisée
//      par la CSP (img-src) de SA page : balises <img>/<source>, fonds de carte et images citées par les scripts chargés (données
//      comprises). Sinon l'image est cassée chez tous les visiteurs (vu sur Mosquées : 144 photos de thumb.wikimedia.org bloquées).
{
  const pagesHtml = [];
  (function parcourir(d) {
    for (const n of readdirSync(join(root, d))) {
      const p = d ? d + "/" + n : n;
      if (n.startsWith(".") || ["node_modules", "tools"].includes(n) || /preuves/i.test(n)) continue;
      if (statSync(join(root, p)).isDirectory()) parcourir(p); else if (n.endsWith(".html")) pagesHtml.push(p);
    }
  })("");
  const imgSrc = h => ((/http-equiv="Content-Security-Policy" content="[^"]*?img-src([^;"]*)/.exec(h) || [])[1] || "").trim().split(/\s+/).filter(Boolean);
  const permis = (srcs, url) => {
    let u; try { u = new URL(url.replace(/\{s\}/g, "a").replace(/\{[a-z]+\}/g, "0")); } catch (e) { return false; }
    return srcs.some(s => s === "*" || s === "https:" || s === u.origin || (s.startsWith("https://*.") && u.protocol === "https:" && u.host.endsWith(s.slice(9))));
  };
  const IMG = /https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'`<>()\\]*?\.(?:png|jpe?g|webp|gif|svg|avif)\b/gi;
  const cache = new Map(), lireJs = f => { if (!cache.has(f)) cache.set(f, existsSync(join(root, f)) ? (lire(f).match(IMG) || []).filter(u => !/\/wiki\//.test(u)) : []); return cache.get(f); };
  const bloquees = new Set(); let vues = 0;
  for (const p of pagesHtml) {
    const h = lire(p), csp = imgSrc(h), dossier = dirname(p);
    const urls = [...h.matchAll(/<(?:img|source)\b[^>]*?\s(?:src|srcset)="([^"]+)"/g)]
      .flatMap(m => m[1].split(",").map(x => x.trim().split(/\s+/)[0])).filter(u => /^https:\/\//.test(u));
    for (const m of h.matchAll(/<script\b[^>]*\ssrc="(?!https?:|\/\/)([^"?#]+)/g))
      urls.push(...lireJs(m[1].startsWith("/") ? m[1].slice(1) : join(dossier, m[1]).replace(/\\/g, "/")));
    for (const u of urls) { vues++; if (!permis(csp, u)) bloquees.add(p + " -> " + u.slice(0, 90)); }
  }
  check(`chaque image d'un autre site (balise, carte, script, données) est autorisée par la CSP img-src de sa page (${vues} vues, ${pagesHtml.length} pages) ${[...bloquees].slice(0, 3).join(" | ")}`,
    pagesHtml.length > 0 && !bloquees.size);
}
check("installation : manifeste (id unique), icônes, service worker, aperçu < 250 Ko", (() => { const m = JSON.parse(lire("manifest.webmanifest"));
  return m.id === "/" && ["assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png", "assets/apple-touch-icon.png", "sw.js", "favicon.ico", "assets/og-image-v2.jpg"]
    .every(f => existsSync(join(root, f))) && statSync(join(root, "assets/og-image-v2.jpg")).size < 250 * 1024; })());
check("robots.txt (IA refusées, sitemap), sitemap avec les pages, LICENSE", /GPTBot/.test(lire("robots.txt")) && /eau\.clicvia\.com\/sitemap\.xml/.test(lire("robots.txt"))
  && ["", "majels-et-puits/", "coran-et-eau/", "a-propos/"].every(p => lire("sitemap.xml").includes(`<loc>${BASE}${p}</loc>`)) && /Tous droits réservés/.test(lire("LICENSE")));

// ---- 2. accueil : carte, filtres, signalement
{
  const { w, d, js } = await page();
  const P = w.EAUX_POINTS;
  check(`données : au moins 100 points (${P.points.length}), types connus, positions en Tunisie`, P.points.length >= 100
    && P.points.every(p => ["source", "fontaine", "robinet", "majel", "puits"].includes(p.type) && p.lat > 30 && p.lat < 38 && p.lon > 7 && p.lon < 12));
  check("accueil sans erreur ; avertissement « Eau non contrôlée » ; compteur = nombre de points ; un filtre par type présent, jamais à 0", js.length === 0 && /Eau non contrôlée\./.test((d.querySelector(".pe-avert") || {}).textContent || "")
    && d.getElementById("pe-total").textContent === String(P.points.length) && d.querySelectorAll("#pe-filtres [data-type]").length === new Set(P.points.map(p => p.type)).size && ![...d.querySelectorAll("#pe-filtres b")].some(b => b.textContent === "0"));
  d.querySelector('#pe-filtres [data-type="puits"]').click();
  check("filtre : un clic désactive le type", d.querySelector('#pe-filtres [data-type="puits"]').getAttribute("aria-pressed") === "false");
  // fenêtre « Signaler un point d'eau » (comme « Signaler un prix » du site Prix des Eaux)
  const pop = d.getElementById("pe-sig-pop");
  check("signaler : une barre « Signaler un point d'eau » (pas de grand formulaire dans la page), fenêtre fermée au départ, formulaire DANS la fenêtre",
    !!d.querySelector("#signaler .sig-bar#pe-sig-ouvrir") && pop.hidden && !!pop.querySelector("#pe-form") && !d.querySelector("main #pe-form"));
  d.getElementById("pe-sig-ouvrir").click();
  check("barre → fenêtre ouverte, avec carte pour le repère, « Me localiser (GPS) », « Confirmer cette position », liste des derniers signalés",
    !pop.hidden && !!pop.querySelector("#pe-sig-carte") && /Me localiser/.test(d.getElementById("pe-ma-pos").textContent)
    && /Confirmer cette position/.test(d.getElementById("pe-pos-ok").textContent) && /soyez le premier/.test(d.getElementById("pe-derniers").textContent));
  d.getElementById("pe-pos-ok").click();
  check("« Confirmer » sans repère : message « Placez d'abord le repère », aucune position prise",
    /Placez d'abord le repère/.test(d.getElementById("pe-pos-txt").textContent) && d.getElementById("pe-pos").value === "");
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  check("Échap ferme la fenêtre ; le lien « Signaler un point d'eau » du menu la rouvre", pop.hidden && (() => {
    const m = [...d.querySelectorAll(".menu a")].find(x => /#signaler$/.test(x.getAttribute("href"))); m && m.click(); return !!m && !pop.hidden; })());
  w.EAUX_POINTS.points.push({ id: "sig-test1", type: "source", lat: 36.8, lon: 10.1, nom: "Ain Test", src: "visiteur", date: w.EAUX_POINTS.maj.slice(0, 10), ok: 2, ko: 0, statut: "confirme" },
    { id: "sig-vieux", type: "source", lat: 36.8, lon: 10.1, nom: "Trop vieux", src: "visiteur", date: "2020-01-01", ok: 1, ko: 0, statut: "signale" });
  d.getElementById("pe-sig-fermer").click(); w.EAUX_SIGNALER();
  check("derniers signalés : le point récent (nom, « confirmé par 2 visiteurs », « voir sur la carte »), pas celui de plus de 30 jours",
    /Ain Test/.test(d.getElementById("pe-derniers").textContent) && /confirmé par 2 visiteurs/.test(d.getElementById("pe-derniers").textContent)
    && !!d.querySelector('#pe-derniers [data-voir="sig-test1"]') && !/Trop vieux/.test(d.getElementById("pe-derniers").textContent));
  w.EAUX_POINTS.points.splice(-2);
  d.getElementById("pe-type").value = "source"; d.getElementById("pe-pos").value = "";
  d.getElementById("pe-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 20));
  check("sans position confirmée : rien n'est envoyé, message « Placez le repère … Confirmer cette position »",
    w.__envois.length === 0 && /Placez le repère/.test(d.getElementById("pe-statut").textContent));
  d.getElementById("pe-type").value = "majel"; d.getElementById("pe-nom").value = "Majel | près de la mosquée"; d.getElementById("pe-pos").value = "33.80760,10.84510";
  d.getElementById("pe-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 20));
  const e = w.__envois[0] || {};
  check("signaler : format POINT, « type|nom » (le « | » du nom remplacé), « position|jeton anonyme », remerciement", e["entry.1939823394"] === "POINT"
    && /^majel\|Majel\s+près de la mosquée$/.test(e["entry.897098257"] || "") && /^33\.80760,10\.84510\|pt:[a-z0-9]+$/.test(e["entry.506707149"] || "") && /Merci/.test(d.getElementById("pe-statut").textContent));
  d.getElementById("pe-type").value = ""; d.getElementById("pe-pos").value = "36.80000,10.18000";
  d.getElementById("pe-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 20));
  check("sans type (position donnée) : rien n'est envoyé, message « Choisissez le type »", w.__envois.length === 1 && /type/.test(d.getElementById("pe-statut").textContent));
  const b = d.createElement("div"); b.innerHTML = `<div class="pe-voix"><button type="button" data-ok="osm-n1">✓</button></div>`; d.body.appendChild(b);
  b.querySelector("button").click(); await new Promise(r => setTimeout(r, 20));
  check("« c'est vrai » : format POINT-OK, id du point, jeton", w.__envois[1] && w.__envois[1]["entry.1939823394"] === "POINT-OK" && w.__envois[1]["entry.897098257"] === "osm-n1");
  const aj = P.points.find(p => p.src === "ajem" && p.etat === "mauvais");
  check(`majels AJEM : au moins 150 sur la carte (${P.points.filter(p => p.src === "ajem").length}), crédit « AJEM … Fesguietna » sous la carte`,
    P.points.filter(p => p.src === "ajem").length >= 150 && !!d.querySelector('.pe-credit-ajem a[href="https://www.ajem.tn/fesguietna"]'));
  check("bulle d'un majel AJEM : « Recensé par l'association AJEM », état, lien vers sa fiche AJEM", !!aj && (() => {
    const h = w.EAUX_BULLE(aj); return /Recensé par l'association AJEM/.test(h) && /Mauvais état/.test(h) && h.includes(`href="${aj.lien}"`); })());
  check("bulle : un lien qui n'est pas une fiche AJEM n'est jamais affiché", !/evil/.test(w.EAUX_BULLE({ ...(aj || {}), lien: "https://evil.example/x" })));
  check("accueil : carte « Majels, puits et techniques de l'eau » vers la nouvelle page", !!d.querySelector('main a.outil[href="majels-et-puits/"]'));
  check("menu : Carte, Signaler, Majels & puits, Citerne à la maison, Le Coran et l'eau, À propos ; lien vers Prix des Eaux (carte de l'accueil + pied de page)", d.querySelectorAll(".menu a").length === 6
    && !!d.querySelector('.menu a[href="majels-et-puits/"]') && !!d.querySelector('.menu a[href="citerne/"]')
    && !!d.querySelector('footer a[href="https://prix-eau.clicvia.com/"]') && !!d.querySelector('main a.outil[href="https://prix-eau.clicvia.com/"]'));
}
{
  const { d, js } = await page("index.html", { lang: "ar", stockage: { langue: "en" } });
  check("accueil en arabe : droite-gauche, nom « نقاط الماء في تونس », filtres en arabe, aucune erreur", d.documentElement.dir === "rtl" && /نقاط الماء في تونس/.test(d.querySelector(".logo-nom").textContent)
    && /عين ماء/.test(d.getElementById("pe-filtres").textContent) && js.length === 0);
}
// ---- 3. Coran et Sunna sur l'eau (repris du site Prix des Eaux)
{
  const { d, js } = await page("coran-et-eau/index.html");
  check("page Coran : 9 textes (versets puis hadiths), dont « سقي الماء » et sourate Al-Anbiya 30", js.length === 0 && d.querySelectorAll("figure.hadith").length >= 9
    && d.querySelectorAll("figure.hadith.ayat").length >= 5 && /سَقْيُ الماءِ/.test(d.body.textContent) && /سورة الأنبياء/.test(d.body.textContent));
}
// ---- 4. toutes les pages : bouton Partager, « Votre avis », menu
{
  const manque = [];
  for (const p of PAGES) {
    const { d } = await page(p);
    if (d.querySelectorAll("header .partager").length !== 1) manque.push(p + " partager");
    if (!d.querySelector('footer a[href$="#avis"]')) manque.push(p + " avis");
    if (d.querySelectorAll(".menu a").length !== 6) manque.push(p + " menu");
  }
  check(`toutes les pages : Partager dans l'en-tête, « Votre avis », menu ${manque.join(" | ")}`, !manque.length);
}
// ---- 5. Majels & puits (demande d'Ahmed du 09/10/2026) et anglais (3e langue, « pour le monde entier »)
{
  const { d, js } = await page("majels-et-puits/index.html");
  const liens = [...d.querySelectorAll(".mp-liens li a")];
  check(`page Majels & puits : explication du majel, au moins 15 liens (${liens.length}) dont AJEM, WOCAT citerne, Bir Barouta ; tous dans un nouvel onglet`,
    js.length === 0 && d.querySelectorAll(".mp-bref li").length >= 4 && liens.length >= 15
    && ["https://www.ajem.tn/fesguietna", "https://wocat.net/en/database/technologies/1413/"].every(h => liens.some(a => a.href === h))
    && liens.some(a => /Barouta/.test(a.textContent)) && liens.every(a => a.target === "_blank" && /noopener/.test(a.rel)));
  check("page Majels & puits : sections puits (#puits) et majels (#majels), lien « Ajoutez-le sur la carte »",
    !!d.getElementById("puits") && !!d.getElementById("majels") && !!d.querySelector('a[href="../#signaler"]'));
}
{
  const manque = [];
  for (const p of PAGES_FR) {
    const h = lire(p), n = l => (h.match(new RegExp(`data-l="${l}"`, "g")) || []).length;
    if (n("fr") !== n("ar") || n("fr") !== n("en")) manque.push(`${p} (fr ${n("fr")}, ar ${n("ar")}, en ${n("en")})`);
  }
  for (const [a, b] of [["data-fr=", "data-en="], ["data-ph-fr=", "data-ph-en="], ["data-alt-ar=", "data-alt-en="], ["data-vfr=", "data-ven="]])
    for (const p of PAGES_FR) { const h = lire(p); if (h.split(a).length !== h.split(b).length) manque.push(p + " " + b); }
  check(`anglais : chaque texte français a sa traduction arabe ET anglaise, sur toutes les pages ${manque.join(" | ")}`, !manque.length);
}
{
  const { w, d, js } = await page("index.html", { lang: "en", stockage: {} });
  check("accueil en/ : anglais, de gauche à droite, nom « Water points of Tunisia and the world », menu « Majels and wells in Tunisia », aucune erreur",
    d.documentElement.lang === "en" && d.documentElement.dir === "ltr" && /Water points of Tunisia and the world/.test(d.querySelector(".logo-nom").textContent)
    && [...d.querySelectorAll(".menu a")].some(a => a.textContent === "Majels and wells in Tunisia") && js.length === 0);
  check("anglais : filtres, bulle AJEM et fenêtre de signalement en anglais",
    /Natural spring/.test(d.getElementById("pe-filtres").textContent) && /Surveyed by the AJEM association/.test(w.EAUX_BULLE(w.EAUX_POINTS.points.find(p => p.src === "ajem")))
    && (w.EAUX_SIGNALER(), /no water point reported|be the first/i.test(d.getElementById("pe-derniers").textContent)) && d.querySelector('#pe-type option[value="well"], #pe-type option[value="puits"]').textContent === "Well");
  d.querySelector('.langues [data-lang="fr"]').click();
  check("page anglaise (en/), choisir le français : ouvre l'adresse française, choix gardé sous « langue-points-eau » ; « langue » partagée = fr",
    w.__allers.join() === "/" && w.localStorage.getItem("langue-points-eau") === "fr" && w.localStorage.getItem("langue") === "fr" && d.documentElement.lang === "en");
  d.querySelector('.langues [data-lang="en"]').click();
  check("choisir l'anglais n'écrit PAS « en » dans la mémoire partagée par les autres sites (reste fr) ; déjà sur la bonne adresse : rien ne bouge",
    w.__allers.length === 1 && w.localStorage.getItem("langue-points-eau") === "en" && w.localStorage.getItem("langue") === "fr");
}
{
  const { d } = await page("index.html", { stockage: {} });
  const prop = d.querySelector(".autre-langue a");
  check("sans choix enregistré, téléphone en anglais : la page reste en français (Google lit la bonne langue) et PROPOSE « English → » (adresse en/)",
    d.documentElement.lang === "fr" && !!prop && prop.getAttribute("href") === "/en/" && /English/.test(prop.textContent));
  const { w: w2, d: d2 } = await page("index.html", { stockage: { langue: "ar" } });
  check("choix « arabe » fait sur un autre de nos sites (autre adresse, autre mémoire) : la page française reste française", d2.documentElement.lang === "fr" && w2.__allers.length === 0);
}
{
  // monde entier : lecture en direct d'OpenStreetMap hors de Tunisie (faux serveurs : le 1er répond « vide + erreur cachée »)
  const { w, d } = await page();
  const appels = [];
  w.fetch = async (url) => { appels.push(url); return appels.length === 1
    ? { ok: true, json: async () => ({ elements: [], remark: "runtime error: Query timed out" }) }
    : { ok: true, json: async () => ({ elements: [
        { type: "node", id: 1, lat: 48.853, lon: 2.3499, tags: { amenity: "drinking_water", name: "Fontaine Wallace" } },
        { type: "node", id: 2, lat: 48.854, lon: 2.35, tags: { man_made: "water_well", access: "private" } },
        { type: "way", id: 3, center: { lat: 48.855, lon: 2.351 }, tags: { natural: "spring" } },
        { type: "node", id: 4, lat: 48.856, lon: 2.352, tags: { amenity: "drinking_water", drinking_water: "no" } }] }) }; };
  const total = d.getElementById("pe-total").textContent, avant = w.EAUX_POINTS.points.length;
  const els = await w.EAUX_MONDE.lireZone(48.8, 2.3, 48.9, 2.4);
  const n = w.EAUX_MONDE.ajouterZone(els), n2 = w.EAUX_MONDE.ajouterZone(els);
  check("monde : serveur avec erreur cachée → serveur suivant ; fontaine et source de Paris ajoutées, puits privé et eau non potable écartés, pas de doublon",
    appels.length === 2 && n === 2 && n2 === 0 && w.EAUX_POINTS.points.length === avant + 2
    && w.EAUX_POINTS.points.some(p => p.id === "osm-n1" && p.type === "fontaine" && p.nom === "Fontaine Wallace" && p.monde)
    && w.EAUX_POINTS.points.some(p => p.id === "osm-w3" && p.type === "source"));
  w.dispatchEvent(new w.Event("resize")); d.dispatchEvent(new w.Event("langue"));
  check("monde : le compteur du haut reste celui de la Tunisie ; CSP autorise les 5 serveurs OpenStreetMap",
    d.getElementById("pe-total").textContent === total && ["overpass-api.de", "maps.mail.ru", "overpass.kumi.systems", "overpass.private.coffee", "overpass.openstreetmap.fr"]
      .every(h => new RegExp("connect-src[^;]*" + h.replace(/\./g, "\\.")).test(lire("index.html"))));
}
{
  const publics = PAGES.map(lire).join("\n") + lire("assets/page.js");
  check("aucune donnée Google copiée (seulement des liens de recherche / d'itinéraire)", !/maps\.googleapis\.com|AIza/.test(publics + lire("assets/points-eau.js")));
}
// ---- 6. huit langues (09/10/2026) : turc, indonésien, ourdou, allemand, espagnol traduits dans assets/langues.js (clé = texte français)
{
  const NOUVELLES = ["tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];
  // on lit les SOURCES des traductions : assets/langues.js (5 langues) et tools/langues_plus/ (7 langues ajoutées le 13/10/2026)
  const TR = (() => { const w = {}; new Function("window", lire("assets/langues.js"))(w);
    const frP = JSON.parse(lire("tools/langues_plus/_francais.json")).ui;
    for (const l of ["it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"]) (w.TRADUCTIONS[l] = {}, lire(`tools/langues_plus/${l}.txt`)).split(String.fromCharCode(10)).filter(x => x.trim()).forEach(x => {
      const i = x.indexOf(String.fromCharCode(9)); w.TRADUCTIONS[l][frP[+x.slice(0, i)].replace(/\s+/g, " ").trim()] = x.slice(i + 1); });
    return w.TRADUCTIONS || {}; })();
  const cle = s => String(s).replace(/\s+/g, " ").trim();
  const textes = new Map(), structure = [];
  const ajouter = (fr, ou) => { fr = cle(fr || ""); if (fr && !textes.has(fr)) textes.set(fr, ou); };
  for (const p of PAGES_FR) {
    const d = new JSDOM(lire(p)).window.document;
    d.querySelectorAll('[data-l="fr"]').forEach(f => f.tagName === "UL" ? [...f.children].forEach(li => ajouter(li.innerHTML, p)) : ajouter(f.innerHTML, p));
    d.querySelectorAll('[data-l="en"]').forEach(e => { const f = e.previousElementSibling && e.previousElementSibling.previousElementSibling;
      if (!f || f.dataset.l !== "fr" || e.previousElementSibling.dataset.l !== "ar") structure.push(p + " : " + cle(e.textContent).slice(0, 30)); });
    d.querySelectorAll("[data-fr]").forEach(o => ajouter(o.dataset.fr, p));
    d.querySelectorAll("[data-ph-fr]").forEach(o => ajouter(o.dataset.phFr, p));
    d.querySelectorAll("img[data-alt-ar]").forEach(o => ajouter(o.dataset.altFr || o.alt, p));
    d.querySelectorAll("[data-vfr]").forEach(o => ajouter(o.dataset.vfr, p));
  }
  // JS : 1er argument de T() / L2() / dire() et tableaux [fr, ar, en] (texte suivi d'un texte arabe), et { fr: …, en: … }
  const lit = s => JSON.parse('"' + s + '"');
  for (const f of readdirSync(join(root, "assets")).filter(f => f.endsWith(".js") && f !== "langues.js")) {
    const js = lire("assets/" + f);
    for (const m of js.matchAll(/"((?:[^"\\]|\\.)*)"\s*,\s*"(?:[^"\\]|\\.)*[؀-ۿ](?:[^"\\]|\\.)*"/g)) {
      const fr = lit(m[1]); if (fr.length > 2 && /[A-Za-zÀ-ÿ]/.test(fr) && !/[؀-ۿ]/.test(fr)) ajouter(fr, f);
    }
    for (const m of js.matchAll(/\bfr:\s*"((?:[^"\\]|\\.)*)"[^}]*?\ben:\s*"/g)) ajouter(lit(m[1]), f);
  }
  const manque = [];
  for (const [fr, ou] of textes) for (const l of NOUVELLES) if (!String((TR[l] || {})[fr] || "").trim()) manque.push(`${l} « ${fr.slice(0, 50)} » (${ou})`);
  check(`(a) 8 langues : les ${textes.size} textes français (pages + T()/L2() des scripts) ont une traduction non vide en ${NOUVELLES.join(", ")}`
    + (manque.length ? ` — MANQUE ${manque.length} : ${manque.slice(0, 8).join(" | ")}` : ""), textes.size >= 150 && !manque.length);
  check("(a) chaque texte « en » suit ses textes « fr » et « ar » (page.js y trouve le français) " + structure.join(" | "), !structure.length);
  const balises = []; for (const l of NOUVELLES) for (const [fr, t] of Object.entries(TR[l] || {})) if ((fr.match(/</g) || []).length !== (t.match(/</g) || []).length || (/\{n\}/.test(fr) && !/\{n\}/.test(t))) balises.push(l + " « " + fr.slice(0, 30) + " »");
  check("(a) traductions : mêmes balises HTML (gras, liens) et même « {n} » que le français " + balises.join(" | "), !balises.length);
  const css = lire("assets/style.css");
  check("CSS : les éléments « en » sont montrés pour tr, id, ur, de, es (ils reçoivent la traduction)", NOUVELLES.every(l => css.includes(`html[lang="${l}"] [data-l="en"]`)));
  // ---- une adresse par langue : chaque page de langue est écrite dans sa langue, avec sa propre adresse officielle
  const pbL = [], droite = ["ar", "ur"], frSansVideo = PAGES_FR.filter(p => !p.startsWith("video/"));
  for (const p of PAGES_LANGUE) {
    const h = lire(p), l = langueDe(p), fr = p.slice(l.length + 1), url = BASE + p.replace(/index\.html$/, "");
    if (!PAGES_FR.includes(fr)) { pbL.push(p + " sans page française"); continue; }
    if (!new RegExp(`<html lang="${l}" dir="${droite.includes(l) ? "rtl" : "ltr"}"`).test(h)) pbL.push(p + " lang/dir");
    if (!h.includes(`<link rel="canonical" href="${url}">`) || !h.includes(`<meta property="og:url" content="${url}">`)) pbL.push(p + " adresse officielle");
    const garde = ["ar", "en"].includes(l) ? l : "en";
    if (["fr", "ar", "en"].some(x => x !== garde && h.includes(`data-l="${x}"`))) pbL.push(p + " reste d'une autre langue");
    if ([...h.matchAll(/(?:src|href)="((?:\.\.\/)*)(?:assets|donnees)\//g)].some(m => m[1] !== "../".repeat(p.split("/").length - 1))) pbL.push(p + " chemin des fichiers communs");
    if (!h.includes(`hreflang="${l}" href="${url}"`)) pbL.push(p + " hreflang vers elle-même");
    if (h.match(/<title>([^<]*)<\/title>/)[1] === lire(fr).match(/<title>([^<]*)<\/title>/)[1]) pbL.push(p + " titre resté en français");
    if ([...h.matchAll(/<link rel="alternate"[^>]*>/g)].join("") !== [...lire(fr).matchAll(/<link rel="alternate"[^>]*>/g)].join("")) pbL.push(p + " liens hreflang différents de la page française");
    if (!lire("sitemap.xml").includes(`<loc>${url}</loc>`)) pbL.push(p + " absente du plan du site");
  }
  check(`une adresse par langue : ${PAGES_LANGUE.length} pages (${AUTRES.length} langues × ${frSansVideo.length}), chacune dans sa langue (lang, sens, titre, adresse officielle, fichiers communs, plan du site) ${pbL.slice(0, 4).join(" | ")}`,
    PAGES_LANGUE.length === AUTRES.length * frSansVideo.length && !pbL.length);
  check("un dictionnaire par langue (assets/l/<langue>.js), chargé par les pages de cette langue seulement ; aucun pour l'arabe et l'anglais ; une seule traduction des versets par page de langue",
    NOUVELLES.every(l => existsSync(join(root, `assets/l/${l}.js`)) && lire(`${l}/index.html`).includes(`assets/l/${l}.js`) && !lire(`${l}/index.html`).includes("assets/langues.js")
      && [...new Set([...lire(`${l}/coran-et-eau/index.html`).matchAll(/data-t="(\w+)"/g)].map(m => m[1]))].join() === l)
    && !/assets\/(l\/|langues\.js)/.test(lire("ar/index.html")) && !/data-t=/.test(lire("ar/coran-et-eau/index.html")));
  check("hreflang : français à l'adresse d'origine, les autres langues dans leur dossier, x-default = anglais, plus aucun « ?lang= »",
    frSansVideo.every(p => { const h = lire(p), d = p.replace(/index\.html$/, "");
      return h.includes(`hreflang="fr" href="${BASE}${d}"`) && AUTRES.every(l => h.includes(`hreflang="${l}" href="${BASE}${l}/${d}"`))
        && h.includes(`hreflang="x-default" href="${BASE}en/${d}"`) && !/hreflang="[^"]*" href="[^"]*[?]lang=/.test(h); }));
}
{
  const { w, d, js } = await page("index.html", { lang: "tr", stockage: {} });
  const h1 = d.querySelector('h1 [data-l="en"]');
  check("(b) adresse tr/ : html lang tr, de gauche à droite, titre h1 en turc, menu et filtres en turc, aucune erreur JS",
    d.documentElement.lang === "tr" && d.documentElement.dir === "ltr" && h1.textContent === "Su nerede bulunur: kaynaklar, çeşmeler ve majeller"
    && [...d.querySelectorAll(".menu a")].some(a => a.textContent === "Harita") && /Doğal kaynak/.test(d.getElementById("pe-filtres").textContent) && js.length === 0);
  check("(b) turc : bulle AJEM, liste des types, placeholder et texte de remplacement de la photo (page Majels) traduits",
    /AJEM derneği tarafından kaydedildi/.test(w.EAUX_BULLE(w.EAUX_POINTS.points.find(p => p.src === "ajem")))
    && d.querySelector('#pe-type option[value="puits"]').textContent === "Kuyu" && d.getElementById("pe-nom").placeholder === "İsteğe bağlı"
    && (await page("majels-et-puits/index.html", { lang: "tr" })).d.querySelector(".hero .illus img").alt.startsWith("Cerbe'de"));
  check("(b) turc : une simple visite n'enregistre aucun choix ; titre de l'onglet en turc, liens du menu dans tr/, fichiers communs à la racine", w.localStorage.getItem("langue") === null && w.localStorage.getItem("langue-points-eau") === null && w.__allers.length === 0
    && /^Su nerede bulunur/.test(d.title) && d.querySelector(".menu a").getAttribute("href") === "./" && d.querySelector(".logo-mark").getAttribute("src") === "../assets/logo.svg");
}
{
  const { d, js } = await page("index.html", { lang: "ur" });
  check("(b) ?lang=ur : ourdou, de droite à gauche, nom du site en ourdou, aucune erreur JS", d.documentElement.lang === "ur" && d.documentElement.dir === "rtl"
    && /تیونس اور دنیا کے پانی کے مقامات/.test(d.querySelector(".logo-nom").textContent) && js.length === 0);
  const { d: d2, js: js2 } = await page("coran-et-eau/index.html", { lang: "es" });
  check("page Coran en espagnol : titre traduit, versets et hadiths restés en arabe", d2.querySelector('h1 [data-l="en"]').textContent === "El agua en el Corán y la Sunna"
    && /سورة الأنبياء/.test(d2.querySelector(".coran-page").textContent) && js2.length === 0);
  const { d: d3 } = await page("a-propos/index.html", { lang: "id" });
  check("page À propos en indonésien : listes traduites élément par élément (liens gardés)", /Asosiasi AJEM/.test(d3.querySelector('ul[data-l="en"]').textContent)
    && !!d3.querySelector('ul[data-l="en"] a[href="https://www.ajem.tn/fesguietna"]'));
}
{
  const { w, d, js } = await page("index.html");          // français (mémoire « langue » = fr)
  const bouton = () => d.querySelector(".langues-bouton"), liste = () => d.getElementById("langues-liste");
  check("(c) sélecteur compact : un bouton « FR » fermé, liste des 21 langues écrites dans leur langue",
    !!bouton() && /FR/.test(bouton().textContent) && bouton().getAttribute("aria-expanded") === "false" && liste().hidden
    && [...liste().querySelectorAll("[data-lang]")].map(b => b.textContent).join("|") === "Français|العربية|English|Türkçe|Bahasa Indonesia|اردو|Deutsch|Español|Italiano|Português|Nederlands|中文|日本語|한국어|हिन्दी|Русский|Tiếng Việt|ไทย|Filipino|Svenska|Română");
  bouton().click();
  const ouverte = bouton().getAttribute("aria-expanded") === "true" && !liste().hidden;
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  const echap = liste().hidden && bouton().getAttribute("aria-expanded") === "false";
  bouton().click(); d.querySelector("main").click();
  check("(c) le bouton ouvre la liste (aria-expanded), Échap la ferme, un clic dehors la ferme", ouverte && echap && liste().hidden);
  bouton().click(); [...liste().querySelectorAll("[data-lang]")].find(b => b.textContent === "Deutsch").click();
  check("(c) choisir Deutsch : ouvre l'adresse de/, « langue-points-eau » = de, « langue » partagée inchangée (fr) ; la page française ne change pas sur place",
    w.__allers.join() === "/de/" && d.documentElement.lang === "fr" && w.localStorage.getItem("langue-points-eau") === "de" && w.localStorage.getItem("langue") === "fr" && js.length === 0);
  const { w: wd, d: dd, js: jd } = await page("index.html", { lang: "de", stockage: { "langue-points-eau": "de" } });
  check("(d) page allemande (de/) : texte allemand écrit dans la page, bouton « DE », filtres en allemand, aucune erreur",
    dd.documentElement.lang === "de" && dd.documentElement.dir === "ltr" && /DE/.test(dd.querySelector(".langues-bouton").textContent)
    && dd.querySelector('h1 [data-l="en"]').textContent === "Wo man Wasser findet: Quellen, Brunnen und Majels" && /Wo man Wasser findet: Quellen, Brunnen und Majels/.test(lire("de/index.html"))
    && /Natürliche Quelle/.test(dd.getElementById("pe-filtres").textContent) && wd.__allers.length === 0 && jd.length === 0);
  dd.querySelector(".langues-bouton").click(); dd.querySelector('#langues-liste [data-lang="fr"]').click();
  check("(d) revenir au français depuis de/ : ouvre l'adresse française, choix gardé", wd.__allers.join() === "/" && wd.localStorage.getItem("langue-points-eau") === "fr");
  const { w: w3 } = await page("majels-et-puits/index.html", { lang: "ar", adresseFr: true });
  const { w: w4 } = await page("a-propos/index.html", { stockage: { "langue-points-eau": "tr" } });
  const { w: w5, d: d5 } = await page("index.html", { lang: "ur", stockage: { "langue-points-eau": "ur" } });
  check("(d) ancien lien « ?lang=ar » → adresse ar/ de la même page ; choix déjà fait (turc) → adresse tr/ ; bonne adresse : rien ne bouge, pas de proposition",
    w3.__allers.join() === "/ar/majels-et-puits/" && w4.__allers.join() === "/tr/a-propos/" && w5.__allers.length === 0 && !d5.querySelector(".autre-langue"));
}
// ---- 7. demandes d'Ahmed du 09/10/2026 (soir) : robot trimestriel, Coran traduit, photos des types, menu
{
  const osm = existsSync(join(root, ".github/workflows/osm.yml")) ? lire(".github/workflows/osm.yml") : "";
  const sig = existsSync(join(root, ".github/workflows/signalements.yml")) ? lire(".github/workflows/signalements.yml") : "";
  check("robot OpenStreetMap tous les 3 mois (1er janvier, avril, juillet, octobre) ; signalements toujours toutes les 2 h",
    /cron:\s*"17 2 1 1,4,7,10 \*"/.test(osm) && !/cron:\s*"[^"]*\* \* 1"/.test(osm) && /cron:\s*"5 7-21\/2 \* \* \*"/.test(sig));
  const ap = lire("a-propos/index.html");
  check("page À propos : « relus tous les 3 mois » (FR, AR, EN), plus de « chaque semaine »",
    ap.includes("relus tous les 3 mois") && ap.includes("كل ثلاثة أشهر") && ap.includes("every 3 months") && !/chaque semaine|كل أسبوع|every week/.test(ap));
}
{
  const LANG7 = ["fr", "en", "tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];     // 20 langues depuis le 13/10/2026 (l'arabe est l'original)
  const { d, js } = await page("coran-et-eau/index.html");
  const figs = [...d.querySelectorAll("figure.hadith")], manque = [];
  figs.forEach((f, i) => {
    for (const l of LANG7) { const p = f.querySelector(`.sens [data-t="${l}"]`); if (!p || p.textContent.replace(/\s/g, "").length < 15) manque.push(`${i + 1}:${l}`); }
    if (!f.querySelector(".hadith-text") || !/[؀-ۿ]/.test(f.querySelector(".hadith-text").textContent)) manque.push(`${i + 1}: texte arabe`);
    const ayat = f.classList.contains("ayat"), sm = l => (f.querySelector(`.sens [data-t="${l}"] small`) || {}).textContent || "";
    if (ayat && !LANG7.every(l => /QuranEnc/.test(sm(l)))) manque.push(`${i + 1}: QuranEnc`);
    if (!ayat && (!/sunnah\.com/.test(sm("en")) || !/Traduction approximative du sens/.test(sm("fr")))) manque.push(`${i + 1}: source hadith`);
  });
  check(`page Coran : chaque verset et hadith (${figs.length}) garde l'arabe et a la traduction de son sens dans les 20 langues, avec sa source ${manque.join(" | ")}`,
    figs.length >= 9 && !manque.length && js.length === 0);
  const css = lire("assets/style.css");
  check("page Coran : la traduction suit la langue choisie (CSS), rien en plus en arabe", LANG7.every(l => css.includes(`html[lang="${l}"] [data-t="${l}"]`)) && !/html\[lang="ar"\] \[data-t/.test(css));
  check("crédits (À propos) : QuranEnc et sunnah.com cités", /quranenc\.com/.test(lire("a-propos/index.html")) && /sunnah\.com/.test(lire("a-propos/index.html")));
}
{
  const { d } = await page("index.html"), ap = lire("a-propos/index.html");
  const v = [...d.querySelectorAll(".types-eau li:not(.copie) figure.type-eau")], pb = [];
  const copies = [...d.querySelectorAll(".types-eau li.copie")];
  check("accueil : les 5 photos défilent seules (copie cachée aux lecteurs d'écran, liens hors tabulation, classe .defile)",
    d.querySelector(".types-eau").classList.contains("defile") && copies.length === 5
    && copies.every(li => li.getAttribute("aria-hidden") === "true" && [...li.querySelectorAll("a")].every(a => a.tabIndex === -1)));
  for (const f of v) {
    const src = (f.querySelector("img") || {}).getAttribute?.("src") || "", c = f.querySelector("small");
    const fichier = join(root, src);
    if (!src || !existsSync(fichier) || statSync(fichier).size > 120 * 1024) pb.push(f.dataset.type + " photo");
    const lien = c && c.querySelector('a[href^="https://commons.wikimedia.org/wiki/File:"]');
    if (!lien || !/CC BY(-SA)? \d\.\d|CC0|domaine public/i.test(c.textContent)) pb.push(f.dataset.type + " crédit");
    else if (!ap.includes(lien.getAttribute("href"))) pb.push(f.dataset.type + " crédit absent de À propos");
  }
  check(`accueil : 5 photos des types (source, fontaine, robinet, majel, puits), chacune < 120 Ko avec auteur et licence, crédit aussi sur À propos ${pb.join(" | ")}`,
    v.map(f => f.dataset.type).join() === "source,fontaine,robinet,majel,puits" && !pb.length && !d.querySelector('.hero img[src="assets/photo-majel.jpg"]'));
  const { d: m } = await page("majels-et-puits/index.html");
  check("page Majels et puits : la photo du majel blanc de Djerba dans le bandeau, avec son crédit",
    !!m.querySelector('.hero .illus img[src="../assets/photo-majel.jpg"]') && /WikiChallenge 2022/.test(m.querySelector(".hero .illus figcaption").textContent));
  check("menu : « Majels et puits en Tunisie »", [...d.querySelectorAll(".menu a")].some(a => a.textContent === "Majels et puits en Tunisie"));
}
{
  const { d } = await page("index.html", { stockage: {} });
  check("sans choix, téléphone en anglais (faux navigateur en-US) : la page française reste française", d.documentElement.lang === "fr");
  const { w: wx, d: d2 } = await page("index.html", { lang: "xx", stockage: { langue: "ar" } });
  check("?lang=xx inconnu : ignoré, la page française reste française", d2.documentElement.lang === "fr" && wx.__allers.length === 0);
}
// ---- WaterPoint Data Exchange (WPdx, CC BY 4.0) en direct + zoom région + 2 serveurs en parallèle (09/10/2026)
{
  const { w, d } = await page();
  const M = w.EAUX_MONDE;
  const ok = [
    M.versPointWpdx({ row_id: "1", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Borehole/Tubewell", status_id: "Yes" }),
    M.versPointWpdx({ row_id: "2", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Protected Spring", status_id: "Unknown" }),
    M.versPointWpdx({ row_id: "3", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Rainwater Harvesting" }),
    M.versPointWpdx({ row_id: "4", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Piped Water", status_id: "Yes" })];
  const refuses = [
    M.versPointWpdx({ row_id: "5", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Borehole/Tubewell", status_id: "No" }),
    M.versPointWpdx({ row_id: "6", lat_deg: "0.3", lon_deg: "32.5", water_source_clean: "Surface Water (River/Stream/Lake/Pond/Dam)" }),
    M.versPointWpdx({ row_id: "7", lat_deg: "x", lon_deg: "32.5", water_source_clean: "Protected Well" })];
  check("WPdx : forage → puits, source, pluie → majel, robinet ; « en panne », eau de surface et position illisible écartés",
    ok.map(p => p && p.type).join(",") === "puits,source,majel,robinet" && ok.every(p => p.src === "wpdx" && p.monde) && refuses.every(p => p === null));
  check("WPdx : bulle avec la source « Water Point Data Exchange (WPdx, CC BY 4.0) »", /Water Point Data Exchange \(WPdx, CC BY 4\.0\)/.test(w.EAUX_BULLE(ok[0])));
  const urls = [];
  w.fetch = async (u, o) => { urls.push(String(u)); return { ok: true, json: async () => [{ row_id: "9", lat_deg: "0.31", lon_deg: "32.58", water_source_clean: "Protected Well", status_id: "Yes" }] }; };
  const l = await M.lireWpdx(0.2, 32.4, 0.4, 32.7);
  const total = d.getElementById("pe-total").textContent;
  const n = M.ajouterWpdx(l), n2 = M.ajouterWpdx(l);
  check("WPdx : zone demandée (within_box nord, ouest, sud, est) sans les points en panne ; ajout sans doublon ; compteur Tunisie inchangé",
    /within_box\(geocoded_column, 0\.4000, 32\.4000, 0\.2000, 32\.7000\)/.test(decodeURIComponent(urls[0].replace(/\+/g, " "))) && /status_id != 'No'/.test(decodeURIComponent(urls[0].replace(/\+/g, " ")))
    && n === 1 && n2 === 0 && d.getElementById("pe-total").textContent === total);
  // 2 premiers serveurs OpenStreetMap EN MÊME TEMPS : le 1er (lent) n'empêche pas le 2e de répondre
  const appels = [];
  w.fetch = (u) => { appels.push(String(u)); return /mail\.ru/.test(u) ? new Promise(() => {}) : Promise.resolve({ ok: true, json: async () => ({ elements: [{ type: "node", id: 77, lat: 36.7, lon: 3.05, tags: { amenity: "drinking_water" } }] }) }); };
  const t0 = Date.now(), els = (await Promise.race([M.lireZone(36.6, 3.0, 36.8, 3.1), new Promise(r => setTimeout(() => r(null), 3000))])) || [];
  check("OpenStreetMap : 2 serveurs interrogés ensemble, le plus rapide gagne (le serveur bloqué ne fait pas attendre)",
    els.length === 1 && appels.length === 2 && Date.now() - t0 < 2000);
  check("CSP : WPdx (data.waterpointdata.org) autorisé ; zoom « région » (9) ; message posé sur la carte",
    /connect-src[^;]*data\.waterpointdata\.org/.test(lire("index.html")) && /ZOOM_MONDE = 9\b/.test(lire("assets/points-eau.js")) && /pe-zone-carte/.test(lire("assets/points-eau.js")));
}
// ---- 28/11/2026 (plan VIS.3 point 5 d'Ahmed) : « Les points d'eau en chiffres » ÉCRIT dans l'accueil (Google et les IA ne lisent pas
//      la carte) : présent dans les 21 langues, sans JavaScript ; mêmes nombres que la carte (donnees/points_eau.js, même filtre que
//      le compteur : points « monde » exclus) ; somme des types = somme des sources = total ; date des chiffres = date des données
{
  const w0 = {}; new Function("window", lire("donnees/points_eau.js"))(w0);
  const D = w0.EAUX_POINTS, pts = D.points.filter(p => !p.monde), n = pts.length;
  const fdate = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  const nb = tr => +tr.querySelector("td.m").textContent;
  const C = JSON.parse(lire("tools/gouvernorats_tn.json")).gouvernorats;
  const dans = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const attenduG = {};
  for (const p of pts) { const g = C.filter(z => z.polygones.some(q => dans(p.lon, p.lat, q[0]) && !q.slice(1).some(h => dans(p.lon, p.lat, h)))).map(z => z.iso).sort()[0] || "";
    attenduG[g] = (attenduG[g] || 0) + 1; }
  const ko = [];
  for (const l of ["fr", ...AUTRES]) {
    const f = l === "fr" ? "index.html" : l + "/index.html", h = lire(f), d = new JSDOM(h).window.document;   // sans scripts : ce que lit Google
    const sec = d.querySelector("section#chiffres"), det = sec && sec.querySelector("details");
    if (!sec || !det) { ko.push(l + " section absente"); continue; }
    const types = [...sec.querySelectorAll(".pe-chiffres-types tbody tr:not(.ici)")], tot = sec.querySelector(".pe-chiffres-types tr.ici");
    const srcs = [...sec.querySelectorAll(".pe-chiffres-sources tbody tr")];
    const somme = a => a.reduce((x, tr) => x + nb(tr), 0);
    if (+sec.dataset.total !== n || !tot || nb(tot) !== n || somme(types) !== n || somme(srcs) !== n) ko.push(l + " nombres");
    if (+sec.querySelector(".pe-pastille").textContent !== n || det.hasAttribute("open") || !det.querySelector("summary h2")) ko.push(l + " repliée + pastille");
    const parType = {}; pts.forEach(p => parType[p.type] = (parType[p.type] || 0) + 1);
    if (types.map(nb).join() !== ["source", "fontaine", "robinet", "majel", "puits"].filter(t => parType[t]).map(t => parType[t]).join()) ko.push(l + " nombre par type");
    const dates = [...sec.querySelectorAll(".pe-chiffres-date time")].map(t => t.getAttribute("datetime") + "=" + t.textContent);
    if (dates.join() !== [D.maj.slice(0, 10) + "=" + fdate(D.maj), D.osm_maj + "=" + fdate(D.osm_maj)].join()) ko.push(l + " dates");
    if (/NaN|undefined|null/.test(sec.textContent)) ko.push(l + " NaN/undefined");
    if (d.getElementById("pe-total").textContent !== String(n)) ko.push(l + " compteur écrit dans la page");
    const titre = (sec.querySelector(l === "fr" ? 'summary h2 [data-l="fr"]' : "summary h2") || { textContent: "" }).textContent.trim();
    if (l === "fr" ? titre !== "Les points d'eau en chiffres" : (titre === "Les points d'eau en chiffres" || !titre)) ko.push(l + " titre pas dans la langue");
    if (l === "ar" && titre !== "نقاط الماء بالأرقام") ko.push("ar titre arabe");
    if (l === "en" && titre !== "Water points in figures") ko.push("en titre anglais");
    // par gouvernorat (28/11/2026) : gouvernorat RECALCULÉ ici d'après la position (contours de tools/gouvernorats_tn.json)
    const gv = [...sec.querySelectorAll(".pe-chiffres-gouvernorats tbody tr")], parG = Object.fromEntries(gv.map(tr => [tr.dataset.gouv, nb(tr)]));
    const detG = sec.querySelector("details.pe-chiffres-gouv");
    if (!detG || detG.hasAttribute("open") || +detG.querySelector("summary .pe-pastille").textContent !== gv.filter(tr => tr.dataset.gouv).length) ko.push(l + " gouvernorats : repliés + pastille");
    if (somme(gv) !== n) ko.push(l + ` somme par gouvernorat ${somme(gv)} ≠ ${n}`);
    if (gv.length !== Object.keys(attenduG).length || Object.keys(attenduG).some(g => parG[g] !== attenduG[g])) ko.push(l + " gouvernorats ≠ position des points");
    if (gv.some((tr, i) => i && tr.dataset.gouv && nb(tr) > nb(gv[i - 1]))) ko.push(l + " gouvernorats pas triés");
    if (l === "ar" && !/مدنين/.test(sec.textContent)) ko.push("ar noms arabes des gouvernorats");
    if (l !== "ar" && !/Médenine/.test(sec.textContent)) ko.push(l + " nom du gouvernorat");
  }
  check(`« Les points d'eau en chiffres » écrit dans l'accueil des ${AUTRES.length + 1} langues : total ${n} = points de la carte, somme des types, des sources et des gouvernorats = total, gouvernorats = position des points, dates des données, replié avec pastille ${ko.slice(0, 5).join(" | ")}`,
    n > 0 && !ko.length);
}
// ---- PE.CITERNE (05/12/2026, demande d'Ahmed) : page « Une citerne d'eau à la maison » : schéma numéroté, pièces (mêmes numéros),
//      étapes, 2 tableaux, où acheter (liens externes nofollow, prix seulement ceux de l'étude), FAQ + JSON-LD identique, 21 langues
{
  const { d, js } = await page("citerne/index.html");
  const svg = d.querySelector("#schema svg.ci-svg");
  const nums = svg ? [...svg.querySelectorAll("g.num text")].map(t => +t.textContent).sort((a, b) => a - b) : [];
  const pieces = d.querySelectorAll("ol.ci-pieces > li"), etapes = d.querySelectorAll("ol.ci-etapes > li");
  check(`citerne : schéma SVG dessiné dans la page (pas une image), pièces numérotées 1 à ${nums.length} = liste des pièces (${pieces.length}, + 14 tuyaux hors schéma), étiquettes en tspan data-l, aria-label`,
    js.length === 0 && !!svg && nums.length === 13 && nums.every((n, i) => n === i + 1) && pieces.length === 14 && !svg.querySelector("image")
    && svg.querySelectorAll('text tspan[data-l="fr"]').length >= 4 && !!svg.getAttribute("aria-label") && svg.hasAttribute("data-aria-ar"));
  check(`citerne : ${etapes.length} étapes (6 à 8), dont « après la citerne », socle solide, alimentaire, nettoyage et 30 mA`,
    etapes.length >= 6 && etapes.length <= 8 && /après la citerne/.test(d.querySelector("ol.ci-etapes").textContent) && /plus d'une tonne/.test(d.querySelector("ol.ci-etapes").textContent)
    && /alimentaire et opaque/.test(d.querySelector("ol.ci-etapes").textContent) && /une à deux fois par an/.test(d.querySelector("ol.ci-etapes").textContent) && /30 mA/.test(d.querySelector("ol.ci-etapes").textContent));
  const tab = id => [...d.querySelectorAll(`#${id} tbody tr`)].map(tr => tr.querySelectorAll("td").length);
  check("citerne : tableau « Quelle citerne ? » (3 lignes × 4 colonnes, 300 / 500 / 1 000 L) et « Quel surpresseur ? » (3 × 4, 0,5 / 0,75 / 1 CV)",
    tab("ci-table-citerne").join() === "4,4,4" && tab("ci-table-pompe").join() === "4,4,4" && /100 à 150 L par personne/.test(d.getElementById("quelle-citerne").textContent)
    && ["0,5 CV", "0,75 CV", "1 CV + réducteur"].every(x => d.getElementById("ci-table-pompe").textContent.includes(x)) && /pas de la citerne/.test(d.getElementById("quel-surpresseur").textContent));
  const liens = [...d.querySelectorAll("#acheter a")], boutiques = [...d.querySelectorAll("#acheter ul.ci-magasins > li")];
  const HOTES = ["sanitech.com.tn", "www.aquaservices-tn.com", "arkan.tn", "bricodari.tn", "www.lamaisonduchauffage.com", "primini.tn", "bricola.tn", "brico-direct.tn"];
  const sansPrix = ["arkan.tn", "primini.tn", "brico-direct.tn"].every(h => { const li = boutiques.find(li => new URL(li.querySelector("a").href).host === h); return li && !/\d\s*DT/.test(li.textContent); });
  const tA = d.getElementById("acheter").textContent.replace(/[\u00a0\u202f]/g, " ");
  check(`citerne : où acheter = ${boutiques.length} magasins (dont Bricola et Brico Direct), nouvelle fenêtre + noopener nofollow, date des prix, aucun prix pour Arkan, Primini et Brico Direct, prix des FICHES PRODUITS (citerne 1 000 L 640 et 659 DT, plus 1 290)`,
    boutiques.length === 8 && HOTES.every(h => boutiques.some(li => new URL(li.querySelector("a").href).host === h)) && liens.every(a => a.target === "_blank" && /\bnoopener\b/.test(a.rel) && /\bnofollow\b/.test(a.rel))
    && /05\/12\/2026/.test(tA) && sansPrix && /1 000 L 640 DT/.test(tA) && /1 000 L 659 DT/.test(tA) && !/1 290/.test(tA) && !/meilleur/i.test(tA));
  check("citerne : grandes parties repliées au départ (§ 66), titre + pastille (schéma technique compris)", [...d.querySelectorAll(".ci-partie > details")].length === 6 && [...d.querySelectorAll(".ci-partie > details")].every(x => !x.open && x.querySelector("summary .pe-pastille")));
  const ko = [];
  for (const l of ["fr", ...AUTRES]) {
    const f = (l === "fr" ? "" : l + "/") + "citerne/index.html";
    if (!existsSync(join(root, f))) { ko.push(l + " absente"); continue; }
    const h = lire(f), dd = new JSDOM(h).window.document;
    const faqs = [...dd.querySelectorAll("details.faq")].map(x => (x.querySelector('summary [data-l="fr"]') || x.querySelector("summary")).textContent.replace(/\s+/g, " ").trim());
    let ld = {}; try { ld = JSON.parse(dd.querySelector('script[data-faq]').textContent); } catch (e) { ko.push(l + " JSON-LD illisible"); continue; }
    if (ld["@type"] !== "FAQPage" || ld.mainEntity.length !== 4 || ld.mainEntity.some((q, i) => q.name !== faqs[i] || !q.acceptedAnswer.text)) ko.push(l + " FAQ ≠ JSON-LD");
    if (dd.querySelectorAll("svg.ci-svg g.num").length !== 13) ko.push(l + " schéma");
    if (!lire("sitemap.xml").includes(`<loc>${BASE}${l === "fr" ? "" : l + "/"}citerne/</loc>`)) ko.push(l + " plan du site");
  }
  check(`citerne : page construite dans les 21 langues, FAQ (4 questions) = JSON-LD FAQPage dans la langue de la page, schéma, plan du site ${ko.slice(0, 4).join(" | ")}`, !ko.length);
  const { d: dar } = await page("citerne/index.html", { lang: "ar" });
  check("citerne en arabe : droite-gauche, titre « خزّان ماء في البيت », étiquette du schéma en arabe, aria-label arabe",
    dar.documentElement.dir === "rtl" && /خزّان ماء في البيت/.test(dar.querySelector("h1").textContent)
    && /الخزّان/.test(dar.querySelector("svg.ci-svg").textContent) && /مخطّط الدورة/.test(dar.querySelector("svg.ci-svg").getAttribute("aria-label")));
  const { d: acc } = await page("index.html");
  check("citerne : carte sur l'accueil, lien dans le pied de page", !!acc.querySelector('main a.outil[href="citerne/"]') && !!acc.querySelector('footer a[href="citerne/"]'));
}
// ---- PE.CITERNE, image simple « Comment ça marche ? » (05/12/2026, demande d'Ahmed : « une image du circuit que TOUT LE MONDE comprend »,
//      « n'oublie pas le flotteur ») : avant le schéma technique ; 2 vignettes (eau de la ville / coupure) ; 4 étapes + le flotteur dans CHAQUE langue ;
//      AUCUN texte dans les dessins (seulement les chiffres) ; schéma technique « pour le plombier » replié, toujours utilisé par le calculateur
{
  const ETAPES_FR = ["L'eau de la ville remplit la citerne", "La citerne garde l'eau en réserve", "Le surpresseur pousse l'eau", "Les robinets coulent, même pendant la coupure"];
  const FLOT_FR = "Le flotteur ferme l'eau quand la citerne est pleine";
  const TR = (() => { const w = {}; new Function("window", lire("assets/langues.js"))(w); return w.TRADUCTIONS; })();
  const PJ = JSON.parse(lire("tools/langues_plus/_francais.json")).ui;
  const plus = l => { const m = {}; if (!existsSync(join(root, `tools/langues_plus/${l}.txt`))) return null;
    for (const li of lire(`tools/langues_plus/${l}.txt`).split("\n")) { const t = li.indexOf("\t"); if (t > 0) m[PJ[+li.slice(0, t)]] = li.slice(t + 1); } return m; };
  const ATT = { ar: ["ماء المدينة يملأ الخزّان", "الخزّان يحفظ الماء احتياطيًا", "مضخّة الضغط تدفع الماء", "الحنفيات تسيل، حتى أثناء الانقطاع", "العوّامة تغلق الماء عندما يمتلئ الخزّان"],
    en: ["City water fills the tank", "The tank keeps water in reserve", "The booster pump pushes the water", "The taps run, even during a cut", "The float shuts off the water when the tank is full"] };
  const ko = [];
  for (const l of ["fr", ...AUTRES]) {
    const f = (l === "fr" ? "" : l + "/") + "citerne/index.html";
    if (!existsSync(join(root, f))) { ko.push(l + " absente"); continue; }
    const dd = new JSDOM(lire(f)).window.document, sec = dd.getElementById("en-image"), schema = dd.getElementById("schema");
    if (!sec || !schema || !(sec.compareDocumentPosition(schema) & 4)) { ko.push(l + " image simple pas avant le schéma technique"); continue; }
    const vig = sec.querySelectorAll("figure.ci-vignette svg.ci-simple-svg");
    if (vig.length !== 2 || sec.querySelector(".ci-svg") || sec.querySelectorAll("figure.ci-coupure .croix").length !== 1) ko.push(l + " 2 vignettes (dont la coupure barrée)");
    // aucun texte dans les dessins : seulement les chiffres 1 à 4
    for (const sv of vig) { const t = sv.textContent.replace(/\s+/g, ""); if (/[^0-9]/.test(t) || sv.querySelector("tspan, title")) ko.push(l + " texte figé dans le dessin : « " + t + " »"); }
    if ([...vig[0].querySelectorAll("g.etape text")].map(t => t.textContent).join() !== "1,2,3,4") ko.push(l + " étapes 1-4 sur le dessin");
    if (vig.length !== 2 || [...vig].some(sv => !sv.querySelector(".flotteur .boule") || !sv.querySelector(".flotteur .bras"))) ko.push(l + " flotteur (boule + bras) absent d'un dessin");
    const txt = [...sec.querySelectorAll(".ci-simple-etapes li .ci-s-txt")].map(x => (x.querySelector(`[data-l="${l}"]`) || (l === "fr" ? x : x.querySelector("[data-l]") || x)).textContent.replace(/\s+/g, " ").trim());
    const nums = [...sec.querySelectorAll(".ci-simple-etapes .ci-gros-num")].map(x => x.textContent).join();
    if (txt.length !== 5 || nums !== "1,2,3,4" || !sec.querySelector(".ci-simple-etapes li.ci-flot svg .boule")) { ko.push(l + ` liste (${txt.length} lignes, ${nums})`); continue; }
    const att = l === "fr" ? [...ETAPES_FR.slice(0, 1), FLOT_FR, ...ETAPES_FR.slice(1)]
      : ATT[l] ? [ATT[l][0], ATT[l][4], ...ATT[l].slice(1, 4)]
      : (() => { const m = TR[l] || plus(l) || {}; const v = [...ETAPES_FR, FLOT_FR].map(k => m[k]); return [v[0], v[4], v[1], v[2], v[3]]; })();
    if (att.some(x => !x) || txt.some((x, i) => x !== att[i])) ko.push(l + " textes ≠ traduction : " + txt[0].slice(0, 40));
    if (l !== "fr" && txt.some(x => [...ETAPES_FR, FLOT_FR].includes(x))) ko.push(l + " texte resté en français");
    const sd = schema.querySelector(":scope > details");
    if (!sd || sd.open || sd.querySelectorAll("svg.ci-svg g.num").length !== 13) ko.push(l + " schéma technique replié (13 numéros)");
  }
  const { d: dfr } = await page("citerne/index.html");
  if (!/Le circuit détaillé \(pour le plombier\)/.test(dfr.querySelector("#schema summary").textContent)) ko.push("titre du schéma technique");
  check(`citerne, image simple « Comment ça marche ? » : avant le schéma technique, 2 vignettes (coupure barrée), flotteur dessiné, aucun texte figé dans les dessins, 4 étapes + flotteur dans la langue des 21 pages, schéma « pour le plombier » replié ${ko.slice(0, 4).join(" | ")}`, !ko.length);
}
// ---- PE.CITERNE, calculateur « Que faut-il acheter ? » (05/12/2026, demande d'Ahmed) : « 1. À remplir » -> « 2. Votre liste d'achat » ;
//      règles UNIQUES dans assets/citerne.js (window.CITERNE_REGLES) : les 2 tableaux de la page doivent donner exactement la même chose
{
  const { w, d, js } = await page("citerne/index.html");
  const R = w.CITERNE_REGLES, ko = [];
  const choisir = (nom, v) => { const i = d.querySelector(`#ci-form input[name="${nom}"][value="${v}"]`); i.checked = true; i.dispatchEvent(new w.Event("change", { bubbles: true })); };
  const pers = n => { const s = d.getElementById("ci-pers"); s.value = String(n); s.dispatchEvent(new w.Event("change", { bubbles: true })); };
  const sortie = () => d.getElementById("ci-sortie"), nos = () => [...sortie().querySelectorAll(".ci-achats li")].map(li => +li.dataset.no);
  const cle = s => s.replace(/\s+/g, " ").trim();
  check("citerne, calculateur : placé après le principe et l'image simple, avant le schéma, « 1. À remplir » (cadre pointillé) puis « 2. Votre liste d'achat » (cadre vert), sans erreur JS",
    !js.length && !!R && d.querySelector(".ci-principe").nextElementSibling.id === "en-image" && d.getElementById("en-image").nextElementSibling.id === "calcul" && !!d.querySelector("#calcul form.ci-remplir") && !!d.querySelector("#calcul .ci-resultat #ci-sortie")
    && /border:2px dashed/.test(lire("assets/style.css").match(/\.ci-remplir\{[^}]*\}/)[0]) && /citerne\.js\?v=/.test(lire("citerne/index.html")));
  // cas 1 : valeurs par défaut = 1 salle de bain, rez-de-chaussée, 4 personnes, pas de citerne, coupure d'environ 1 jour
  let t = cle(sortie().textContent);
  if (!/Citerne conseillée : 500 L/.test(t) || !/Surpresseur conseillé : 0,5 CV/.test(t) || nos().join() !== "1,2,3,4,7,8,9,10,12,13,14") ko.push("défaut : " + t.slice(0, 80) + " " + nos());
  if (!/de 1 031,528 à 1 098 DT/.test(t.replace(/[  ]/g, " ")) || !/Indications générales : faites vérifier par un plombier/.test(t) || !/main-d'œuvre/.test(t)) ko.push("défaut : total ou plombier");
  if ([...d.querySelectorAll(".ci-svg g.num.dans-liste")].map(g => +g.textContent).sort((a, b) => a - b).join() !== nos().filter(n => n <= 13).join()) ko.push("schéma ≠ liste");
  if (!d.getElementById("ci-q-surface").hidden) ko.push("surface visible sans « je ne sais pas »");
  // cas 2 : 3 salles de bain -> 1 CV + réducteur (n° 11)
  choisir("sdb", "3"); t = cle(sortie().textContent);
  if (!/Surpresseur conseillé : 1 CV/.test(t) || !nos().includes(11)) ko.push("3 SdB : " + t.slice(0, 120));
  // cas 3 : « je ne sais pas » + plus de 150 m² -> 1 CV ; moins de 80 m² -> 0,5 CV
  choisir("sdb", "?"); choisir("surface", "plus-150"); t = cle(sortie().textContent);
  if (d.getElementById("ci-q-surface").hidden || !/Surpresseur conseillé : 1 CV/.test(t) || !nos().includes(11)) ko.push("? + > 150 m²");
  choisir("surface", "moins-80"); if (!/Surpresseur conseillé : 0,5 CV/.test(cle(sortie().textContent)) || nos().includes(11)) ko.push("? + < 80 m²");
  choisir("sdb", "1"); choisir("etages", "2"); if (!/1 CV/.test(cle(sortie().textContent))) ko.push("2 étages");
  choisir("etages", "0");
  // cas 4 : citerne de 1 000 L déjà là, 2 personnes, 2 à 3 jours -> pas de citerne à acheter
  choisir("deja", "1000"); pers(2); choisir("coupure", "jours"); t = cle(sortie().textContent);
  if (nos().includes(4) || !/pas de citerne à acheter/.test(t) || !/environ 5 jours/.test(t)) ko.push("1 000 L déjà là : " + t.slice(0, 120));
  // cas 5 : 300 L déjà là, 6 personnes, 2 à 3 jours -> nettement moins : 2e citerne
  choisir("deja", "300"); pers(6); t = cle(sortie().textContent);
  if (!nos().includes(4) || !/ajoutez une 2e citerne de 2 × 1 000 L/.test(t)) ko.push("300 L, 6 pers : " + t.slice(0, 140));
  // les tableaux de la page = les règles
  const fr = td => cle((td.querySelector('[data-l="fr"]') || td).textContent);
  const jours = [...d.querySelectorAll("#ci-table-citerne thead th")].slice(1).map(th => +fr(th).match(/\d+/)[0]);
  const lit = c => c.nombre > 1 ? `${c.nombre} × 1 000 L` : (c.litres === 1000 ? "1 000 L" : c.litres + " L");
  d.querySelectorAll("#ci-table-citerne tbody tr").forEach(tr => { const td = [...tr.querySelectorAll("td")], p = +fr(td[0]).match(/\d+/)[0];
    td.slice(1).forEach((c, i) => { if (fr(c) !== lit(R.citerne(R.besoin(p, jours[i])))) ko.push(`tableau citerne ${p} pers × ${jours[i]} j : « ${fr(c)} » ≠ ${lit(R.citerne(R.besoin(p, jours[i])))}`); }); });
  const LAB = { "0.5": "0,5 CV", "0.75": "0,75 CV", "1": "1 CV + réducteur" }, LIGNES = [[[1, 0], [1, 1]], [[2, 0]], [[3, 0], [1, 2], [2, 2]]];
  [...d.querySelectorAll("#ci-table-pompe tbody tr")].forEach((tr, i) => LIGNES[i].forEach(([s, e]) => { const lab = LAB[R.pompe(s, e)];
    [...tr.querySelectorAll("td.m")].forEach(c => { if (fr(c) !== lab && !fr(c).startsWith(lab + " ")) ko.push(`tableau surpresseur ligne ${i + 1} (${s} SdB, ${e} étage) : « ${fr(c)} » ≠ ${lab}`); }); }));
  check(`citerne, calculateur : défaut -> 500 L + 0,5 CV (1 031,528 à 1 098 DT, prix des fiches produits) ; 3 SdB -> 1 CV + réducteur ; « je ne sais pas » + surface ; 1 000 L déjà là -> rien à acheter ; 2e citerne si nettement moins ; schéma en valeur ; MÊMES résultats que les 2 tableaux de la page ${ko.slice(0, 4).join(" | ")}`, !ko.length);
  const { d: dar, js: jsar } = await page("citerne/index.html", { lang: "ar" }), { d: dde, js: jsde } = await page("citerne/index.html", { lang: "de" });
  check("§ 77 : liens des listes de sources (page Majels et puits) à 24 px de haut au moins à toucher", /\.sources li a\{[^}]*display:inline-block[^}]*min-height:24px/.test(lire("assets/style.css")));
  check("citerne, calculateur en arabe et en allemand : résultat dans la langue de la page (aucun texte français)", !jsar.length && !jsde.length
    && /الخزّان المقترح/.test(dar.getElementById("ci-sortie").textContent) && !/Citerne conseillée/.test(dar.getElementById("ci-sortie").textContent)
    && /Empfohlener Tank/.test(dde.getElementById("ci-sortie").textContent) && !/conseillé/.test(dde.getElementById("ci-sortie").textContent));
}
// ---- PE.CITERNE, où acheter CHAQUE pièce (05/12/2026, demande d'Ahmed : « pour chaque pièce, dis où l'acheter en Tunisie, et son nom en arabe et en français ») :
//      UNE source = REGLES.pieces d'assets/citerne.js ; la liste des pièces (21 langues), « Où acheter ? » et la liste d'achat du calculateur disent la même chose
{
  const { w, d } = await page("citerne/index.html");
  const R = w.CITERNE_REGLES, P = R.REGLES.pieces, N = R.REGLES.numeros, ko = [];
  const num = s => +s.replace(/[\s  ]/g, "").replace(",", ".");
  const PRIX = /(?<![\p{L}\d,.])\d[\d\u00a0\u202f ]*(?:,\d+)?(?=[\s ]*(?:DT|د\.ت))/gu;
  const prixDe = o => typeof o.p === "object" ? Object.values(o.p) : [o.p];
  const cleN = s => s.replace(/\s+/g, " ").trim();
  for (const l of ["fr", ...AUTRES]) {
    const f = (l === "fr" ? "" : l + "/") + "citerne/index.html";
    const dd = new JSDOM(lire(f)).window.document, lis = [...dd.querySelectorAll("ol.ci-pieces > li")];
    if (lis.length !== 14) { ko.push(l + " 14 pièces"); continue; }
    lis.forEach((li, i) => {
      const cle = N[i + 1], pc = P[cle], mag = li.querySelector(`.ci-mag[data-piece="${cle}"]`);
      if (!mag) { ko.push(`${l} pièce ${i + 1} sans magasin`); return; }
      const fr = mag.querySelector('bdi[lang="fr"]'), ar = mag.querySelector('bdi[lang="ar"]');
      if (!fr || cleN(fr.textContent) !== pc.fr || !ar || !cleN(ar.textContent).startsWith(pc.ar) || (pc.dial && !ar.textContent.includes(pc.dial))) ko.push(`${l} pièce ${i + 1} : noms français / arabe`);
      const a = [...mag.querySelectorAll("a")];
      if (a.length !== pc.offres.length || pc.offres.some((o, k) => a[k].href !== new URL(o.u).href || a[k].target !== "_blank" || !/noopener/.test(a[k].rel) || !/nofollow/.test(a[k].rel))) ko.push(`${l} pièce ${i + 1} : liens des boutiques`);
      const vus = (mag.querySelector(".ci-ou")?.textContent.match(PRIX) || []).map(num), att = pc.offres.flatMap(prixDe);
      if ([...vus].sort((x, y) => x - y).join() !== [...att].sort((x, y) => x - y).join()) ko.push(`${l} pièce ${i + 1} : prix ${vus} ≠ ${att}`);
      if (pc.montage && !/PPR/.test(mag.textContent)) ko.push(l + " trop-plein : montage");
    });
    if (!dd.querySelector('ol.ci-pieces > li:nth-child(9) .ci-mag[data-piece="ballon"]')) ko.push(l + " ballon 24 L (pièce 9)");
    for (const li of dd.querySelectorAll("#acheter ul.ci-magasins > li")) {
      const b = li.querySelector("a").textContent, att = Object.values(P).flatMap(pc => pc.offres.filter(o => o.b === b).flatMap(prixDe)).sort((x, y) => x - y);
      const vus = (li.textContent.match(PRIX) || []).map(num).sort((x, y) => x - y);
      if (vus.join() !== att.join()) ko.push(`${l} où acheter ${b} : ${vus} ≠ ${att}`);
    }
  }
  const lignes = [...d.querySelectorAll("#ci-sortie .ci-achats li")];
  if (lignes.length !== 11 || lignes.some(li => !li.querySelector('.ci-noms bdi[lang="fr"]') || !li.querySelector('.ci-noms bdi[lang="ar"]'))) ko.push("calculateur : noms français + arabe");
  const l4 = lignes.find(li => li.dataset.no === "4");
  if (!l4 || !/410/.test(l4.textContent) || !/429/.test(l4.textContent) || /640|346/.test(l4.textContent) || ![...l4.querySelectorAll("a")].every(a => /noopener/.test(a.rel) && /nofollow/.test(a.rel))) ko.push("calculateur : citerne 500 L = 410 et 429 DT");
  const ch = (nom, v) => { const i = d.querySelector(`#ci-form input[name="${nom}"][value="${v}"]`); i.checked = true; i.dispatchEvent(new w.Event("change", { bubbles: true })); };
  ch("coupure", "heures"); const s300 = (d.querySelector('#ci-sortie li[data-no="4"]')?.textContent || "").replace(/ /g, " ");
  if (!/346,501/.test(s300) || !/350 L 350/.test(s300)) ko.push("calculateur : 300 L = 346,501 DT + 350 L : " + s300.slice(0, 160));
  ch("coupure", "jour"); ch("sdb", "2"); const s075 = d.querySelector('#ci-sortie li[data-no="8"]')?.textContent || "";
  if (!/450/.test(s075)) ko.push("calculateur : 0,75 CV = 450 DT");
  check(`citerne, où acheter CHAQUE pièce : 14 pièces avec nom français + arabe (dialecte) et boutiques = données d'assets/citerne.js (liens noopener nofollow, prix) dans les 21 langues, « Où acheter ? » = mêmes prix, calculateur (500 L, 300 L, 0,75 CV) ${ko.slice(0, 4).join(" | ")}`, !ko.length);
}
// ---- RÈGLE d'Ahmed : « la page Comment fonctionne le site doit être mise à jour chaque fois qu'on modifie le site »
//      (25/10/2026, règle commune § 44) : chaque fonction visible du site (repère dans le code ou les pages) doit être
//      expliquée dans a-propos/ ; nouvelle fonction = une ligne ici + son explication dans tools/gabarits/a-propos.html (21 langues)
{
  const ap = lire("a-propos/index.html"), acc = lire("index.html"), pg = lire("assets/page.js"), pe = lire("assets/points-eau.js");
  const ex = c => existsSync(join(root, c));
  const FONCTIONS = [
    ["à quoi sert le site", true, /À quoi sert le site \?/],
    ["avertissement « Eau non contrôlée »", /pe-avert/.test(acc), /Eau non contrôlée : l'avertissement en haut de la carte/],
    ["carte des points d'eau", /id="pe-carte"/.test(acc), /Carte : les points d'eau de Tunisie/],
    ["filtres par type", /pe-filtres/.test(acc), /Filtres : source, fontaine, robinet public, majel ou puits/],
    ["Autour de moi", /id="pe-autour"/.test(acc), /« Autour de moi » : les 5 points d'eau les plus proches/],
    ["le monde entier sur la carte", /data-monde-vue|id="pe-monde"/.test(acc), /Le monde entier : cherchez une ville du monde/],
    ["lien Google Maps", /id="pe-google"/.test(acc), /« Chercher aussi sur Google Maps »/],
    ["signaler un point d'eau", /id="pe-sig-ouvrir"/.test(acc), /Signaler un point d'eau : ajoutez une source/],
    ["« C'est vrai » / « N'existe plus »", /data-ok=/.test(pe) && /data-ko=/.test(pe), /« N'existe plus » : confirmez un point d'eau/],
    ["majels de Djerba (AJEM)", /pe-credit-ajem/.test(acc), /Majels de Djerba : leur nom, leur état/],
    ["les points d'eau en chiffres", /<!--chiffres-->/.test(acc), /Les points d'eau en chiffres : sous la carte, le nombre de points d'eau en Tunisie par type, par source et par gouvernorat/],
    ["page Majels et puits", ex("majels-et-puits/index.html"), /Page « Majels et puits en Tunisie »/],
    ["page Une citerne d'eau à la maison", ex("citerne/index.html"), /Page « Une citerne d'eau à la maison » : quand l'eau est coupée/],
    ["image simple « Comment ça marche ? » (page citerne)", /id="en-image"/.test(lire("citerne/index.html")), /Image simple « Comment ça marche \? » \(page citerne\)/],
    ["où acheter chaque pièce, nom français et arabe (page citerne)", /class="ci-mag"/.test(lire("citerne/index.html")), /Page citerne, pour chaque pièce : son nom en français et en arabe/],
    ["calculateur « Que faut-il acheter ? » (page citerne)", /id="ci-form"/.test(lire("citerne/index.html")), /Calculateur « Que faut-il acheter \? » \(page citerne\)/],
    ["page Le Coran et l'eau", ex("coran-et-eau/index.html"), /Page « Le Coran et l'eau »/],
    ["liens vers nos sites proches", /prix-eau\.clicvia\.com/.test(acc) && /mosquees\.clicvia\.com/.test(acc), /Nos sites proches : Prix des Eaux de Tunisie/],
    ["21 langues", /langues-bouton/.test(pg), /21 langues : le bouton de langue/],
    ["bouton Partager", /class="partager"/.test(pg), /Partager : le bouton de l'en-tête/],
    ["installation sur le téléphone / hors connexion", ex("manifest.webmanifest") && ex("sw.js"), /écran d'accueil[^<]*sans connexion/],
    ["vidéo de présentation", ex("video/index.html"), /Vidéo de présentation :/],
    ["Votre avis", /id="avis-form"/.test(acc), /Votre avis : une remarque ou une erreur/],
    ["d'où viennent les points", true, /D'où viennent les points \?/],
    ["vos données (vie privée)", true, /Vos données/],
    ["mises à jour automatiques", true, /Mises à jour automatiques/],
    ["site indépendant", true, /Un site indépendant/]];
  const manque = FONCTIONS.filter(([, sur, re]) => sur && !re.test(ap)).map(([n]) => n);
  check(`page « Comment fonctionne le site ? » à jour : chaque fonction du site y est expliquée (${FONCTIONS.length} fonctions)` + (manque.length ? " — manque : " + manque.join(", ") : ""),
    manque.length === 0);
  const titre = l => ((lire(`${l}a-propos/index.html`).match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
  const sansTrad = AUTRES.filter(l => !existsSync(join(root, l, "a-propos/index.html")) || !titre(l + "/") || titre(l + "/") === titre(""));
  check(`page « Comment fonctionne le site ? » : titre (h1 + <title>) en français, en arabe « كيف يعمل الموقع؟ », et traduit dans les ${AUTRES.length} autres langues ${sansTrad.join(" ")}`,
    /<title>Comment fonctionne le site \? \|/.test(ap) && /<h1><span data-l="fr">Comment fonctionne le site \?<\/span><span data-l="ar">كيف يعمل الموقع؟<\/span>/.test(ap) && !sansTrad.length);
  check("lien « Comment fonctionne le site ? » sur l'accueil (sous le titre) et dans le pied de page de toutes les pages",
    /<p class="lien-comment"><a href="a-propos\/"><span data-l="fr">Comment fonctionne le site \?<\/span>/.test(acc)
    && /<a href="\$\{rp\}a-propos\/">\$\{T\("Comment fonctionne le site \?", "كيف يعمل الموقع؟"/.test(pg) && /https:\/\/eau\.clicvia\.com\/a-propos\//.test(lire("sitemap.xml")));
}
// ---- 17/11/2026 (liste des « 20 points » d'Ahmed, règles communes § 55 et § 58) : page 404 commune + liens Confidentialité / Conditions
{
  const h404 = existsSync(join(root, "404.html")) ? lire("404.html") : "", j404 = existsSync(join(root, "404.js")) ? lire("404.js") : "";
  check("page 404 commune à la racine publiée (404.html qui charge /404.js « Recherche de la page »)",
    /<title>Page introuvable — [^<]+<\/title>/.test(h404) && h404.includes('<script src="/404.js"></script>') && j404.includes("Recherche de la page"));
  // chaque sorte de page, dans des langues de chaque sorte (français, arabe, anglais, langue de langues.js, langue de langues_plus)
  const ATTENDU = { fr: ["", "Confidentialité", "Conditions d'utilisation"], ar: ["ar/", "الخصوصية", "شروط الاستعمال"],
    en: ["en/", "Privacy", "Terms of use"], de: ["en/", "Datenschutz", "Nutzungsbedingungen"], zh: ["en/", "隐私", "使用条款"] };
  const ko = [];
  for (const chemin of ["index.html", "majels-et-puits/index.html", "coran-et-eau/index.html", "a-propos/index.html"])
    for (const [l, [pre, conf, cond]] of Object.entries(ATTENDU)) {
      const { d } = await page(chemin, { stockage: {}, lang: l === "fr" ? "" : l });
      const liens = [...d.querySelectorAll("#pied a")];
      const a1 = liens.find(a => a.href === `https://clicvia.com/${pre}confidentialite/`), a2 = liens.find(a => a.href === `https://clicvia.com/${pre}conditions/`);
      if (!a1 || a1.textContent.trim() !== conf || !a2 || a2.textContent.trim() !== cond) ko.push(`${l}/${chemin}`);
    }
  { const { d } = await page("video/index.html", { stockage: {} });
    if (!d.querySelector('#pied a[href$="clicvia.com/confidentialite/"], #pied a[href$="/en/confidentialite/"], #pied a[href$="/ar/confidentialite/"]')
      || !d.querySelector('#pied a[href$="clicvia.com/conditions/"], #pied a[href$="/en/conditions/"], #pied a[href$="/ar/conditions/"]')) ko.push("video/"); }
  check(`liens « Confidentialité » / « Conditions d'utilisation » (clicvia.com, dans la langue de la page) dans le pied de chaque sorte de page ${ko.slice(0, 4).join(" ")}`, !ko.length);
}
// UNE PAGE = UNE SEULE LANGUE, Y COMPRIS LES TEXTES CACHÉS (règle commune § 73, 28-29/11/2026 ; défaut vu en ligne : placeholder
// « Ex. Paris, Istanbul, Le Caire… » et aria-label « Carte des points d'eau » restés en français sur ar/) : sur TOUTES les pages construites,
// <title> (page et dessins SVG), alt, aria-label, title, placeholder et meta (description, og, twitter) : page non arabe = aucune lettre
// arabe (hors élément marqué lang="…" et bouton de langue ; l'ourdou s'écrit en lettres arabes : non lu) ; page arabe = aucune phrase
// française ; et aucune page d'une autre langue ne garde le texte FRANÇAIS d'un texte caché qui a sa traduction (dictionnaires).
{
  const ARABE = /[؀-ۿ]/;
  const PETITS = /^(le|la|les|des|du|de|une|un|pour|avec|sur|dans|ou|et|au|aux|vos|votre|voir|par|est|en)$/i;
  const phraseFr = v => { const t = v.replace(/&[a-z#0-9]+;/gi, " "); if (ARABE.test(t)) return false;
    const m = t.match(/[A-Za-zÀ-ÿ’']{2,}/g) || []; return m.length >= 3 && m.some(w => PETITS.test(w)) && /[a-zàâçéèêëîïôûù]{3}/.test(t); };
  const dec = v => v.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const caches = h => { const out = [], sans = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
    for (const m of sans.matchAll(/<title\b([^>]*)>([^<]*)<\/title>/g)) if (!/\blang="/.test(m[1])) out.push(["title", m[2]]);
    for (const m of sans.matchAll(/<[a-zA-Z][^<>]*>/g)) { const b = m[0];
      if (/\slang="/.test(b) && !/^<html\b/i.test(b)) continue;
      if (/class="[^"]*\b(?:langue-btn|lang-btn|btn-langue|langues?)\b|\shreflang=|data-autre-langue|href="[^"]*(?:(?:^|\/)ar\/|[?&]lang=)/.test(b)) continue;
      for (const a of b.matchAll(/\s(alt|aria-label|title|placeholder)="([^"]*)"/g)) out.push([a[1], dec(a[2])]);
      if (/^<meta\b/.test(b) && /(?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)"/.test(b)) {
        const c = b.match(/\scontent="([^"]*)"/); if (c) out.push(["meta", dec(c[1])]); } }
    return out; };
  const FR = new Set(JSON.parse(lire("tools/langues_plus/_francais.json")).ui);
  const dico = {};
  const tradDe = l => dico[l] ??= (() => { try { const t = lire(`assets/l/${l}.js`); return JSON.parse(t.slice(t.indexOf("= ") + 2).replace(/;\s*$/, "")); } catch (e) { return {}; } })();
  const ko = [], nonTraduits = [];
  for (const p of PAGES) {
    const h = lire(p), lang = (h.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || "";
    if (lang === "ur") continue;
    for (const [k, v0] of caches(h)) {
      const v = v0.replace(/“[^”]*”|«[^»]*»|"[^"]*"/g, " ");
      if (lang === "ar" ? phraseFr(v) : ARABE.test(v)) ko.push(`${p} ${k} « ${v0.slice(0, 50)} »`);
      if (lang !== "fr" && k !== "title" && k !== "meta" && FR.has(v0.trim()) && !/@/.test(v0) && (["ar", "en"].includes(lang) || (tradDe(lang)[v0.trim()] || v0.trim()) !== v0.trim()))
        nonTraduits.push(`${p} ${k} « ${v0.slice(0, 40)} »`);
    }
  }
  check(`§ 73 : textes cachés (title, alt, aria-label, placeholder, meta) dans la langue de chaque page (${PAGES.length} pages) ${ko.slice(0, 3).join(" | ")}`, !ko.length);
  check(`§ 73 : aucun texte caché resté en français sur une page d'une autre langue ${nonTraduits.slice(0, 3).join(" | ")}`, !nonTraduits.length);
}
// DESIGN.1 (§ 77, 05/12/2026, même règle que voiture.clicvia.com) : liens du pied à 44 px, rangée qui défile estompée au bout
{
  const st = lire("assets/style.css"), pj = lire("assets/page.js");
  check("DESIGN.1 : liens du pied de page à 44 px à toucher", /footer nav a\{min-height:44px/.test(st));
  check("DESIGN.1 : rangée qui défile estompée au bout (aussi de droite à gauche)", /\.deborde-fin\{[^}]*mask-image/.test(st) && /\[dir="rtl"\] \.deborde-fin/.test(st));
  check("DESIGN.1 : le menu du haut reçoit « deborde-fin » tant qu'il reste à voir (page.js)", /var SEL = "\.menu \.wrap"/.test(pj) && /classList\.toggle\("deborde-fin"/.test(pj));
}

// LANGUES.LIENS (10/12/2026, cause vue sur Documents : Bing montrait la page d'une autre langue ; il ne prend hreflang du <head> que comme
// indice faible et le seul menu de langue était fabriqué par assets/page.js) : dans le HTML SERVI (sans script), chaque page proposée à
// Google a un vrai lien <a href hreflang rel="alternate"> vers CHACUNE des autres versions de son <head> (menu .langues-pied, avant le
// pied de page), <meta http-equiv="content-language"> = <html lang>, un titre <= 60 caractères (70 en arabe / ourdou) sans « … », une
// description de 40 à 155 caractères ; le plan du site donne pour chaque adresse les mêmes liens de langue (xhtml:link) que son <head>.
{
  const att = b => Object.fromEntries([...b.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1].toLowerCase(), m[2]]));
  const dec = s => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const alternes = h => { const tete = h.split("</head>")[0], a = {};
    for (const m of tete.matchAll(/<link\b[^>]*>/g)) { const x = att(m[0]); if (x.rel === "alternate" && x.hreflang) a[x.hreflang] = x.href; }
    return a; };
  const ko = [], koPlan = [];
  let vues = 0;
  for (const p of PAGES) {
    if (/^(?:[a-z]{2}\/)?(?:video|404)\//.test(p)) continue;
    const h = lire(p);
    if (/<meta name="robots" content="[^"]*noindex/.test(h)) continue;
    vues++;
    const url = BASE + p.replace(/index\.html$/, ""), lang = (h.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || "";
    const tete = h.split("</head>")[0], corps = h.replace(/<(script|template|noscript)\b[\s\S]*?<\/\1>/g, "");
    const cl = (tete.match(/<meta http-equiv="content-language" content="([^"]*)">/) || [])[1];
    if (cl !== lang) ko.push(`${p} content-language « ${cl} » (lang ${lang})`);
    const liens = [...corps.matchAll(/<a\b[^>]*>/g)].map(m => att(m[0])).filter(a => a.href);
    for (const [L, u] of Object.entries(alternes(h))) {
      if (L === "x-default" || u === url) continue;
      if (!liens.some(a => a.hreflang === L && a.rel === "alternate" && new URL(a.href, url).href === u)) ko.push(`${p} sans lien <a hreflang="${L}"> vers ${u}`);
    }
    const titre = dec((tete.match(/<title>([^<]*)<\/title>/) || [])[1] || "").trim(), maxi = ["ar", "ur"].includes(lang) ? 70 : 60;
    if (!titre || titre.length > maxi || /…|\.\.\./.test(titre)) ko.push(`${p} titre ${titre.length} « ${titre} »`);
    const desc = dec((tete.match(/<meta name="description" content="([^"]*)">/) || [])[1] || "").trim();
    if (desc.length < 40 || desc.length > 155) ko.push(`${p} description ${desc.length}`);
  }
  const plan = lire("sitemap.xml"), blocs = [...plan.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
  for (const b of blocs) {
    const loc = b.match(/<loc>([^<]*)<\/loc>/)[1];
    if (/\/video\//.test(loc)) continue;
    const f = loc.slice(BASE.length) + "index.html";
    if (!existsSync(join(root, f))) { koPlan.push(loc + " sans page"); continue; }
    const voulu = Object.entries(alternes(lire(f))).map(([L, u]) => `${L} ${u}`).sort().join("|");
    const dans = [...b.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map(m => `${m[1]} ${m[2]}`).sort().join("|");
    if (!voulu || dans !== voulu) koPlan.push(loc);
  }
  check(`LANGUES.LIENS : ${vues} pages proposées à Google, chacune avec un lien <a hreflang> lisible sans script vers chaque autre version, content-language, titre <= 60 (70 ar/ur) sans « … », description 40-155 ${ko.slice(0, 4).join(" | ")}${ko.length > 4 ? " … (" + ko.length + ")" : ""}`,
    vues > 0 && !ko.length);
  check(`LANGUES.LIENS : plan du site avec xmlns:xhtml et, pour chaque adresse, les mêmes liens de langue (xhtml:link) que son <head> ${koPlan.slice(0, 4).join(" | ")}`,
    /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(plan) && blocs.length > 20 && !koPlan.length);
  check("LANGUES.LIENS : menu des langues à 44 px à toucher (assets/style.css)", /\.langues-pied a\{[^}]*min-height:44px/.test(lire("assets/style.css")));
}
// § 73 (16/12/2026, robot liens-sites de projets-ahmed) : un lien vers un AUTRE de nos sites = même langue que la page
// (Documents : arabe à la racine, français sous /fr/ ; les autres : arabe sous /ar/ ; annuaires : accueil, gouvernorats, métiers seulement)
{
  const ICI73 = "eau.clicvia.com";
  const AR_SOUS_AR = new Set(["clicvia.com", "immobilier.clicvia.com", "prix-eau.clicvia.com", "hygiene.clicvia.com", "concours.clicvia.com",
    "appels-offres.clicvia.com", "tendances.clicvia.com", "code.clicvia.com", "outils.clicvia.com", "voiture.clicvia.com", "comptes.clicvia.com", "eau.clicvia.com"]);
  const ANNU = new Set(["pros.clicvia.com", "auto-ecoles.clicvia.com", "avocats.clicvia.com", "comptables.clicvia.com", "mariage.clicvia.com", "entreprises.clicvia.com"]);
  const malLangue = (href, l, ici) => {
    let u; try { u = new URL(href); } catch (e) { return false; }
    if (u.host === ici || u.search) return false;
    const p = u.pathname, a = p.startsWith("/ar/"), f = p.startsWith("/fr/");
    if (u.host === "documents.clicvia.com") return l === "ar" ? f : !f;
    if (AR_SOUS_AR.has(u.host) || (ANNU.has(u.host) && /^\/(?:ar\/)?(?:(?:gouvernorat|metier|chiffres)\/.*)?$/.test(p))) return l === "ar" ? !a : a;
    return false;
  };
  const mal73 = [];
  (function voir(d) {
    for (const n of readdirSync(join(root, d))) {
      if (["node_modules", ".git", "tools", "donnees", "data"].includes(n)) continue;
      const p = d ? d + "/" + n : n;
      if (statSync(join(root, p)).isDirectory()) voir(p);
      else if (n.endsWith(".html")) {
        const h = readFileSync(join(root, p), "utf8"), l = ((h.match(/<html\b[^>]*\blang="([a-z]{2})/) || [])[1] || "fr");
        if (l !== "fr" && l !== "ar") continue;
        for (const m of h.matchAll(/<a\b[^>]*?\shref="(https:\/\/[^"]+)"/g)) if (malLangue(m[1], l, ICI73)) mal73.push(`${p} -> ${m[1]}`);
      }
    }
  })("");
  check(`§ 73 : liens vers nos autres sites dans la langue de la page (${mal73.length} : ${mal73.slice(0, 3).join(" ; ")})`, !mal73.length);
}

// clicvia-ds (§ 91, lot 4 du 17/12/2026) : design system commun chargé AVANT style.css (même ?v=), <html class="ds">, police hébergée dans le
// site (aucun Google Fonts : pages, CSP, gabarits), préchargement de la police de l'écriture de chaque page, --p = couleur du site, pied signé Clicvia
{ const pagesDs = []; const tour = d => { for (const n of readdirSync(join(root, d))) { const c = d ? d + "/" + n : n;
      if (["node_modules", "tools", "assets", "donnees", ".git", "video"].includes(n)) continue;
      if (statSync(join(root, c)).isDirectory()) tour(c); else if (n === "index.html") pagesDs.push(c); } };
  tour("");
  const sansDs = pagesDs.filter(p => { const h = lire(p); const v = (h.match(/assets\/style\.css\?v=(\w+)/) || [])[1];
    return !/<html [^>]*class="ds"/.test(h) || !new RegExp(`<link rel="stylesheet" href="[^"]*assets/clicvia-ds/clicvia-ds\\.css\\?v=${v}">\\n<link rel="stylesheet" href="[^"]*assets/style\\.css\\?v=${v}">`).test(h)
      || /fonts\.(googleapis|gstatic)\.com/.test(h) || !/font-src 'self'[;"]/.test(h); });
  check(`clicvia-ds (§ 91) : ${pagesDs.length} pages avec <html class="ds">, module avant style.css (même ?v=), aucun Google Fonts, CSP font-src 'self' (${sansDs.length} : ${sansDs.slice(0, 3).join(" ; ")})`,
    pagesDs.length > 20 && !sansDs.length);
  const pre = p => (lire(p).match(/<link rel="preload" href="[^"]*fonts\/([\w-]+)\.woff2" as="font"/) || [])[1] || "aucune";
  check("clicvia-ds (§ 91) : chaque page précharge la police de son écriture (fr Figtree, ar/ur Noto Kufi Arabic, ja aucune)",
    pre("index.html") === "figtree-latin" && pre("ar/index.html") === "noto-kufi-arabic" && pre("ur/index.html") === "noto-kufi-arabic" && pre("ja/index.html") === "aucune");
  check("clicvia-ds (§ 91) : fichiers du module copiés tels quels (clicvia-ds.css + 3 polices) ; aucun Google Fonts dans les gabarits ni le générateur",
    ["clicvia-ds.css", "fonts/figtree-latin.woff2", "fonts/figtree-latin-ext.woff2", "fonts/noto-kufi-arabic.woff2"].every(f => existsSync(join(root, "assets/clicvia-ds", f)))
    && !readdirSync(join(root, "tools/gabarits")).some(f => /fonts\.googleapis/.test(lire("tools/gabarits/" + f))) && !/fonts\.googleapis/.test(lire("tools/construire.py")));
  const stDs = lire("assets/style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  check("clicvia-ds (§ 91) : style.css prend les polices et arrondis du module (aucun Figtree / Noto Kufi écrit, aucun arrondi ≥ 8 px inventé) et définit --p, --p-fonce, --sur-p",
    !/Figtree|"Noto Kufi Arabic"/.test(stDs) && !/border-radius:(?:[89]|\d\d+)px/.test(stDs) && /--p:var\(--\w+\);--p-fonce:var\(--[\w-]+\);--sur-p:var\(--[\w-]+\)/.test(stDs));
  check("clicvia-ds (§ 91) : pied signé Clicvia (.ds-signature) dans le pied de page commun (assets/page.js)", /class="ds-signature" href="https:\/\/clicvia\.com\//.test(lire("assets/page.js")));
}

console.log(`\n${erreurs ? erreurs + " PROBLÈME(S)" : "TOUT PASSE"} (${total} vérifications)`);
process.exit(erreurs ? 1 : 0);
