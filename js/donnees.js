// Données d'exemple : prix, stocks et ventes fictifs, à remplacer par ceux de la pharmacie
const CATS = ["Antidouleur", "Antibiotique", "Antipaludique", "Vitamines", "Soins", "Allergie", "Diabète", "Respiratoire", "Digestif"];
const PAIES = ["Espèces", "M-Pesa", "Airtel Money", "Orange Money", "Carte"];
const JOUR = 864e5;
const dansJours = n => { const d = new Date(Date.now() + n * JOUR); return iso(d); };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

// id, nom, forme, catégorie, stock, seuil, achat, vente, péremption (jours), lot, ordonnance
const BASE = [
  ["paracetamol", "Paracétamol 500 mg", "Pot de 1000 comprimés", "Antidouleur", 46, 10, 21000, 28000, 520, "PC2241", 0],
  ["combiart", "Artéméther + Luméfantrine", "Plaquette 24 comprimés", "Antipaludique", 8, 20, 5200, 8000, 210, "AL0915", 1],
  ["amoxicilline", "Amoxicilline 500 mg", "Boîte de 16 gélules", "Antibiotique", 72, 15, 4300, 6500, 400, "AM1160", 1],
  ["vitaminec", "Vitamine C à croquer", "Pot de comprimés", "Vitamines", 58, 12, 4800, 7500, 340, "VC3308", 0],
  ["ibuprofene", "Ibuprofène 400 mg", "Plaquette 10 comprimés", "Antidouleur", 94, 20, 1500, 2800, 610, "IB7702", 0],
  ["betadine", "Bétadine solution", "Flacon 30 ml", "Soins", 31, 10, 7000, 10500, 480, "BT0420", 0],
  ["ciprofloxacine", "Ciprofloxacine 500 mg", "Plaquette 10 comprimés", "Antibiotique", 40, 12, 3400, 5500, 26, "CP5519", 1],
  ["metformine", "Metformine 500 mg", "Boîte de 84 comprimés", "Diabète", 23, 8, 9500, 14000, 390, "MF8431", 1],
  ["metronidazole", "Métronidazole 200 mg/5 ml", "Suspension 100 ml", "Antibiotique", 5, 10, 4100, 6500, 155, "MZ1007", 1],
  ["salbutamol", "Salbutamol 5 mg/ml", "Solution 10 ml", "Respiratoire", 17, 6, 11000, 16500, 74, "SB2290", 1],
  ["insuline", "Insuline humaine 100 UI/ml", "Flacon 10 ml", "Diabète", 12, 5, 24000, 32000, 240, "IN0098", 1],
  ["cetirizine", "Cétirizine 10 mg", "Plaquette 10 comprimés", "Allergie", 63, 15, 1800, 3200, 450, "CT6154", 0],
  ["diclofenac", "Diclofénac gel 1 %", "Tube 150 g", "Soins", 26, 8, 8500, 12500, 365, "DG4412", 0],
  ["sro", "Sels de réhydratation orale", "Sachet", "Digestif", 140, 40, 500, 1000, -4, "SR0307", 0]
];

const CREDITS = [ // Wikimedia Commons : auteur et licence à conserver
  ["Yef paracetamol.jpg", "Bamjos", "CC0"], ["Combiart drug.jpg", "Bamjos", "CC0"], ["Amoksicilin 500 091208.jpg", "Roberta F.", "CC BY-SA 3.0"],
  ["ASCOMES Vitamin C Tablet.jpg", "Abdsomod", "CC0"], ["Ibuprofen 400.jpg", "Denwet", "CC BY-SA 4.0"], ["Betadine.jpg", "Aneta Crsová", "CC BY-SA 4.0"],
  ["Sepapan Ciprofloxacin HCl 500 mg Generik.jpg", "JumadilM", "CC0"], ["Metformin 500mg Tablets.jpg", "Ash", "Domaine public"], ["Metronidazole.jpg", "digitaleducation", "CC BY 2.0"],
  ["Ventolín (Salbutamol).jpg", "Javdagnesses", "CC BY-SA 4.0"], ["Human insulin 100IU-ml vial white background.jpg", "Wesalius", "CC BY 4.0"],
  ["Cetirizine - by Danny S.jpg", "Danny S.", "CC BY-SA 3.0"], ["Diclofenac Topical Gel.jpg", "Group29", "CC BY-SA 4.0"], ["Oral rehydration salts - Packet.jpg", "Cjp24", "CC BY-SA 4.0"]
];

function donneesExemple() {
  const prods = BASE.map(b => ({ id: b[0], nom: b[1], forme: b[2], cat: b[3], q: b[4], min: b[5], pa: b[6], pv: b[7], exp: dansJours(b[8]), lot: b[9], rx: !!b[10], img: "img/" + b[0] + ".jpg" }));
  let g = 2026; const h = () => (g = (g * 16807) % 2147483647) / 2147483647; // hasard stable
  const clients = ["Client comptoir", "Client comptoir", "Client comptoir", "Mme Mbuyi", "M. Kabongo", "Mme Ilunga", "M. Tshibangu", "Mme Nsimba", "Clinique Espoir", "M. Lukusa"];
  const poids = [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12];
  const ventes = [], minuit = new Date(); minuit.setHours(0, 0, 0, 0);
  for (let j = 59; j >= 0; j--) {
    const d = new Date(minuit); d.setDate(d.getDate() - j);
    const nb = (d.getDay() ? 7 : 3) + Math.floor(h() * 6), heures = [];
    for (let k = 0; k < nb; k++) heures.push(8 * 60 + Math.floor(h() * 660));
    heures.sort((a, b) => a - b).forEach(mn => {
      const items = {}, n = 1 + Math.floor(h() * 3);
      for (let k = 0; k < n; k++) { const p = prods[poids[Math.floor(h() * poids.length)]]; items[p.id] = { id: p.id, nom: p.nom, q: p.pv > 9000 ? 1 : 1 + Math.floor(h() * 3), pu: p.pv, pa: p.pa }; }
      const v = { t: d.getTime() + mn * 6e4, client: clients[Math.floor(h() * clients.length)], tel: "", pay: PAIES[[0, 0, 0, 1, 1, 2, 3, 4][Math.floor(h() * 8)]], rem: 0, items: Object.values(items), st: h() < .05 ? "credit" : "payee" };
      if (v.t < Date.now()) ventes.push(v);
    });
  }
  ventes.forEach((v, i) => v.n = i + 1);
  return { v: 1, prods, ventes, panier: {}, devise: "FC",
    reg: { nom: "Officine pharmaceutique BANGAPHAR", tel: "+243 977 777 612", adr: "", rccm: "", taux: 2300, tva: 0, msg: "Votre santé, notre priorité. Merci de votre confiance." } };
}
