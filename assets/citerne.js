/* Calculateur « Que faut-il acheter ? » de la page citerne/ (05/12/2026, demande d'Ahmed : « les gens disent combien de salles de bain
   ils ont, la surface, ou la grandeur de la citerne qu'ils ont déjà, et le calcul se fait tout seul »).
   UNE SEULE SOURCE DE VÉRITÉ : l'objet REGLES ci-dessous. Les deux tableaux de la page (« Quelle citerne ? », « Quel surpresseur ? »)
   sont écrits à la main dans tools/gabarits/citerne.html : tools/test_site.mjs vérifie qu'ils donnent EXACTEMENT ce que donnent ces
   règles (changer une règle = changer le tableau, sinon test rouge).
   PRIX : seulement ceux de l'étude « points d'eau Tunisie/etude citerne surpresseur 2026-12-05.md » (projets-ahmed), relevés le
   05/12/2026 ; jamais un prix inventé (pièce sans prix = rien d'écrit, et le total le dit). Textes : T(français, arabe, anglais),
   traduits dans les autres langues par assets/langues.js et tools/langues_plus/ (clé = texte français exact). */
(function () {
  "use strict";
  var REGLES = {
    litresParJour: 100,                                   // par personne, pendant une coupure, en économisant l'eau (guide KSB : 100 à 150 L)
    joursCoupure: { heures: 0.5, jour: 1, jours: 3 },     // « quelques heures » = une demi-journée ; « 2 à 3 jours » = 3 jours
    tailles: [300, 500, 1000],                            // citernes du commerce ; au-delà : plusieurs citernes de 1 000 L reliées
    sdbParSurface: { "moins-80": 1, "80-150": 2, "plus-150": 3 },  // seulement si « je ne sais pas » pour les salles de bain
    nettementMoins: 0.75,                                 // citerne déjà là qui couvre moins de 75 % du besoin : on propose une 2e citerne
    // surpresseur : 1 salle de bain et au plus 1 étage = 0,5 CV ; 2 salles de bain = 0,75 CV ; 3 salles de bain ou plus, ou 2 étages
    // ou plus = 1 CV + réducteur de pression réglé à 3 bar (une 1 CV peut dépasser 4 bar). Source : Sanitech, KSB.
    date: "05/12/2026",
    prix: {                                               // [prix en DT, boutique]
      citerne500: [[515, "Sanitech"]],
      citerne1000: [[712.8, "La Maison du Chauffage"], [1290, "Sanitech"]],
      flotteur: [[30, "Aqua Services"]],
      pompe05: [[175, "Aqua Services"], [269, "Sanitech"]],
      pompe1: [[360, "Aqua Services"], [619, "Sanitech"]],
      press: [[59, "Sanitech"], [60, "Aqua Services"]],
      reducteur: [[49, "Sanitech"]]
    }
  };

  function besoin(personnes, jours) { return personnes * REGLES.litresParJour * jours; }
  // la plus petite citerne qui couvre le besoin : { litres, nombre } (nombre de citernes de 1 000 L au-delà de 1 000 L)
  function citerne(litres) {
    for (var i = 0; i < REGLES.tailles.length; i++) if (REGLES.tailles[i] >= litres) return { litres: REGLES.tailles[i], nombre: 1 };
    var n = Math.ceil(litres / 1000); return { litres: 1000, nombre: n };
  }
  function sallesDeBain(sdb, surface) { return sdb === "?" ? (REGLES.sdbParSurface[surface] || 2) : +sdb; }
  // « 0.5 » | « 0.75 » | « 1 » (1 = avec réducteur de pression)
  function pompe(sdb, etages) { return sdb >= 3 || etages >= 2 ? "1" : sdb === 2 ? "0.75" : "0.5"; }

  function calculer(o) {
    var jours = REGLES.joursCoupure[o.coupure] || 1, b = besoin(o.personnes, jours), sdb = sallesDeBain(o.sdb, o.surface);
    var r = { besoin: b, jours: jours, sdb: sdb, pompe: pompe(sdb, o.etages), acheter: null, existante: null };
    if (o.deja > 0) {
      var tient = o.deja / (o.personnes * REGLES.litresParJour);
      var verdict = o.deja >= b ? "assez" : o.deja < REGLES.nettementMoins * b ? "ajouter" : "juste";
      r.existante = { litres: o.deja, jours: tient, verdict: verdict };
      if (verdict === "ajouter") r.acheter = citerne(b - o.deja);
    } else r.acheter = citerne(b);
    // liste d'achat = numéros du schéma (mêmes numéros que la liste des pièces de la page)
    var p = REGLES.prix, L = [];
    L.push({ no: 1, cle: "arret" }, { no: 2, cle: "clapet" }, { no: 3, cle: "flotteur", prix: p.flotteur });
    if (r.acheter) L.push({ no: 4, cle: "citerne", prix: r.acheter.litres === 500 ? p.citerne500 : r.acheter.litres === 1000 ? p.citerne1000 : null, fois: r.acheter.nombre });
    L.push({ no: 7, cle: "sortie" }, { no: 8, cle: "pompe", prix: r.pompe === "0.5" ? p.pompe05 : r.pompe === "1" ? p.pompe1 : null },
      { no: 9, cle: "press", prix: p.press }, { no: 10, cle: "clapet" });
    if (r.pompe === "1") L.push({ no: 11, cle: "reducteur", prix: p.reducteur });
    L.push({ no: 12, cle: "bypass" }, { no: 13, cle: "prise" });
    var min = 0, max = 0, avecPrix = 0;
    L.forEach(function (x) {
      if (!x.prix || !x.prix.length) return;
      var v = x.prix.map(function (q) { return q[0]; }), f = x.fois || 1;
      min += Math.min.apply(null, v) * f; max += Math.max.apply(null, v) * f; avecPrix++;
    });
    r.pieces = L; r.total = avecPrix ? [Math.round(min * 1000) / 1000, Math.round(max * 1000) / 1000] : null;
    return r;
  }
  window.CITERNE_REGLES = { REGLES: REGLES, besoin: besoin, citerne: citerne, pompe: pompe, sallesDeBain: sallesDeBain, calculer: calculer };

  // ---- affichage ----
  var T = function (fr, ar, en) { return window.T ? window.T(fr, ar, en) : fr; };
  var lang = function () { return document.documentElement.lang || "fr"; };
  function nb(x) {
    if (lang() === "ar") return String(x).replace(".", ",");
    try { return new Intl.NumberFormat(lang() === "fr" ? "fr-FR" : lang(), { maximumFractionDigits: 3 }).format(x); } catch (e) { return String(x); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // un volume ne se coupe jamais en fin de ligne (« 2 × 1 000 L ») : espaces insécables, après la traduction
  function litres(l, n) { return litres0(l, n).replace(/(\d) (\d{3})/g, "$1\u00a0$2").replace(/ (L|لتر|л|升|ลิตร|लीटर|لیٹر)(?=$|\s|[.,)])/g, "\u00a0$1").replace(/ × /g, "\u00a0×\u00a0"); }
  function litres0(l, n) {
    if (n === 2) return T("2 × 1 000 L", "خزّانان من 1000 لتر", "2 × 1,000 L");
    if (n > 2) return T("{n} × 1 000 L", "{n} خزّانات من 1000 لتر", "{n} × 1,000 L").replace("{n}", n);
    if (l === 300) return T("300 L", "300 لتر", "300 L");
    if (l === 500) return T("500 L", "500 لتر", "500 L");
    if (l === 1000) return T("1 000 L", "1000 لتر", "1,000 L");
    return T("2 000 L", "2000 لتر", "2,000 L");
  }
  function cv(p) { return p === "0.5" ? T("0,5 CV", "0,5 حصان", "0.5 HP") : p === "0.75" ? T("0,75 CV", "0,75 حصان", "0.75 HP") : T("1 CV", "1 حصان", "1 HP"); }
  function nom(x, r) {
    switch (x.cle) {
      case "arret": return T("Robinet d'arrêt", "حنفية الغلق", "Stop valve");
      case "clapet": return T("Clapet anti-retour", "صمّام عدم الرجوع", "Non-return valve");
      case "flotteur": return T("Robinet à flotteur 3/4\"", "حنفية بعوّامة 3/4 بوصة", "3/4\" float valve");
      case "citerne": return T("Citerne alimentaire opaque de {c}", "خزّان غذائي معتم سعته {c}", "Opaque food-grade tank, {c}").replace("{c}", litres(r.acheter.litres, r.acheter.nombre));
      case "sortie": return T("Vanne de sortie", "صمّام الخروج", "Outlet valve");
      case "pompe": return T("Surpresseur de {c}", "مضخّة ضغط بقوّة {c}", "Booster pump, {c}").replace("{c}", cv(r.pompe));
      case "press": return T("Press-control", "جهاز التحكّم بالضغط", "Press-control");
      case "reducteur": return T("Réducteur de pression 3 bar", "مخفّض ضغط 3 بار", "3 bar pressure reducer");
      case "bypass": return T("Vanne de by-pass", "صمّام التحويلة", "By-pass valve");
      default: return T("Prise avec terre et disjoncteur 30 mA", "مقبس مؤرَّض وقاطع 30 ملي أمبير", "Earthed socket and 30 mA breaker");
    }
  }
  function lirePage(f) {
    var v = function (n) { var c = f.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ""; };
    return { sdb: v("sdb") || "1", surface: v("surface") || "80-150", etages: +(v("etages") || 0), personnes: +(f.elements.pers.value || 4),
      deja: +(v("deja") || 0), coupure: v("coupure") || "jour" };
  }
  function afficher(r) {
    var h = [];
    if (r.existante) {
      var j = Math.floor(r.existante.jours * 10) / 10;
      h.push("<p>" + esc((j < 2 ? T("Votre citerne tient environ {n} jour.", "يكفي خزّانك نحو {n} يوم.", "Your tank lasts about {n} day.")
        : T("Votre citerne tient environ {n} jours.", "يكفي خزّانك نحو {n} أيام.", "Your tank lasts about {n} days.")).replace("{n}", nb(j))) + "</p>");
      h.push("<p class=\"ci-verdict\">" + esc(r.existante.verdict === "assez" ? T("C'est assez pour vos coupures habituelles : pas de citerne à acheter.", "هذا كافٍ لانقطاعاتك المعتادة: لا حاجة إلى شراء خزّان.", "That is enough for your usual water cuts: no tank to buy.")
        : r.existante.verdict === "juste" ? T("C'est un peu juste : en économisant l'eau, elle suffit souvent. Pas de citerne à acheter.", "هذا قليل بعض الشيء: مع الاقتصاد في الماء يكفي غالبًا. لا حاجة إلى شراء خزّان.", "That is a little short: if you save water, it is often enough. No tank to buy.")
        : T("C'est nettement moins que vos coupures habituelles : ajoutez une 2e citerne de {c}.", "هذا أقلّ بكثير من انقطاعاتك المعتادة: أضف خزّانًا ثانيًا سعته {c}.", "That is clearly less than your usual water cuts: add a second tank of {c}.").replace("{c}", litres(r.acheter.litres, r.acheter.nombre))) + "</p>");
    } else {
      h.push("<p class=\"ci-cle\">" + esc(T("Citerne conseillée :", "الخزّان المقترح:", "Recommended tank:")) + " <b>" + esc(litres(r.acheter.litres, r.acheter.nombre)) + "</b></p>");
    }
    h.push("<p class=\"aide\">" + esc(T("Besoin pendant une coupure : environ {n} L (100 L par personne et par jour).", "الحاجة أثناء الانقطاع: نحو {n} لتر (100 لتر للشخص في اليوم).", "Need during a water cut: about {n} L (100 L per person per day).").replace("{n}", nb(r.besoin))) + "</p>");
    h.push("<p class=\"ci-cle\">" + esc(T("Surpresseur conseillé :", "مضخّة الضغط المقترحة:", "Recommended booster pump:")) + " <b>" + esc(cv(r.pompe)) + "</b></p>");
    h.push("<p class=\"aide\">" + esc(r.pompe === "0.5" ? T("1 salle de bain, au plus 1 étage : environ 370 W, jusqu'à environ 40 L/min.", "حمّام واحد، طابق واحد على الأكثر: نحو 370 واط، حتى نحو 40 لترًا في الدقيقة.", "1 bathroom, 1 upper floor at most: about 370 W, up to about 40 L/min.")
      : r.pompe === "0.75" ? T("2 salles de bain : environ 550 W.", "حمّامان: نحو 550 واط.", "2 bathrooms: about 550 W.")
      : T("3 salles de bain ou plus, ou 2 étages ou plus : environ 750 W, jusqu'à environ 90 L/min, avec un réducteur de pression réglé à 3 bar.", "3 حمّامات أو أكثر، أو طابقان أو أكثر: نحو 750 واط، حتى نحو 90 لترًا في الدقيقة، مع مخفّض ضغط مضبوط على 3 بار.", "3 or more bathrooms, or 2 or more upper floors: about 750 W, up to about 90 L/min, with a pressure reducer set to 3 bar.")) + "</p>");
    h.push("<ol class=\"ci-achats\">" + r.pieces.map(function (x) {
      var px = "";
      if (x.prix && x.prix.length) {
        px = x.prix.map(function (q) {
          // nom de la boutique isolé (<bdi>) : en arabe, les mots latins ne mélangent plus l'ordre de la phrase
          return "<bdi>" + esc(T("{n} DT chez {b}", "{n} د.ت عند {b}", "{n} DT at {b}").replace("{n}", nb(q[0]))).replace("{b}", "<bdi>" + esc(q[1]) + "</bdi>") + "</bdi>"; }).join(" · ");
        if ((x.fois || 1) > 1) px += " " + esc(T("(prix d'une citerne)", "(سعر الخزّان الواحد)", "(price of one tank)"));
        px = "<span class=\"ci-prix\">" + esc(T("Prix vus le 05/12/2026 :", "أسعار مسجّلة يوم 05/12/2026:", "Prices seen on 5 Dec 2026:")) + " " + px + "</span>";
      }
      return "<li data-no=\"" + x.no + "\"><span class=\"ci-no\">" + x.no + "</span><span>" + esc(nom(x, r)) + px + "</span></li>";
    }).join("") + "</ol>");
    if (r.total) h.push("<p class=\"ci-total\">" + esc((r.total[0] === r.total[1] ? T("Total indicatif des pièces qui ont un prix : environ {a} DT.", "المجموع التقريبي للقطع التي لها سعر: نحو {a} د.ت.", "Rough total for the parts with a price: about {a} DT.")
      : T("Total indicatif des pièces qui ont un prix : de {a} à {b} DT.", "المجموع التقريبي للقطع التي لها سعر: من {a} إلى {b} د.ت.", "Rough total for the parts with a price: {a} to {b} DT.")).replace("{a}", nb(r.total[0])).replace("{b}", nb(r.total[1]))) + "</p>");
    h.push("<p class=\"aide\">" + esc(T("Non compté : tuyaux, raccords, pièces sans prix et main-d'œuvre.", "غير محسوب: الأنابيب والوصلات والقطع دون سعر واليد العاملة.", "Not counted: pipes, fittings, parts without a price and labour.")) + "</p>");
    h.push("<p class=\"ci-plombier\">" + esc(T("Indications générales : faites vérifier par un plombier.", "إرشادات عامّة: اطلب من سبّاك أن يتحقّق منها.", "General guidance: have a plumber check it.")) + "</p>");
    return h.join("");
  }
  function maj() {
    var f = document.getElementById("ci-form"), out = document.getElementById("ci-sortie");
    if (!f || !out) return;
    var o = lirePage(f), r = calculer(o);
    var qs = document.getElementById("ci-q-surface"); if (qs) qs.hidden = o.sdb !== "?";
    out.innerHTML = afficher(r);
    // le schéma met en valeur les numéros de la liste d'achat
    var nos = r.pieces.map(function (x) { return String(x.no); });
    document.querySelectorAll(".ci-svg g.num").forEach(function (g) { g.classList.toggle("dans-liste", nos.indexOf(g.textContent.trim()) >= 0); });
  }
  function demarrer() {
    var f = document.getElementById("ci-form"); if (!f) return;
    f.addEventListener("change", maj); f.addEventListener("input", maj);
    f.addEventListener("submit", function (e) { e.preventDefault(); maj(); });
    maj();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
