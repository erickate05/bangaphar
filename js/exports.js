// Factures PDF, rapports PDF et Excel
const charge = src => charge[src] ??= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete charge[src]; ko(new Error("Chargement impossible")); }; document.head.append(s); });
const libPDF = async () => { await charge("lib/jspdf.umd.min.js"); await charge("lib/jspdf.plugin.autotable.min.js"); };
const libXLS = () => charge("lib/exceljs.min.js");

// Sur claude.ai le fichier passe par la fenêtre de téléchargement ; ailleurs (GitHub, disque) par un lien classique
async function enregistre(blob, nom) {
  if (window.claude?.use) {
    const d = await window.claude.use("downloads");
    if (!d) return toast("Téléchargement indisponible ici : ouvrez la maquette dans un navigateur.");
    try { await d.save({ filename: nom, data: blob }); toast(nom + " enregistré"); }
    catch (e) { toast(e?.code === "declined" ? "Téléchargement annulé" : "Téléchargement impossible dans cette vue"); }
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(nom + " téléchargé");
}

const SAR = [10, 122, 114], NUIT = [14, 47, 54], GRIS = [80, 105, 107];
function entete(doc, titre, sous) {
  const r = S.reg, L = doc.internal.pageSize.getWidth();
  doc.addImage(LOGO_JPG, "JPEG", 14, 10, 32, 32);
  doc.setTextColor(...SAR).setFont("helvetica", "bold").setFontSize(15).text(r.nom, 51, 20, { maxWidth: 88 });
  doc.setTextColor(...GRIS).setFont("helvetica", "normal").setFontSize(9.5);
  doc.text(["Tél. " + r.tel, r.adr, r.rccm && "RCCM : " + r.rccm].filter(Boolean), 51, 33);
  doc.setTextColor(...NUIT).setFont("helvetica", "bold").setFontSize(17).text(titre, L - 14, 20, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(10).text(sous, L - 14, 27, { align: "right" });
  doc.setDrawColor(...SAR).setLineWidth(.9).line(14, 46, L - 14, 46);
}
function pied(doc, txt) {
  const n = doc.getNumberOfPages(), H = doc.internal.pageSize.getHeight(), L = doc.internal.pageSize.getWidth();
  for (let i = 1; i <= n; i++) { doc.setPage(i).setFontSize(8.5).setTextColor(...GRIS).setFont("helvetica", "normal"); doc.text(txt, 14, H - 10); doc.text("Page " + i + " / " + n, L - 14, H - 10, { align: "right" }); }
}
const DEMO = "Maquette de démonstration : document sans valeur comptable";
const styleT = { theme: "striped", styles: { fontSize: 10, cellPadding: 3, textColor: NUIT }, headStyles: { fillColor: SAR, textColor: 255 }, alternateRowStyles: { fillColor: [245, 248, 236] }, margin: { left: 14, right: 14, bottom: 20 } };

async function docFacture(v) {
  await libPDF();
  const doc = new jspdf.jsPDF(), T = totaux(v), L = doc.internal.pageSize.getWidth();
  entete(doc, "FACTURE", numero(v)); 
  doc.setFontSize(10).setTextColor(...GRIS).text("Client", 14, 56).text("Date", 90, 56).text("Paiement", 145, 56);
  doc.setTextColor(...NUIT).setFont("helvetica", "bold").setFontSize(11.5).text([v.client, v.tel].filter(Boolean), 14, 62).text(dateH(v.t), 90, 62).text([v.pay, ST[v.st][0]], 145, 62);
  doc.autoTable({ ...styleT, startY: 75, head: [["Médicament", "Qté", "Prix unitaire", "Total"]], body: v.items.map(i => [i.nom, i.q, argent(i.pu), argent(i.pu * i.q)]), columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right" } },
    didParseCell: c => { if (c.section === "head" && c.column.index) c.cell.styles.halign = c.column.index === 1 ? "center" : "right"; } });
  let y = doc.lastAutoTable.finalY + 10;
  const l = (a, b, g) => { doc.setFont("helvetica", g ? "bold" : "normal").setFontSize(g ? 14 : 10.5).setTextColor(...(g ? SAR : NUIT)).text(a, 120, y).text(b, L - 16, y, { align: "right" }); y += g ? 9 : 7; };
  l("Sous-total", argent(T.brut)); if (v.rem) l("Remise", "- " + argent(v.rem)); if (T.tva) l("TVA", argent(T.tva)); y += 2; l("Total", argent(T.net), 1);
  doc.setFontSize(9.5).setFont("helvetica", "normal").setTextColor(...GRIS).text("soit " + autre(T.net), L - 16, y - 2, { align: "right" });
  doc.setFontSize(10.5).setTextColor(...NUIT).text(S.reg.msg, L / 2, y + 18, { align: "center", maxWidth: 170 });
  pied(doc, DEMO); return doc;
}

async function rapportPDF(ventes, per) {
  await libPDF();
  const doc = new jspdf.jsPDF(), R = resume(ventes); entete(doc, "RAPPORT", per);
  [["Chiffre d'affaires", argent(R.ca)], ["Bénéfice", argent(R.ben)], ["Ventes", String(R.nb)], ["Panier moyen", argent(R.moy)]].forEach(([a, b], i) => {
    const x = 14 + i * 46; doc.setFillColor(...SAR).roundedRect(x, 52, 44, 22, 3, 3, "F"); doc.setTextColor(255).setFont("helvetica", "normal").setFontSize(9).text(a, x + 4, 59); doc.setFont("helvetica", "bold").setFontSize(12.5).text(b, x + 4, 68);
  });
  const t = (titre, y) => doc.setTextColor(...NUIT).setFont("helvetica", "bold").setFontSize(13).text(titre, 14, y);
  t("Médicaments vendus", 86);
  doc.autoTable({ ...styleT, startY: 90, head: [["Médicament", "Quantité", "Montant"]], body: R.top.map(p => [p.nom, p.q, argent(p.ca)]) });
  let y = doc.lastAutoTable.finalY + 12; if (y > 250) { doc.addPage(); y = 20; }
  t("Ventes de la période", y);
  doc.autoTable({ ...styleT, startY: y + 4, head: [["Facture", "Date", "Client", "Paiement", "Total"]], body: ventes.slice().reverse().map(v => [numero(v), dateH(v.t), v.client, v.st === "payee" ? v.pay : ST[v.st][0], argent(totaux(v).net)]) });
  pied(doc, DEMO); await enregistre(doc.output("blob"), "Rapport Bangaphar.pdf");
}

async function classeur() {
  await libXLS();
  const wb = new ExcelJS.Workbook(); wb.creator = "Bangaphar"; const logo = wb.addImage({ base64: LOGO_JPG, extension: "jpeg" });
  const FC = '#,##0" FC"';
  const feuille = (nom, titre, cols) => {
    const w = wb.addWorksheet(nom, { views: [{ state: "frozen", ySplit: 7, showGridLines: false }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    w.addImage(logo, { tl: { col: .15, row: .15 }, ext: { width: 104, height: 104 } });
    w.columns = cols.map(c => ({ width: c[1] }));
    w.getCell("C2").value = S.reg.nom; w.getCell("C2").font = { bold: true, size: 16, color: { argb: "FF0A7A72" } };
    w.getCell("C3").value = titre; w.getCell("C3").font = { size: 12, bold: true }; w.getCell("C4").value = "Tél. " + S.reg.tel; w.getCell("C5").value = DEMO; w.getCell("C5").font = { italic: true, color: { argb: "FF50696B" } };
    const h = w.getRow(7); h.height = 24;
    cols.forEach((c, i) => { const x = h.getCell(i + 1); x.value = c[0]; x.font = { bold: true, color: { argb: "FFFFFFFF" } }; x.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A7A72" } }; x.alignment = { vertical: "middle", horizontal: c[2] ? "right" : "left" }; if (c[2]) w.getColumn(i + 1).numFmt = c[2]; });
    return w;
  };
  const zebre = (w, n) => { for (let r = 8; r < 8 + n; r += 2) w.getRow(r).eachCell(c => c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F8EC" } }); };
  const total = r => { r.font = { bold: true }; r.eachCell(c => c.border = { top: { style: "medium", color: { argb: "FF0A7A72" } } }); };
  const stock = () => {
    const w = feuille("Stock", "État du stock au " + dateC(Date.now()), [["Médicament", 30], ["Conditionnement", 26], ["Catégorie", 16], ["Lot", 11], ["Péremption", 14, "dd/mm/yyyy"], ["Quantité", 11, "0"], ["Seuil", 9, "0"], ["Prix achat", 14, FC], ["Prix vente", 14, FC], ["Valeur du stock", 18, FC], ["État", 16]]);
    S.prods.forEach((p, i) => { const r = 8 + i, [a, m, j] = p.exp.split("-").map(Number); w.addRow([p.nom, p.forme, p.cat, p.lot, new Date(Date.UTC(a, m - 1, j)), p.q, p.min, p.pa, p.pv, { formula: `F${r}*H${r}`, result: p.q * p.pa }, etat(p)[1]]); });
    const n = S.prods.length; zebre(w, n); const r = w.getRow(8 + n); r.getCell(1).value = "Total"; r.getCell(6).value = { formula: `SUM(F8:F${7 + n})`, result: S.prods.reduce((s, p) => s + p.q, 0) }; r.getCell(10).value = { formula: `SUM(J8:J${7 + n})`, result: S.prods.reduce((s, p) => s + p.q * p.pa, 0) }; total(r); w.autoFilter = `A7:K${7 + n}`;
  };
  const fin = async nom => enregistre(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), nom);
  return { wb, feuille, zebre, total, stock, fin, FC };
}
async function stockXLS() { const c = await classeur(); c.stock(); await c.fin("Stock Bangaphar.xlsx"); }
async function rapportXLS(ventes, per) {
  const c = await classeur(), R = resume(ventes), { FC } = c;
  const w0 = c.feuille("Résumé", "Rapport des ventes, " + per, [["Indicateur", 30], ["Valeur", 20], ["", 44]]);
  const w = c.feuille("Ventes", "Détail des ventes, " + per, [["Facture", 17], ["Date", 18, "dd/mm/yyyy hh:mm"], ["Client", 24], ["Paiement", 16], ["Statut", 12], ["Médicament", 30], ["Quantité", 11, "0"], ["Prix unitaire", 15, FC], ["Remise", 12, FC], ["Total", 16, FC], ["Coût d'achat", 15, FC], ["Bénéfice", 15, FC]]);
  let r = 8; ventes.forEach(v => v.items.forEach((i, k) => {
    const rem = k ? 0 : v.rem, d = new Date(v.t); 
    w.addRow([numero(v), new Date(v.t - d.getTimezoneOffset() * 6e4), v.client, v.pay, ST[v.st][0], i.nom, i.q, i.pu, rem, { formula: `G${r}*H${r}-I${r}`, result: i.q * i.pu - rem }, i.q * i.pa, { formula: `J${r}-K${r}`, result: i.q * (i.pu - i.pa) - rem }]); r++;
  }));
  const n = r - 8, fin = Math.max(r - 1, 8); c.zebre(w, n);
  const t = w.getRow(r); t.getCell(1).value = "Total"; ["G", "I", "J", "K", "L"].forEach((L, i) => t.getCell(L).value = { formula: `SUM(${L}8:${L}${fin})`, result: [R.top.reduce((s, p) => s + p.q, 0), ventes.reduce((s, v) => s + v.rem, 0), R.ht, R.ht - R.ben, R.ben][i] }); c.total(t); if (n) w.autoFilter = `A7:L${fin}`;
  [["Chiffre d'affaires hors TVA", `Ventes!J${r}`, R.ht, FC], ["Coût d'achat", `Ventes!K${r}`, R.ht - R.ben, FC], ["Bénéfice", "B8-B9", R.ben, FC], ["Nombre de factures", null, R.nb, "0"], ["Panier moyen", "IF(B11=0,0,B8/B11)", R.nb ? R.ht / R.nb : 0, FC], ["Articles vendus", `Ventes!G${r}`, R.top.reduce((s, p) => s + p.q, 0), "0"]]
    .forEach(([a, f, v, m]) => { const x = w0.addRow([a, f ? { formula: f, result: v } : v]); x.height = 22; x.getCell(2).numFmt = m; x.getCell(2).font = { bold: true, size: 12 }; });
  const w2 = c.feuille("Par médicament", "Médicaments vendus, " + per, [["Médicament", 32], ["Quantité", 12, "0"], ["Montant", 18, FC]]);
  R.top.forEach(p => w2.addRow([p.nom, p.q, p.ca])); c.zebre(w2, R.top.length);
  c.stock(); await c.fin("Rapport Bangaphar.xlsx");
}
