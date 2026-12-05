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
    // OÙ ACHETER CHAQUE PIÈCE (fiches produits lues le 05/12/2026, étude « etude citerne surpresseur 2026-12-05.md », section « Où acheter CHAQUE pièce ») :
    // fr / ar = nom à dire au quincaillier (dial = mot du dialecte) ; offres : b boutique, u lien, p prix en DT (ou {taille: prix}), q précision,
    // r hors stock ce jour-là (jamais compté dans le total s'il y a un autre prix), c sur commande ; somme = pièces achetées ensemble ;
    // horsTotal = jamais dans le total (longueur selon la maison). La liste des pièces et « Où acheter ? » de la page doivent dire la même chose (test).
    pieces: {"vanne": {"fr": "Vanne 3/4\"", "ar": "محبس كروي 3/4", "dial": "فانة", "offres": [{"b": "Bricodari", "u": "https://bricodari.tn/produit/vanne-spherique-passage-integral/", "p": 21}, {"b": "La Maison du Chauffage", "u": "https://www.lamaisonduchauffage.com/produit/773111/", "p": 13.876}]}, "clapet": {"fr": "Clapet anti-retour 3/4\"", "ar": "صمام عدم الرجوع", "dial": "كلابي", "offres": [{"b": "Bricodari", "u": "https://bricodari.tn/produit/clapet-anti-retour/", "p": 30}, {"b": "Bricola", "u": "https://bricola.tn/clapets-et-crepines/41590-clapet-anti-retour-2027-fdh-1816020002.html", "p": 19.45, "r": 1}]}, "flotteur": {"fr": "Robinet à flotteur 3/4\"", "ar": "عوامة خزان الماء 20/27", "dial": "فلوتور", "offres": [{"b": "Sanitech", "u": "https://sanitech.com.tn/fr/products/robinet-flotteur-citerne-20-27-ejim", "p": 19.9}, {"b": "Aqua Services", "u": "https://www.aquaservices-tn.com", "p": 30}]}, "citerne": {"fr": "Citerne alimentaire", "ar": "خزان مياه", "dial": "ستيرنة", "offres": [{"b": "Bricodari", "u": "https://bricodari.tn/produit/citerne-deau-triple-couche/", "p": {"350": 350, "500": 410, "1000": 640}}, {"b": "Sanitech", "u": "https://sanitech.com.tn/fr/products/citerne-verticale-rotosat", "p": {"350": 359, "500": 429, "1000": 659}, "c": 1}, {"b": "La Maison du Chauffage", "u": "https://www.lamaisonduchauffage.com/produit/citerne-a-eau-potable-horizontale-12-couches-300-l/", "p": {"300": 346.501}}]}, "tropplein": {"fr": "Trop-plein", "ar": "أنبوب الفائض", "dial": "", "montage": 1, "offres": []}, "pompe": {"fr": "Surpresseur", "ar": "مضخة رفع الضغط", "dial": "بومبة", "offres": [{"b": "Bricodari", "u": "https://bricodari.tn/produit/pompe-leo-fpm37-0-5cv/", "p": {"0.5": 350, "0.75": 450, "1": 490}}, {"b": "Sanitech", "u": "https://sanitech.com.tn", "p": {"0.5": 269, "1": 619}, "r": {"0.5": 1}}]}, "press": {"fr": "Press-control", "ar": "جهاز التحكّم في الضغط", "dial": "براس كونترول", "offres": [{"b": "Sanitech", "u": "https://sanitech.com.tn/fr/products/press-control-electronique-ds-k1", "p": 59}, {"b": "Aqua Services", "u": "https://www.aquaservices-tn.com/boutique/press-contr%C3%B4le-ds", "p": 75}]}, "ballon": {"fr": "Pressostat + ballon 24 L", "ar": "مفتاح الضغط + خزان ضغط 24 لتر", "dial": "بريسوستا، بالون", "offres": [{"b": "Bricodari", "u": "https://bricodari.tn/produit/vase-d-expansion-sanitaire-24l/", "p": 140, "q": "24 L"}, {"b": "Sanitech", "u": "https://sanitech.com.tn", "p": 69, "q": "24 L", "r": 1}]}, "reducteur": {"fr": "Réducteur de pression 3/4\"", "ar": "مخفض ضغط", "dial": "ريديكتور", "offres": [{"b": "Sanitech", "u": "https://sanitech.com.tn/fr/products/reducteur-de-pression-3-4-itap-360", "p": 49}]}, "prise": {"fr": "Disjoncteur différentiel 30 mA + prise avec terre", "ar": "قاطع تفاضلي 30 مللي أمبير + مقبس بالأرضي", "dial": "ديجونكتور، بريز بالتيرا", "somme": 1, "offres": [{"b": "Bricola", "u": "https://bricola.tn/disjoncteur-differentiel/37609-disjoncteur-differentiel-216-30ma-siame-0604050027.html", "p": 84.9, "q": "2×16 A 30 mA"}, {"b": "Bricola", "u": "https://bricola.tn/prises/43130-prise-2pt-etanch-opal-bl-7536-alpha-0602020193.html", "p": 6.1, "q": "2P+T"}]}, "tuyaux": {"fr": "Tuyaux PPR 25/32 + raccords", "ar": "أنابيب PPR + وصلات", "dial": "تيو، ركور", "horsTotal": 1, "offres": [{"b": "La Maison du Chauffage", "u": "https://www.lamaisonduchauffage.com", "p": 4.113, "q": "D25, 4 m"}, {"b": "La Maison du Chauffage", "u": "https://www.lamaisonduchauffage.com", "p": 5.463, "q": "D32, 4 m"}, {"b": "La Maison du Chauffage", "u": "https://www.lamaisonduchauffage.com", "p": 1.029, "q": "D25"}]}},
    numeros: {"1": "vanne", "2": "clapet", "3": "flotteur", "4": "citerne", "5": "tropplein", "6": "vanne", "7": "vanne", "8": "pompe", "9": "press", "10": "clapet", "11": "reducteur", "12": "vanne", "13": "prise", "14": "tuyaux"}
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

  // offres d'une pièce pour une taille (citerne : litres ; surpresseur : « 0.5 » | « 0.75 » | « 1 ») ; citerne de 300 L : aussi les 350 L
  function offres(cle, taille) {
    var P = REGLES.pieces[cle], out = [];
    (P ? P.offres : []).forEach(function (o) {
      var p = o.p, q = o.q || "", r = !!o.r && o.r === 1;
      if (typeof p === "object") {
        var t = taille;
        if (p[t] === undefined && cle === "citerne" && t === "300" && p["350"] !== undefined) { t = "350"; q = "350 L"; }
        if (p[t] === undefined) return;
        r = !!o.r && (o.r === 1 || !!o.r[t]); p = p[t];
      }
      out.push({ b: o.b, u: o.u, p: p, q: q, r: r, c: !!o.c });
    });
    return out;
  }
  // [min, max] du prix d'une pièce (hors stock pas compté s'il y a un autre prix ; « somme » = pièces achetées ensemble) ; null si pas de prix
  function prixPiece(cle, of) {
    var P = REGLES.pieces[cle]; if (!P || P.horsTotal || !of.length) return null;
    var dispo = of.filter(function (o) { return !o.r; }); if (!dispo.length) dispo = of;
    var v = dispo.map(function (o) { return o.p; });
    if (P.somme) { var t = v.reduce(function (a, b) { return a + b; }, 0); return [t, t]; }
    return [Math.min.apply(null, v), Math.max.apply(null, v)];
  }

  function calculer(o) {
    var jours = REGLES.joursCoupure[o.coupure] || 1, b = besoin(o.personnes, jours), sdb = sallesDeBain(o.sdb, o.surface);
    var r = { besoin: b, jours: jours, sdb: sdb, pompe: pompe(sdb, o.etages), acheter: null, existante: null };
    if (o.deja > 0) {
      var tient = o.deja / (o.personnes * REGLES.litresParJour);
      var verdict = o.deja >= b ? "assez" : o.deja < REGLES.nettementMoins * b ? "ajouter" : "juste";
      r.existante = { litres: o.deja, jours: tient, verdict: verdict };
      if (verdict === "ajouter") r.acheter = citerne(b - o.deja);
    } else r.acheter = citerne(b);
    // liste d'achat = numéros du schéma (mêmes numéros que la liste des pièces de la page) ; 14 = tuyaux (pas sur le schéma, jamais dans le total)
    var L = [];
    function ajoute(no, cle, ex) {
      var x = { no: no, cle: cle, piece: REGLES.numeros[no] }; for (var k in (ex || {})) x[k] = ex[k];
      x.offres = offres(x.piece, x.taille); L.push(x);
    }
    ajoute(1, "arret"); ajoute(2, "clapet"); ajoute(3, "flotteur");
    if (r.acheter) ajoute(4, "citerne", { taille: String(r.acheter.litres), fois: r.acheter.nombre });
    ajoute(7, "sortie"); ajoute(8, "pompe", { taille: r.pompe }); ajoute(9, "press"); ajoute(10, "clapet");
    if (r.pompe === "1") ajoute(11, "reducteur");
    ajoute(12, "bypass"); ajoute(13, "prise"); ajoute(14, "tuyaux");
    var min = 0, max = 0, avecPrix = 0;
    L.forEach(function (x) {
      var f = prixPiece(x.piece, x.offres); if (!f) return;
      min += f[0] * (x.fois || 1); max += f[1] * (x.fois || 1); avecPrix++;
    });
    r.pieces = L; r.total = avecPrix ? [Math.round(min * 1000) / 1000, Math.round(max * 1000) / 1000] : null;
    return r;
  }
  window.CITERNE_REGLES = { REGLES: REGLES, offres: offres, prixPiece: prixPiece, besoin: besoin, citerne: citerne, pompe: pompe, sallesDeBain: sallesDeBain, calculer: calculer };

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
      case "tuyaux": return T("Tuyaux PPR 25/32 + raccords", "أنابيب PPR ‏25/32 + وصلات", "PPR pipes 25/32 + fittings");
      default: return T("Prise avec terre et disjoncteur 30 mA", "مقبس مؤرَّض وقاطع 30 ملي أمبير", "Earthed socket and 30 mA breaker");
    }
  }
  // nom à dire au quincaillier (français ET arabe, sur toutes les versions de la page) + boutiques avec lien et prix vus le 05/12/2026
  function magasin(x) {
    var P = REGLES.pieces[x.piece], h = "";
    if (!P) return "";
    h += "<span class=\"ci-noms\">" + esc(T("Au magasin :", "في المتجر:", "At the shop:")) + " <bdi lang=\"fr\" dir=\"ltr\">" + esc(P.fr) + "</bdi> <bdi lang=\"ar\" dir=\"rtl\">"
      + esc(P.ar + (P.dial ? " (" + P.dial + ")" : "")) + "</bdi></span>";
    if (x.offres && x.offres.length) {
      var px = x.offres.map(function (o) {
        return "<bdi><a href=\"" + esc(o.u) + "\" target=\"_blank\" rel=\"noopener nofollow\">" + esc(o.b) + "</a> " + (o.q ? esc(o.q) + " " : "") + esc(nb(o.p)) + "\u00a0" + esc(T("DT", "د.ت", "DT"))
          + (o.r ? " (" + esc(T("hors stock ce jour-là", "غير متوفّر في ذلك اليوم", "out of stock that day")) + ")" : "")
          + (o.c ? " (" + esc(T("sur commande", "حسب الطلب", "to order")) + ")" : "") + "</bdi>";
      }).join(" · ");
      if ((x.fois || 1) > 1) px += " " + esc(T("(prix d'une citerne)", "(سعر الخزّان الواحد)", "(price of one tank)"));
      h += "<span class=\"ci-prix\">" + esc(T("Prix vus le 05/12/2026 :", "أسعار مسجّلة يوم 05/12/2026:", "Prices seen on 5 Dec 2026:")) + " " + px + "</span>";
    }
    return h;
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
      return "<li data-no=\"" + x.no + "\"><span class=\"ci-no\">" + x.no + "</span><span>" + esc(nom(x, r)) + magasin(x) + "</span></li>";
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
