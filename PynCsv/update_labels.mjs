// Re-derives the "interest" and "competition" labels in src/data/scoring.json
// from PynCsv/scoring_menu_provinsi.csv, without touching any other field.
// Run: node PynCsv/update_labels.mjs
//
// Labels are relative (tertiles over every province x menu row in the CSV):
//   interest    <- GNN_Score          : top third "Growing", middle "Stable", bottom "Low"
//   competition <- Competition_Score  : higher score = fewer competing UMKM, so
//                  top third "Low", middle "Moderate", bottom "High";
//                  rows without UMKM data -> "No data".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readCsv(file) {
  const lines = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""]));
  });
}
const num = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const quantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  return sorted[lo] + (sorted[Math.ceil(pos)] - sorted[lo]) * (pos - lo);
};

export function buildLabelers(rows) {
  const gnn = rows.map((r) => num(r.GNN_Score)).filter((v) => v != null).sort((a, b) => a - b);
  const comp = rows.map((r) => num(r.Competition_Score)).filter((v) => v != null).sort((a, b) => a - b);
  const g = [quantile(gnn, 1 / 3), quantile(gnn, 2 / 3)];
  const c = [quantile(comp, 1 / 3), quantile(comp, 2 / 3)];
  return {
    thresholds: { gnn: g, competitionScore: c },
    interest: (score) => (score == null ? "No data" : score >= g[1] ? "Growing" : score >= g[0] ? "Stable" : "Low"),
    competition: (score) => (score == null ? "No data" : score >= c[1] ? "Low" : score >= c[0] ? "Moderate" : "High"),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = readCsv(path.join(root, "PynCsv", "scoring_menu_provinsi.csv"));
  const label = buildLabelers(rows);
  const byKey = new Map(rows.map((r) => [`${r.Nama_Provinsi}|${r.Menu}`, r]));

  const file = path.join(root, "src", "data", "scoring.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const counts = { interest: {}, competition: {} };
  let missing = 0;
  for (const [province, entry] of Object.entries(data)) {
    const lists = [entry.all, ...Object.values(entry.categories)];
    for (const list of lists)
      for (const item of list) {
        const row = byKey.get(`${province}|${item.name}`);
        if (!row) {
          missing++;
          continue;
        }
        item.interest = label.interest(num(row.GNN_Score));
        item.competition = label.competition(num(row.Competition_Score));
        if (item.competitorCount == null) item.competitorCount = num(row.UMKM_Count);
        counts.interest[item.interest] = (counts.interest[item.interest] ?? 0) + 1;
        counts.competition[item.competition] = (counts.competition[item.competition] ?? 0) + 1;
      }
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  console.log("thresholds", label.thresholds);
  console.log("labels written", counts, "rows not found in CSV:", missing);
}
