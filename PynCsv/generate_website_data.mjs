import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildLabelers } from "./update_labels.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseCsv(filePath) {
  const text = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((value) => value !== "")) rows.push(row);
  }

  const headers = rows.shift();
  return rows.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]))
  );
}

function number(value) {
  if (value === "" || value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const scoreRows = parseCsv(path.join(root, "PynCsv", "scoring_menu_provinsi.csv"));
// Relative (tertile) labels — see update_labels.mjs.
const labels = buildLabelers(scoreRows);
const interestScore = labels.interest;
const competitionLevel = labels.competition;
const provinceData = {};

for (const row of scoreRows) {
  if (!provinceData[row.Nama_Provinsi]) provinceData[row.Nama_Provinsi] = [];
  provinceData[row.Nama_Provinsi].push({
    name: row.Menu,
    category: row.Kategori,
    score: number(row.Final_Score),
    cost: number(row.HPP),
    sellPrice: number(row.Harga_Jual),
    margin: number(row.Gross_Margin),
    dailyExpenditure: number(row.Pengeluaran_Harian),
    gnn: number(row.GNN_Score),
    interest: interestScore(number(row.GNN_Score)),
    competition: competitionLevel(number(row.Competition_Score)),
    availability: number(row.Ingredient_Availability_Score),
    actualIngredients: number(row.Bahan_Aktual),
    proxyIngredients: number(row.Bahan_Proxy),
    unknownIngredients: number(row.Bahan_Tanpa_Data),
    competitorCount: number(row.UMKM_Count),
    affordabilityRatio: number(row.Affordability_Ratio),
    status: row.Data_Status,
    rank: number(row.Peringkat_Provinsi),
  });
}

for (const province of Object.keys(provinceData)) {
  const scored = provinceData[province].filter((item) => item.score != null);
  const categories = ["All", ...[...new Set(scored.map((item) => item.category))]];
  provinceData[province] = { all: {}, categories: {} };

  for (const category of categories) {
    const source = category === "All"
      ? scored
      : scored.filter((item) => item.category === category);
    const top = [...source].sort((a, b) => b.score - a.score).slice(0, 3);
    if (category === "All") provinceData[province].all = top;
    else provinceData[province].categories[category] = top;
  }
}

const comboRows = parseCsv(path.join(root, "PynCsv", "combo_menu.csv"));
const comboData = {};
for (const row of comboRows) {
  if (!comboData[row.Menu]) comboData[row.Menu] = [];
  comboData[row.Menu].push({
    rank: Number(row.Combo_Ke),
    name: row.Isi_Combo,
    proof: number(row.Skor_Bukti_GoFood),
    basis: row.Dasar_Kecocokan,
    normalPrice: number(row.Harga_Normal),
    suggestedPrice: number(row.Harga_Combo_Saran),
    detail: row.Rincian_Bukti,
  });
}

const forecastRows = parseCsv(
  path.join(root, "PynCsv", "forecast_food_beverage_best_model_long.csv")
);
const forecastData = {};
for (const row of forecastRows) {
  if (!forecastData[row.Candidate]) {
    forecastData[row.Candidate] = {
      group: row.Group,
      model: row["Selected Model"],
      forecast: [],
    };
  }
  forecastData[row.Candidate].forecast.push({
    month: row.Time,
    forecast: number(row.Forecast),
  });
}

const umkmRows = parseCsv(path.join(root, "PynCsv", "umkm_clean.csv"));
const umkmData = {};
for (const row of umkmRows) {
  if (!umkmData[row.Provinsi]) {
    umkmData[row.Provinsi] = { total: 0, categories: {} };
  }
  umkmData[row.Provinsi].total += 1;

  const product = `${row.Produk} ${row["Jenis Usaha"]}`.toLowerCase();
  let category = "Makanan Berat";
  if (/kopi|minuman|jus|teh|susu|milk|thai|smooth|es\b/.test(product)) {
    category = "Minuman";
  } else if (/kue|roti|gorengan|jajan|dessert|manisan/.test(product)) {
    category = "Camilan";
  }
  umkmData[row.Provinsi].categories[category] =
    (umkmData[row.Provinsi].categories[category] || 0) + 1;
}

const edgeRows = parseCsv(
  path.join(root, "PynCsv", "edge_umkm_menu_detail_final.csv")
);
const competitorData = {};
for (const row of edgeRows) {
  if (!competitorData[row.Provinsi]) competitorData[row.Provinsi] = {};
  if (!competitorData[row.Provinsi][row.Menu]) {
    competitorData[row.Provinsi][row.Menu] = new Set();
  }
  competitorData[row.Provinsi][row.Menu].add(row.UMKM_ID);
}

const competitorOutput = {};
for (const province of Object.keys(competitorData)) {
  competitorOutput[province] = {};
  for (const menu of Object.keys(competitorData[province])) {
    // share = UMKM offering this menu / all UMKM in the province (umkm.json total)
    const count = competitorData[province][menu].size;
    const total = umkmData[province]?.total;
    competitorOutput[province][menu] = {
      count,
      share: total ? count / total : null,
    };
  }
}

// Optional: `node generate_website_data.mjs <outDir>` writes elsewhere (for diffing).
const dataDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, "src", "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(
  path.join(dataDir, "scoring.json"),
  JSON.stringify(provinceData, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(dataDir, "combo.json"),
  JSON.stringify(comboData, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(dataDir, "forecast.json"),
  JSON.stringify(forecastData, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(dataDir, "umkm.json"),
  JSON.stringify(umkmData, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(dataDir, "competitor.json"),
  JSON.stringify(competitorOutput, null, 2),
  "utf8"
);

console.log(
  `Generated data for ${Object.keys(provinceData).length} provinces, ` +
  `${comboRows.length} combo rows`
);
