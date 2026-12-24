{
const CLE = "bangaphar-demo-v1", $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const e = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const ic = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
window.S = null;
try { S = JSON.parse(localStorage.getItem(CLE)); } catch {}
if (S?.v !== 1) S = donneesExemple();
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };

/* Formats et calculs, partagés avec exports.js */
const mille = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " ");
const enFC = n => mille(n) + " FC", enUSD = n => (n / S.reg.taux).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, " ") + " $";
window.argent = n => S.devise === "FC" ? enFC(n) : enUSD(n);
window.autre = n => S.devise === "FC" ? enUSD(n) : enFC(n);
const deux = n => String(n).padStart(2, "0");
window.dateC = t => { const d = new Date(t); return deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + "/" + d.getFullYear(); };
window.dateH = t => { const d = new Date(t); return dateC(t) + " " + deux(d.getHours()) + ":" + deux(d.getMinutes()); };
window.numero = v => "FAC-" + new Date(v.t).getFullYear() + "-" + String(v.n).padStart(4, "0");
window.ST = { payee: ["Payée", "ok"], credit: ["À crédit", "bas"], annulee: ["Annulée", "ko"] };
window.totaux = v => { const brut = v.items.reduce((s, i) => s + i.q * i.pu, 0), ht = brut - v.rem, tva = Math.round(ht * (v.tva || 0) / 100); return { brut, ht, tva, net: ht + tva, ben: ht - v.items.reduce((s, i) => s + i.q * i.pa, 0) }; };
window.resume = vs => {
  const m = {}; let ca = 0, ben = 0, ht = 0;
  vs.forEach(v => { const t = totaux(v); ca += t.net; ht += t.ht; ben += t.ben; v.items.forEach(i => { const x = m[i.id] ??= { id: i.id, nom: i.nom, q: 0, ca: 0 }; x.q += i.q; x.ca += i.q * i.pu; }); });
  return { ca, ht, ben, nb: vs.length, moy: vs.length ? ca / vs.length : 0, top: Object.values(m).sort((a, b) => b.ca - a.ca) };
};
const reste = p => Math.round((new Date(p.exp + "T00:00") - new Date().setHours(0, 0, 0, 0)) / JOUR);
window.etat = p => { const r = reste(p); return r < 0 ? ["ko", "Périmé"] : p.q <= 0 ? ["ko", "Rupture"] : p.q <= p.min ? ["bas", "Stock bas"] : r <= 90 ? ["bas", "Expire dans " + r + " j"] : ["ok", "En stock"]; };
const past = p => { const [c, t] = etat(p); return `<span class="pastille ${c}">${t}</span>`; };
const vendable = p => p.q > 0 && reste(p) >= 0;
const prod = id => S.prods.find(p => p.id === id);
const valides = () => S.ventes.filter(v => v.st !== "annulee");
const debut = (j = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - j); return +d; };
const entre = (a, b) => valides().filter(v => v.t >= a && v.t < b);
const img = p => `<img src="${e(p?.img || "img/logo.webp")}" alt="" loading="lazy">`;

/* Messages */
window.toast = (txt, annuler) => {
  const t = document.createElement("div"); t.className = "toast"; t.append(txt);
  if (annuler) { const b = document.createElement("button"); b.textContent = "Annuler"; b.onclick = () => { annuler(); t.remove(); }; t.append(b); }
  (dlg.open ? dlg : document.body).append($("#toasts")); $("#toasts").append(t); setTimeout(() => t.remove(), annuler ? 6000 : 3200);
};
const dlg = $("#dlg");
const ouvre = (html, large) => { dlg.className = large ? "larg" : ""; $("#dlgc").innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
dlg.addEventListener("click", ev => ev.target === dlg && dlg.close());

/* Vues */
const VUES = { tableau: "Tableau de bord", medicaments: "Médicaments", caisse: "Caisse", factures: "Factures", rapports: "Rapports", parametres: "Paramètres" };
const COURT = { tableau: "Accueil", medicaments: "Stock", parametres: "Réglages" }, GROUPES = { tableau: "Menu", factures: "Finance", parametres: "Outils" };
$("#nav").innerHTML = Object.entries(VUES).map(([k, t]) => `${GROUPES[k] ? `<p>${GROUPES[k]}</p>` : ""}<a href="#${k}" title="${t}">${ic(k)}<span>${COURT[k] || t}</span></a>`).join("");
let vue = "tableau", cat = "Tous", tri = "nom", etatF = "", statut = "", periode = 30, pTab = 7, pay = "Espèces", client = { nom: "", tel: "", rem: "", rx: false };
const cherche = () => $("#q").value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const plat = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const court = n => { const x = S.devise === "FC" ? n : n / S.reg.taux; return x >= 1e6 ? (x / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " M" : x >= 1e3 ? Math.round(x / 1e3) + " k" : String(Math.round(x)); };
const barres = (jours, dense) => {
  const d = jours.map(j => ({ ...j, ...resume(entre(j.a, j.b)) })), k = S.devise === "FC" ? 1 : S.reg.taux, haut = Math.max(1, ...d.map(x => x.ca)), pas = [1, 2, 2.5, 4, 5, 10].map(m => m * 10 ** Math.floor(Math.log10(haut / k / 4))).find(p => p * 4 >= haut / k) || haut / k / 4, max = pas * 4 * k;
  return `<div class="graphe"><div class="axe" aria-hidden="true">${[4, 3, 2, 1, 0].map(i => `<span>${court(pas * k * i)}</span>`).join("")}</div><div class="barres ${dense ? "dense" : ""}">${d.map((x, i) => `<button class="${x.ca === haut ? "max" : ""}" aria-label="${x.nom} : ${argent(x.ca)}, bénéfice ${argent(x.ben)}" style="--h:${x.ca / max * 100}%"><i class="v" style="--h:${x.ca / max * 100}%;--n:${i}"></i><i style="--h:${Math.max(0, x.ben) / max * 100}%;--n:${i}"></i><span class="bulle"><em>${x.nom}</em><br>${argent(x.ca)} <em>ventes</em></span></button>`).join("")}</div>
  <div class="jours ${dense ? "dense" : ""}">${d.map((x, i) => `<span>${!dense || i % Math.ceil(d.length / 6) === 0 ? x.court : ""}</span>`).join("")}</div></div>`;
};
const evo = (a, b) => { if (!b) return ""; const p = (a - b) / Math.abs(b) * 100; return `<span class="pastille ${p < 0 ? "ko" : "ok"}">${p < 0 ? "-" : "+"}${Math.abs(p).toFixed(1).replace(".", ",")} %</span>`; };
const AVANT = { 1: "hier", 7: "7 jours avant", 30: "30 jours avant" };
const articles = r => r.top.reduce((s, x) => s + x.q, 0);
const cartes = (n, r, o, large) => { const v = AVANT[n] && o.nb, c = (i, t, x, y, brut, fort) => `<div class="c kpi ${fort || ""}">${ic(i)}${v ? evo(x, y) : "<i></i>"}<span>${t}</span><div><b class="num" data-n="${x}" ${brut ? "data-brut" : ""}>${brut ? x : argent(x)}</b>${v ? `<small>contre ${brut ? y : court(y) + (S.devise === "FC" ? " FC" : " $")}<br>${AVANT[n]}</small>` : ""}</div></div>`;
  return `<div class="kpis ${large ? "x4" : ""}">${c("rapports", "Ventes", r.ca, o.ca, 0, "fort")}${c("factures", "Factures", r.nb, o.nb, 1)}${c("caisse", "Bénéfice", r.ben, o.ben)}${c("medicaments", "Articles vendus", articles(r), articles(o), 1)}</div>`; };
const parCat = r => { const c = {}; r.top.forEach(x => { const k = prod(x.id)?.cat || "Autre"; (c[k] ??= { q: 0, ca: 0 }).q += x.q; c[k].ca += x.ca; }); return c; };
const TONS = ["#0a7a72", "#ff9d1c", "#54b9ae", "#8fd3ca", "#ffd08a"], ENCRE = ["#fff", "#2b1700", "#06302d", "#06302d", "#2b1700"];
function arcs(r, o) { // trois catégories principales, part des articles vendus
  const c = parCat(r), av = parCat(o), tot = articles(r) || 1, l = Object.entries(c).sort((a, b) => b[1].q - a[1].q).slice(0, 3);
  return `<div class="arcs"><svg viewBox="0 0 220 214" role="img" aria-label="${l.map(([n, x]) => n + " " + Math.round(x.q / tot * 100) + " %").join(", ")}">${l.map(([n, x], i) => { const R = 92 - i * 20, L = 2 * Math.PI * R, t = L * .75, p = t * x.q / l[0][1].q * .86; return `<g transform="translate(104 106) rotate(-90) scale(1 -1)"><circle cx="0" cy="0" r="${R}" stroke-linecap="round" stroke-dasharray="${t} ${L}"/><circle class="a" cx="0" cy="0" r="${R}" stroke-linecap="round" stroke-dasharray="${p} ${L}" style="stroke:${TONS[i]};--l:${p}"/></g>`; }).join("")}</svg><div><b class="num" data-n="${tot}" data-brut>${articles(r)}</b><small>articles</small></div></div>
  ${l.map(([n, x], i) => `<div class="cl" style="--k:${TONS[i]}"><i></i><span>${e(n)}</span><b class="num">${x.q}</b>${evo(x.q, av[n]?.q) || "<span></span>"}</div>`).join("")}`;
}
function bulles(vs) {
  const p = {}; vs.forEach(v => { const k = v.st === "credit" ? "À crédit" : v.pay; p[k] = (p[k] || 0) + totaux(v).net; });
  const l = Object.entries(p).sort((a, b) => b[1] - a[1]).slice(0, 5), s = Object.values(p).reduce((a, b) => a + b, 0) || 1; if (!l.length) return `<p class="mut">Aucun paiement sur la période.</p>`;
  const A = [0, 160, 65, 245, 335], r = l.map(x => Math.max(17, 100 * Math.sqrt(x[1] / s))), c = l.map((x, i) => { const d = i ? r[0] + r[i] * .9 : 0, g = A[i] * Math.PI / 180; return [d * Math.cos(g), d * Math.sin(g), r[i]]; });
  const x0 = Math.min(...c.map(k => k[0] - k[2])) - 2, x1 = Math.max(...c.map(k => k[0] + k[2])) + 2, y0 = Math.min(...c.map(k => k[1] - k[2])) - 2, y1 = Math.max(...c.map(k => k[1] + k[2])) + 2;
  return `<div class="bul"><svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" aria-hidden="true">${c.map((k, i) => `<circle cx="${k[0]}" cy="${k[1]}" r="${k[2]}" fill="${TONS[i]}" style="animation-delay:${i * 70}ms"/><text x="${k[0]}" y="${k[1]}" fill="${ENCRE[i]}">${Math.round(l[i][1] / s * 100)} %</text>`).join("")}</svg><div>${l.map(([n, x], i) => `<div class="p">${e(n)}<div class="jauge"><i style="--w:${x / l[0][1] * 100}%;background:${TONS[i]}"></i></div></div>`).join("")}</div></div>`;
}
const jours = n => Array.from({ length: n }, (_, i) => { const a = debut(n - 1 - i), b = debut(n - 2 - i), d = new Date(a); return { a, b, nom: d.toLocaleDateString("fr", { weekday: "long", day: "numeric", month: "long" }), court: n > 7 ? d.getDate() + "/" + (d.getMonth() + 1) : d.toLocaleDateString("fr", { weekday: "short" }).replace(".", "") }; });
const legende = `<div class="leg"><span>Ventes</span><span>Bénéfice</span></div>`;

const R = {
  tableau() {
    const n = pTab, vs = entre(debut(n - 1), Infinity), r = resume(vs), o = resume(entre(debut(2 * n - 1), debut(n - 1))), al = alertes(), t = r.top.slice(0, 5);
    return `<div class="outils"><div class="puces">${[[1, "Aujourd'hui"], [7, "7 jours"], [30, "30 jours"]].map(([k, x]) => `<button class="puce" data-act="ptab" data-v="${k}" aria-pressed="${n === k}">${x}</button>`).join("")}</div><button class="b" data-act="ajout">${ic("plus")}Ajouter un médicament</button></div>
    <div class="tdb"><div class="col g">${cartes(n, r, o)}
      <section class="c" style="--i:2"><div class="tete"><h2>${n === 30 ? "Ventes sur 30 jours" : "Ventes de la semaine"}</h2>${legende}</div>${barres(jours(n === 30 ? 30 : 7), n === 30)}</section></div>
    <div class="col d"><section class="c" style="--i:1"><div class="tete"><h2>Catégories vendues</h2></div>${r.nb ? arcs(r, o) : `<p class="mut">Aucune vente aujourd'hui pour le moment.</p>`}</section>
      <section class="c" style="--i:3"><div class="tete"><h2>Paiements</h2></div>${bulles(vs)}</section></div></div>
    <div class="grille" style="margin-top:16px"><section class="c s7" style="--i:4"><div class="tete"><h2>Les plus vendus</h2><button class="b" data-act="stockxls">${ic("telecharger")}Stock Excel</button></div><div class="liste">${t.map(x => `<div class="li">${img(prod(x.id))}<div><b>${e(x.nom)}</b><div class="jauge"><i style="--w:${x.ca / t[0].ca * 100}%"></i></div></div><span class="num"><b>${argent(x.ca)}</b><small>${x.q} vendus</small></span></div>`).join("") || `<p class="mut">Aucune vente sur la période.</p>`}</div></section>
    <section class="c s5" style="--i:5"><div class="tete"><h2>À surveiller</h2><span class="pastille ko">${al.length}</span></div><div class="liste">${al.slice(0, 5).map(ligneAlerte).join("") || `<p class="mut">Tout est en ordre.</p>`}</div></section></div><p class="exemple">Ventes, prix et stocks d'exemple.</p>`;
  },
  medicaments() {
    return `<div class="outils"><button class="b p" data-act="ajout">${ic("plus")}Ajouter un médicament</button><button class="b" data-act="stockxls">${ic("telecharger")}Excel</button>
      <label class="f"><select id="etatF" aria-label="Filtrer par état"><option value="">Tous les états</option><option value="bas">À surveiller</option><option value="ko">Rupture ou périmé</option></select></label>
      <label class="f"><select id="tri" aria-label="Trier"><option value="nom">Par nom</option><option value="q">Stock le plus bas</option><option value="exp">Péremption proche</option><option value="pv">Prix le plus haut</option></select></label></div>
      <div class="outils">${puces()}</div><div class="prods" id="liste"></div>`;
  },
  caisse() {
    return `<div class="outils">${puces()}</div><div class="caisse"><div class="prods" id="liste"></div><section class="c panier" id="panier" aria-label="Panier"></section></div><button class="b p barre-pan" data-act="ouvrepan"></button>`;
  },
  factures() {
    return `<div class="outils"><div class="puces">${[["", "Toutes"], ["payee", "Payées"], ["credit", "À crédit"], ["annulee", "Annulées"]].map(([k, t]) => `<button class="puce" data-act="statut" data-v="${k}" aria-pressed="${statut === k}">${t}</button>`).join("")}</div><a class="b p" href="#caisse">${ic("plus")}Nouvelle facture</a></div><section class="c" id="liste"></section>`;
  },
  rapports() {
    const vs = entre(debut(periode - 1), Infinity), r = resume(vs), c = {};
    r.top.forEach(x => { const k = prod(x.id)?.cat || "Autre"; c[k] = (c[k] || 0) + x.ca; }); const cs = Object.entries(c).sort((a, b) => b[1] - a[1]);
    return `<div class="outils"><div class="puces">${[[1, "Aujourd'hui"], [7, "7 jours"], [30, "30 jours"], [60, "60 jours"]].map(([n, t]) => `<button class="puce" data-act="periode" data-v="${n}" aria-pressed="${periode === n}">${t}</button>`).join("")}</div>
      <div class="dl"><button class="b x" data-act="rxls">${ic("telecharger")}Rapport Excel</button><button class="b d" data-act="rpdf">${ic("telecharger")}Rapport PDF</button></div></div>
    ${cartes(periode, r, resume(entre(debut(2 * periode - 1), debut(periode - 1))), true)}<div class="grille">
    ${periode > 1 ? `<section class="c s12" style="--i:1"><div class="tete"><h2>Évolution des ventes</h2>${legende}</div>${barres(jours(periode), periode > 7)}</section>` : ""}
    <section class="c s7" style="--i:2"><div class="tete"><h2>Médicaments vendus</h2></div><div class="scroll"><table><thead><tr><th>Médicament</th><th class="num">Quantité</th><th class="num">Montant</th></tr></thead><tbody>${r.top.slice(0, 10).map(x => `<tr><td>${e(x.nom)}</td><td class="num">${x.q}</td><td class="num">${argent(x.ca)}</td></tr>`).join("") || `<tr><td colspan="3" class="mut">Aucune vente sur la période.</td></tr>`}</tbody></table></div></section>
    <section class="c s5" style="--i:3"><div class="tete"><h2>Par catégorie</h2></div><div class="liste">${cs.map(([n, x]) => `<div class="li"><div><b>${e(n)}</b><div class="jauge"><i style="--w:${x / cs[0][1] * 100}%"></i></div></div><span class="num">${argent(x)}</span></div>`).join("")}</div></section></div>`;
  },
  parametres() {
    const r = S.reg, f = (k, t, x = "") => `<label class="f ${x.includes("number") ? "" : "plein"}">${t}<input id="r-${k}" name="${k}" value="${e(r[k])}" ${x}></label>`;
    return `<div class="grille"><form class="c s7" id="freg"><div class="tete"><h2>Informations sur les factures</h2></div><div class="champs">${f("nom", "Nom de la pharmacie", "required")}${f("tel", "Téléphone")}${f("adr", "Adresse", `placeholder="À compléter"`)}${f("rccm", "RCCM", `placeholder="À compléter"`)}${f("taux", "Taux : 1 $ en FC (exemple)", `type="number" min="1" required`)}${f("tva", "TVA (%)", `type="number" min="0" max="100" step="0.1" required`)}${f("msg", "Message en bas de facture")}</div><div class="pied"><button class="b p">Enregistrer</button></div></form>
    <section class="c s5" style="--i:1"><div class="tete"><h2>Démonstration</h2></div><p>Les ajouts et les ventes restent dans ce navigateur. Remettez les données d'exemple avant de montrer la maquette.</p><div class="pied" style="justify-content:flex-start"><button class="b r" data-act="raz">Remettre à zéro</button></div></section>
    <section class="c s12" style="--i:2"><div class="tete"><h2>Crédits photos</h2></div><div class="credits">${CREDITS.map(([f, a, l]) => `<p><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, "_"))}" target="_blank" rel="noopener">${e(f.replace(/\.jpg$/, ""))}</a>, ${e(a)}, ${l}, recadrée</p>`).join("")}</div></section></div>`;
  }
};
const puces = () => `<div class="puces">${["Tous", ...new Set(S.prods.map(p => p.cat))].map(c => `<button class="puce" data-act="cat" data-v="${e(c)}" aria-pressed="${c === cat}">${e(c)}</button>`).join("")}</div>`;
const alertes = () => S.prods.filter(p => etat(p)[0] !== "ok").sort((a, b) => (etat(a)[0] === "ko" ? 0 : 1) - (etat(b)[0] === "ko" ? 0 : 1) || a.q / a.min - b.q / b.min);
const ligneAlerte = p => `<button class="li" data-act="${reste(p) < 0 ? "modif" : "appro"}" data-id="${e(p.id)}">${img(p)}<div><b>${e(p.nom)}</b><small>${p.q} en stock, péremption ${dateC(p.exp + "T00:00")}</small></div>${past(p)}</button>`;

/* Listes filtrées */
const filtre = () => { const q = cherche(); return S.prods.filter(p => (cat === "Tous" || p.cat === cat) && (!q || plat(p.nom + " " + p.forme + " " + p.cat + " " + p.lot).includes(q))); };
const vide = t => `<div class="vide c" style="grid-column:1/-1"><p>${t}</p><button class="b" data-act="efface">Effacer les filtres</button></div>`;
function liste() {
  const z = $("#liste"); if (!z) return;
  if (vue === "medicaments") {
    const l = filtre().filter(p => !etatF || etat(p)[0] === etatF).sort((a, b) => tri === "nom" ? a.nom.localeCompare(b.nom, "fr") : tri === "pv" ? b.pv - a.pv : tri === "q" ? a.q / (a.min || 1) - b.q / (b.min || 1) : a.exp.localeCompare(b.exp));
    z.innerHTML = l.map((p, i) => `<article class="c prod" style="--i:${Math.min(i, 12)}"><div class="photo">${img(p)}${past(p)}${p.rx ? `<span class="pastille rx">Ordonnance</span>` : ""}</div><h3>${e(p.nom)}</h3><small>${e(p.forme)}</small><div class="prix num">${argent(p.pv)}<small>${p.q} en stock</small></div><div class="act"><button class="b t" data-act="appro" data-id="${e(p.id)}">${ic("camion")}Stock</button><button class="ic" data-act="modif" data-id="${e(p.id)}" aria-label="Modifier ${e(p.nom)}">${ic("crayon")}</button><button class="ic" data-act="suppr" data-id="${e(p.id)}" aria-label="Supprimer ${e(p.nom)}">${ic("corbeille")}</button></div></article>`).join("") || vide("Aucun médicament ne correspond.");
  } else if (vue === "caisse") {
    z.innerHTML = filtre().map((p, i) => `<button class="c prod vente" style="--i:${Math.min(i, 12)}" data-act="panier" data-id="${e(p.id)}" ${vendable(p) ? "" : "disabled"}><div class="photo">${img(p)}${vendable(p) ? "" : past(p)}${p.rx ? `<span class="pastille rx">Ordonnance</span>` : ""}</div><h3>${e(p.nom)}</h3><small>${p.q} en stock</small><div class="prix num">${argent(p.pv)}</div></button>`).join("") || vide("Aucun médicament ne correspond.");
  } else if (vue === "factures") {
    const q = cherche(), l = S.ventes.filter(v => (!statut || v.st === statut) && (!q || plat(numero(v) + " " + v.client + " " + v.items.map(i => i.nom).join(" ")).includes(q))).reverse();
    z.innerHTML = l.length ? `<table class="stack"><thead><tr><th>Facture</th><th>Client</th><th>Paiement</th><th>Statut</th><th class="num">Total</th><th></th></tr></thead><tbody>${l.slice(0, 40).map(v => `<tr class="${v.st}"><td><b>${numero(v)}</b><br><small class="mut num">${dateH(v.t)}</small></td><td>${e(v.client)}</td><td>${e(v.pay)}</td><td><span class="pastille ${ST[v.st][1]}">${ST[v.st][0]}</span></td><td class="num"><b>${argent(totaux(v).net)}</b></td><td><div class="act"><button class="ic" data-act="voir" data-n="${v.n}" aria-label="Voir ${numero(v)}">${ic("oeil")}</button><button class="ic" data-act="pdf" data-n="${v.n}" aria-label="PDF de ${numero(v)}">${ic("telecharger")}</button></div></td></tr>`).join("")}</tbody></table>${l.length > 40 ? `<p class="exemple">Les 40 plus récentes sur ${l.length}. Cherchez un numéro ou un client pour les autres.</p>` : ""}` : vide("Aucune facture ne correspond.");
  }
}

/* Panier */
const lignes = () => Object.entries(S.panier).map(([id, q]) => ({ p: prod(id), q })).filter(x => x.p);
const calc = () => { const brut = lignes().reduce((s, x) => s + x.q * x.p.pv, 0), rem = Math.round(brut * Math.min(100, Math.max(0, +client.rem || 0)) / 100), tva = Math.round((brut - rem) * S.reg.tva / 100); return { brut, rem, tva, net: brut - rem + tva }; };
function panier() {
  const z = $("#panier"); if (!z) return; const l = lignes(), t = calc(), nb = l.reduce((s, x) => s + x.q, 0), rx = l.some(x => x.p.rx);
  $(".barre-pan").innerHTML = `<span>Panier, ${nb} article${nb > 1 ? "s" : ""}</span><span class="num">${argent(t.net)}</span>`;
  z.innerHTML = `<div class="tete"><h2>Panier</h2>${l.length ? `<button class="b r" data-act="viderpan">Vider</button>` : ""}<button class="ic pan-fermer" data-act="fermepan" aria-label="Fermer le panier">${ic("x")}</button></div>
  ${l.length ? l.map(({ p, q }) => `<div class="lig">${img(p)}<div><b>${e(p.nom)}</b><div class="pas"><button data-act="moins" data-id="${e(p.id)}" aria-label="Retirer un">${ic("moins")}</button><b>${q}</b><button data-act="plus" data-id="${e(p.id)}" aria-label="Ajouter un">${ic("plus")}</button></div></div><b class="num">${argent(q * p.pv)}</b></div>`).join("") : `<div class="vide">Touchez un médicament pour l'ajouter.</div>`}
  <div class="champs"><label class="f plein">Client<input id="cl-nom" data-cl="nom" value="${e(client.nom)}" placeholder="Client comptoir" autocomplete="off"></label><label class="f">Téléphone<input id="cl-tel" data-cl="tel" type="tel" value="${e(client.tel)}" placeholder="+243"></label><label class="f">Remise (%)<input id="cl-rem" data-cl="rem" type="number" min="0" max="100" value="${e(client.rem)}" placeholder="0"></label></div>
  <div class="paie">${[...PAIES, "À crédit"].map(x => `<button class="puce" data-act="pay" data-v="${x}" aria-pressed="${pay === x}">${x}</button>`).join("")}</div>
  <div class="tot" id="tot"></div>${rx ? `<label class="coche"><input type="checkbox" id="cl-rx" ${client.rx ? "checked" : ""}><span>Ordonnance vérifiée pour les médicaments qui l'exigent</span></label>` : ""}
  <button class="b p" style="width:100%;min-height:52px" data-act="encaisser" ${!l.length || rx && !client.rx ? "disabled" : ""}>${ic("factures")}Encaisser et facturer</button>`;
  totPan();
}
const totPan = () => { const t = calc(); $("#tot").innerHTML = `<div><span>Sous-total</span><span class="num">${argent(t.brut)}</span></div>${t.rem ? `<div><span>Remise</span><span class="num">- ${argent(t.rem)}</span></div>` : ""}${t.tva ? `<div><span>TVA</span><span class="num">${argent(t.tva)}</span></div>` : ""}<div class="g"><span>Total</span><span class="num">${argent(t.net)}</span></div><div class="mut"><span></span><span class="num">soit ${autre(t.net)}</span></div>`; };
function vole(src) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const a = src.getBoundingClientRect(), b = $(".barre-pan"), c = (b.offsetParent || getComputedStyle(b).display !== "none" ? b : $("#panier")).getBoundingClientRect(), i = src.cloneNode();
  i.className = "vole"; Object.assign(i.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" }); document.body.append(i);
  const x = c.left + 60 - a.left, y = c.top + 24 - a.top;
  i.animate([{ transform: "none" }, { transform: `translate(${x / 2}px,${y / 2 - 90}px) scale(.6) rotate(10deg)`, opacity: 1, offset: .5 }, { transform: `translate(${x}px,${y}px) scale(.12) rotate(24deg)`, opacity: .3 }], { duration: 620, easing: "cubic-bezier(.4,.1,.5,1)" }).finished.finally(() => i.remove());
}

/* Factures */
const parN = n => S.ventes.find(v => v.n === +n);
function voir(v, neuf) {
  const T = totaux(v), r = S.reg, tel = v.tel.replace(/\D/g, "");
  const msg = `${r.nom}\nFacture ${numero(v)}\n${v.items.map(i => `${i.q} x ${i.nom} : ${argent(i.pu * i.q)}`).join("\n")}\nTotal : ${argent(T.net)}\n${r.msg}`;
  ouvre(`${neuf ? `<div class="succes"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><div><h2>Vente enregistrée</h2><p class="mut">Le stock est à jour.</p></div></div>` : ""}
  <div class="papier"><div class="haut"><img src="img/logo.webp" alt="Logo ${e(r.nom)}"><div><h2>${e(r.nom)}</h2><p>Tél. ${e(r.tel)}${r.adr ? "<br>" + e(r.adr) : ""}${r.rccm ? "<br>RCCM : " + e(r.rccm) : ""}</p></div></div>
  <div class="duo"><div><b>Facture ${numero(v)}</b><br>${dateH(v.t)}</div><div>Client : <b>${e(v.client)}</b>${v.tel ? "<br>" + e(v.tel) : ""}<br>${e(v.pay)} <span class="pastille" style="background:${v.st === "payee" ? "#dcefd2;color:#20601d" : v.st === "credit" ? "#ffe6bf;color:#7c4700" : "#fbdcd4;color:#a02412"}">${ST[v.st][0]}</span></div></div>
  <table><thead><tr><th>Médicament</th><th class="num">Qté</th><th class="num">Prix</th><th class="num">Total</th></tr></thead><tbody>${v.items.map(i => `<tr><td>${e(i.nom)}</td><td class="num">${i.q}</td><td class="num">${argent(i.pu)}</td><td class="num">${argent(i.pu * i.q)}</td></tr>`).join("")}</tbody></table>
  <div class="tot"><div><span>Sous-total</span><span class="num">${argent(T.brut)}</span></div>${v.rem ? `<div><span>Remise</span><span class="num">- ${argent(v.rem)}</span></div>` : ""}${T.tva ? `<div><span>TVA</span><span class="num">${argent(T.tva)}</span></div>` : ""}<div class="g"><span>Total</span><span class="num">${argent(T.net)}</span></div><div><span></span><span class="num">soit ${autre(T.net)}</span></div></div>
  <p class="bas2">${e(r.msg)}<br>${DEMO}</p></div>
  <div class="pied">${v.st === "credit" ? `<button class="b t" data-act="solder" data-n="${v.n}">Marquer payée</button>` : ""}${v.st !== "annulee" ? `<button class="b r" data-act="annuler" data-n="${v.n}">Annuler la facture</button>` : ""}${window.claude?.use ? "" : `<button class="b" data-act="imprimer">${ic("imprimer")}Imprimer</button>`}<a class="b" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(msg)}">${ic("message")}WhatsApp</a><button class="b d" data-act="pdf" data-n="${v.n}">${ic("telecharger")}PDF</button><button class="b" data-act="fermer">Fermer</button></div>`, true);
}

/* Fiche médicament */
let photo = "";
function fiche(p) {
  const n = !p; p ??= { id: "", nom: "", forme: "", cat: "Antidouleur", q: "", min: 10, pa: "", pv: "", exp: dansJours(365), lot: "", rx: false, img: "img/paracetamol.jpg" }; photo = p.img;
  const f = (k, t, x = "", c = "") => `<label class="f ${c}">${t}<input id="m-${k}" name="${k}" value="${e(p[k])}" ${x}></label>`;
  ouvre(`<form id="fmed" data-id="${e(p.id)}"><div class="tete"><h2>${n ? "Ajouter un médicament" : "Modifier le médicament"}</h2><button type="button" class="ic" data-act="fermer" aria-label="Fermer">${ic("x")}</button></div>
  <div class="phform"><img id="apercu" src="${e(photo)}" alt="Photo du médicament"><div><label class="b t">${ic("plus")}Importer une photo<input id="m-photo" type="file" accept="image/*" hidden></label><p class="mut" style="font-size:14px;margin-top:6px">Ou choisissez une photo :</p></div></div>
  <div class="gal">${BASE.map(b => `<button type="button" data-act="photo" data-v="img/${b[0]}.jpg" aria-pressed="${photo === `img/${b[0]}.jpg`}" aria-label="${b[1]}"><img src="img/${b[0]}.jpg" alt=""></button>`).join("")}</div>
  <div class="champs">${f("nom", "Nom et dosage", `required placeholder="Doliprane 1000 mg"`, "plein")}${f("forme", "Conditionnement", `required placeholder="Boîte de 8 comprimés"`)}<label class="f">Catégorie<select id="m-cat" name="cat">${[...new Set([...CATS, p.cat])].map(c => `<option ${c === p.cat ? "selected" : ""}>${e(c)}</option>`).join("")}</select></label>
  ${f("q", "Quantité", `type="number" min="0" step="1" required`)}${f("min", "Alerte sous", `type="number" min="0" step="1" required`)}${f("pa", "Prix d'achat (FC)", `type="number" min="0" required`)}${f("pv", "Prix de vente (FC)", `type="number" min="1" required`)}${f("exp", "Péremption", `type="date" required`)}${f("lot", "Numéro de lot")}
  <label class="coche plein" style="margin:0"><input type="checkbox" id="m-rx" name="rx" ${p.rx ? "checked" : ""}><span>Délivré sur ordonnance</span></label></div><p id="marge" class="mut"></p>
  <div class="pied"><button type="button" class="b" data-act="fermer">Annuler</button><button class="b p">${n ? "Ajouter au stock" : "Enregistrer"}</button></div></form>`); marge();
}
const marge = () => { const a = +$("#m-pa")?.value, b = +$("#m-pv")?.value, m = $("#marge"); if (m) m.textContent = a && b ? (b >= a ? `Bénéfice par unité : ${argent(b - a)}` : "Attention : le prix de vente est plus bas que le prix d'achat.") : ""; };
function appro(p) {
  ouvre(`<form id="fapp" data-id="${e(p.id)}"><div class="tete"><h2>Réapprovisionner</h2><button type="button" class="ic" data-act="fermer" aria-label="Fermer">${ic("x")}</button></div><div class="phform"><img src="${e(p.img)}" alt=""><div><b>${e(p.nom)}</b><p class="mut">${p.q} en stock, alerte sous ${p.min}</p></div></div>
  <div class="champs"><label class="f">Quantité reçue<input id="a-q" type="number" min="1" step="1" value="${Math.max(10, p.min * 2)}" required></label><label class="f">Prix d'achat (FC)<input id="a-pa" type="number" min="0" value="${p.pa}" required></label><label class="f">Péremption<input id="a-exp" type="date" value="${reste(p) < 90 ? dansJours(540) : p.exp}" required></label><label class="f">Numéro de lot<input id="a-lot" value="${e(p.lot)}"></label></div><div class="pied"><button class="b p">${ic("camion")}Ajouter au stock</button></div></form>`);
}

/* Affichage */
function compte() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  $$("[data-n].num").forEach(el => { const n = +el.dataset.n, t0 = performance.now(), brut = "brut" in el.dataset, f = t => { const k = Math.min(1, (t - t0) / 900), x = n * (1 - (1 - k) ** 3); el.textContent = brut ? Math.round(x) : argent(k < 1 ? x : n); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
function rend(anime) {
  $("#vue").innerHTML = R[vue](); $("#titre").textContent = VUES[vue];
  $$("#nav a").forEach(a => a.hash === "#" + vue ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if ($("#tri")) { $("#tri").value = tri; $("#etatF").value = etatF; }
  liste(); panier(); $("#nbal").textContent = alertes().length || ""; $("#devise").textContent = S.devise === "FC" ? "FC" : "$"; $("#q").placeholder = vue === "factures" ? "Numéro, client ou médicament" : "Rechercher";
  if (anime) compte();
}
const route = () => { const h = location.hash.slice(1); vue = VUES[h] ? h : "tableau"; if (dlg.open) dlg.close(); $("#q").value = ""; cat = "Tous"; rend(true); scrollTo(0, 0); };
const change = () => { garde(); rend(); };
$("#date").textContent = new Date().toLocaleDateString("fr", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* Thème clair ou sombre */
const mq = matchMedia("(prefers-color-scheme:dark)"), sombre = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : mq.matches; };
const icTheme = () => { const b = $("#theme"); b.innerHTML = ic(sombre() ? "soleil" : "lune"); b.setAttribute("aria-label", sombre() ? "Passer au thème clair" : "Passer au thème sombre"); b.title = b.getAttribute("aria-label"); };
mq.addEventListener("change", icTheme); new MutationObserver(icTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); icTheme();

/* Actions */
const occupe = async (b, f) => { b.disabled = true; try { await f(); } catch (x) { console.error(x); toast("Le document n'a pas pu être créé. Réessayez."); } b.disabled = false; };
const NOMP = () => periode === 1 ? "le " + dateC(Date.now()) : "du " + dateC(debut(periode - 1)) + " au " + dateC(Date.now());
const qte = (id, d) => { const p = prod(id), q = (S.panier[id] || 0) + d; if (q > p.q) return toast("Il ne reste que " + p.q + " en stock"), false; q > 0 ? S.panier[id] = q : delete S.panier[id]; garde(); const o = $("#panier").scrollTop; panier(); $("#panier").scrollTop = o; return true; };
const A = {
  ajout: () => fiche(), modif: d => fiche(prod(d.id)), appro: d => appro(prod(d.id)), fermer: () => dlg.close(),
  suppr: d => { const i = S.prods.findIndex(p => p.id === d.id), [p] = S.prods.splice(i, 1), n = S.panier[p.id]; delete S.panier[p.id]; change(); toast(p.nom + " supprimé", () => { S.prods.splice(i, 0, p); if (n) S.panier[p.id] = n; change(); }); },
  cat: d => { cat = d.v; $$('[data-act="cat"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === cat)); liste(); },
  efface: () => { cat = "Tous"; etatF = statut = ""; $("#q").value = ""; rend(); },
  devise: () => { S.devise = S.devise === "FC" ? "USD" : "FC"; garde(); rend(true); },
  alertes: () => ouvre(`<div class="tete"><h2>À surveiller</h2><button class="ic" data-act="fermer" aria-label="Fermer">${ic("x")}</button></div><div class="liste">${alertes().map(ligneAlerte).join("") || "Tout est en ordre."}</div>`),
  photo: d => { photo = d.v; $("#apercu").src = photo; $$('.gal button').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === photo)); },
  panier: (d, b) => { const i = b.querySelector("img"); if (qte(d.id, 1)) vole(i); }, plus: d => qte(d.id, 1), moins: d => qte(d.id, -1),
  viderpan: () => { const o = S.panier; S.panier = {}; garde(); panier(); toast("Panier vidé", () => { S.panier = o; garde(); panier(); }); },
  ouvrepan: () => $("#panier").classList.add("ouvert"), fermepan: () => $("#panier").classList.remove("ouvert"),
  pay: d => { pay = d.v; $$('[data-act="pay"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === pay)); },
  encaisser: () => {
    const l = lignes(), pb = l.find(x => !vendable(x.p) || x.q > x.p.q); if (pb) return toast(pb.p.nom + " : stock insuffisant ou périmé");
    const t = calc(), v = { n: Math.max(0, ...S.ventes.map(x => x.n)) + 1, t: Date.now(), client: client.nom.trim() || "Client comptoir", tel: client.tel.trim(), pay, rem: t.rem, tva: S.reg.tva, st: pay === "À crédit" ? "credit" : "payee", items: l.map(({ p, q }) => ({ id: p.id, nom: p.nom, q, pu: p.pv, pa: p.pa })) };
    l.forEach(({ p, q }) => p.q -= q); S.ventes.push(v); S.panier = {}; client = { nom: "", tel: "", rem: "", rx: false }; pay = "Espèces"; change(); voir(v, true);
  },
  ptab: d => { pTab = +d.v; rend(true); },
  theme: () => { const t = sombre() ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("bangaphar-theme", t); } catch {} icTheme(); },
  statut: d => { statut = d.v; rend(); }, periode: d => { periode = +d.v; rend(true); },
  voir: d => voir(parN(d.n)), solder: d => { const v = parN(d.n); v.st = "payee"; change(); voir(v); toast("Facture soldée"); },
  annuler: d => { const v = parN(d.n), av = v.st; const s = k => v.items.forEach(i => { const p = prod(i.id); if (p) p.q += k * i.q; }); v.st = "annulee"; s(1); change(); dlg.close(); toast(numero(v) + " annulée, stock remis", () => { v.st = av; s(-1); change(); }); },
  imprimer: () => print(), pdf: (d, b) => occupe(b, async () => { const v = parN(d.n); await enregistre((await docFacture(v)).output("blob"), "Facture " + numero(v) + ".pdf"); }),
  stockxls: (d, b) => occupe(b, stockXLS), rxls: (d, b) => occupe(b, () => rapportXLS(entre(debut(periode - 1), Infinity), NOMP())), rpdf: (d, b) => occupe(b, () => rapportPDF(entre(debut(periode - 1), Infinity), NOMP())),
  raz: () => { const o = S; S = donneesExemple(); change(); toast("Données d'exemple remises", () => { S = o; change(); }); }
};
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act]"); if (b) A[b.dataset.act](b.dataset, b); });
document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "q") { if (!["medicaments", "caisse", "factures"].includes(vue)) { const v = t.value; vue = "medicaments"; history.replaceState(null, "", "#medicaments"); rend(); t.value = v; } liste(); }
  else if (t.dataset.cl) { client[t.dataset.cl] = t.value; totPan(); }
  else if (t.id === "cl-rx") { client.rx = t.checked; $('[data-act="encaisser"]').disabled = !t.checked; }
  else if (t.id === "tri") { tri = t.value; liste(); } else if (t.id === "etatF") { etatF = t.value; liste(); }
  else if (t.id === "m-pa" || t.id === "m-pv") marge();
});
document.addEventListener("change", async ev => { // photo importée, réduite à 480 px
  if (ev.target.id !== "m-photo" || !ev.target.files[0]) return;
  try { const b = await createImageBitmap(ev.target.files[0]), k = Math.min(b.width, b.height), c = document.createElement("canvas"); c.width = c.height = 480; c.getContext("2d").drawImage(b, (b.width - k) / 2, (b.height - k) / 2, k, k, 0, 0, 480, 480); A.photo({ v: c.toDataURL("image/jpeg", .8) }); }
  catch { toast("Cette image ne peut pas être lue"); }
});
document.addEventListener("submit", ev => {
  ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f));
  if (f.id === "fmed") {
    const p = { nom: d.nom.trim(), forme: d.forme.trim(), cat: d.cat, q: +d.q, min: +d.min, pa: +d.pa, pv: +d.pv, exp: d.exp, lot: d.lot.trim(), rx: !!d.rx, img: photo }, x = prod(f.dataset.id);
    x ? Object.assign(x, p) : S.prods.unshift({ id: "m" + Date.now(), ...p }); dlg.close(); if (!x && vue !== "medicaments") location.hash = "medicaments"; change(); toast(p.nom + (x ? " modifié" : " ajouté au stock"));
  } else if (f.id === "fapp") {
    const p = prod(f.dataset.id), n = +$("#a-q").value; p.q += n; p.pa = +$("#a-pa").value; p.exp = $("#a-exp").value; p.lot = $("#a-lot").value.trim(); dlg.close(); change(); toast(n + " unités ajoutées : " + p.nom);
  } else if (f.id === "freg") { Object.assign(S.reg, d, { taux: +d.taux || 1, tva: +d.tva || 0 }); change(); toast("Réglages enregistrés"); }
});
addEventListener("hashchange", route); route();
setTimeout(() => $(".ic[data-act=alertes]").classList.add("sonne"), 900);
}
