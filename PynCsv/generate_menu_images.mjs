// Generates flat top-down food illustrations (SVG) for every menu candidate and
// every combo menu in src/data, written to public/images/{menu,combo}/<slug>.svg.
// Run: node PynCsv/generate_menu_images.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));

export const slugify = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ---------------------------------------------------------------- utilities
let R = Math.random;
function seed(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  R = () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = (a, b) => a + R() * (b - a);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const f = (n) => Math.round(n * 10) / 10;
let uid = 0;
const id = (p) => `${p}${uid++}`;

function smooth(pts, closed = true) {
  const n = pts.length;
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[closed ? (i + 1) % n : i + 1];
    const p3 = pts[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}
function blobPath(cx, cy, rx, ry, irr = 0.12, n = 9, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const k = 1 + (R() * 2 - 1) * irr;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}
const attrs = (o = {}) =>
  Object.entries(o)
    .filter(([, v]) => v != null && v !== false)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
const blob = (cx, cy, rx, ry, fill, o = {}) => {
  const { irr = 0.12, n = 9, rot = 0, ...rest } = o;
  return `<path d="${blobPath(cx, cy, rx, ry, irr, n, rot)}" ${attrs({ fill, ...rest })}/>`;
};
const circle = (cx, cy, r, fill, o = {}) =>
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${attrs({ fill, ...o })}/>`;
const ellipse = (cx, cy, rx, ry, fill, rot = 0, o = {}) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" ${attrs({ fill, transform: rot ? `rotate(${f(rot)} ${f(cx)} ${f(cy)})` : null, ...o })}/>`;
const rect = (cx, cy, w, h, fill, rot = 0, rx = 3, o = {}) =>
  `<rect x="${f(cx - w / 2)}" y="${f(cy - h / 2)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}" ${attrs({ fill, transform: rot ? `rotate(${f(rot)} ${f(cx)} ${f(cy)})` : null, ...o })}/>`;
const g = (content, o = {}) => `<g ${attrs(o)}>${content}</g>`;
const at = (x, y, s, content, rot = 0) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${s})${rot ? ` rotate(${rot})` : ""}">${content}</g>`;
// place a 200-box drawing centred at (x, y) with scale s
const place = (x, y, s, content, rot = 0) =>
  at(x, y, s, `<g transform="translate(-100 -100)">${content}</g>`, rot);

function scatter(n, cx, cy, r, fn, minR = 0) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2;
    const d = Math.sqrt(rand((minR / r) ** 2, 1)) * r;
    out += fn(cx + Math.cos(a) * d, cy + Math.sin(a) * d, i, a);
  }
  return out;
}
function clipTo(shapePath, content) {
  const cid = id("c");
  return `<clipPath id="${cid}"><path d="${shapePath}"/></clipPath><g clip-path="url(#${cid})">${content}</g>`;
}
const circlePath = (cx, cy, r) =>
  `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0Z`;

// shared defs used in every file
const DEFS = `<defs>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#243247" flood-opacity=".22"/></filter>
<filter id="sh2" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#3a2210" flood-opacity=".28"/></filter>
<radialGradient id="gIn" cx="50%" cy="42%" r="55%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".22"/></radialGradient>
<radialGradient id="gLit" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#fff" stop-opacity=".38"/><stop offset="55%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".16"/></radialGradient>
<linearGradient id="gGloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>`;
const lit = (d) => `<path d="${d}" fill="url(#gLit)"/>`;

// ---------------------------------------------------------------- vessels
const plate = (r = 92, c = "#fffdf9", rim = "#ebe4d8") =>
  g(circle(100, 100, r, c), { filter: "url(#sh)" }) +
  circle(100, 100, r * 0.76, "#fff", { stroke: rim, "stroke-width": 1.6 }) +
  `<path d="M${f(100 - r * 0.88)},${f(100 - r * 0.2)}A${f(r * 0.9)},${f(r * 0.9)} 0 0 1 ${f(100 - r * 0.2)},${f(100 - r * 0.88)}" stroke="#fff" stroke-width="4" fill="none" opacity=".9"/>`;
const bowl = (liquid, r = 88, body = "#fffdf9", band = "#d9c9b0") =>
  g(circle(100, 100, r, body), { filter: "url(#sh)" }) +
  circle(100, 100, r - 3, "none", { stroke: band, "stroke-width": 2.2, "stroke-dasharray": "1 5", "stroke-linecap": "round" }) +
  circle(100, 100, r * 0.86, liquid) +
  circle(100, 100, r * 0.86, "url(#gIn)");
const leaf = (rot = -10) =>
  g(
    `<path d="M14,40 Q100,6 186,40 Q196,100 186,160 Q100,194 14,160 Q4,100 14,40Z" fill="#4f8a3a"/>` +
      `<path d="M14,40 Q100,6 186,40 Q196,100 186,160 Q100,194 14,160 Q4,100 14,40Z" fill="url(#gLit)"/>` +
      `<path d="M10,100 H190" stroke="#8cbf62" stroke-width="3"/>` +
      Array.from({ length: 13 }, (_, i) => {
        const x = 22 + i * 12.5;
        return `<path d="M${x},100 L${x + 18},${24 + Math.abs(i - 6) * 2} M${x},100 L${x + 18},${176 - Math.abs(i - 6) * 2}" stroke="#6aa44c" stroke-width="1.2" opacity=".7"/>`;
      }).join(""),
    { transform: `rotate(${rot} 100 100)`, filter: "url(#sh)" },
  );
const basket = () =>
  g(circle(100, 100, 92, "#c4904f"), { filter: "url(#sh)" }) +
  Array.from({ length: 7 }, (_, i) => circle(100, 100, 90 - i * 3, "none", { stroke: i % 2 ? "#a8763b" : "#d9a865", "stroke-width": 2.2 })).join("") +
  g(`<path d="M30,52 L148,26 L174,146 L56,172Z" fill="#f7f0e2"/>` + circle(90, 110, 22, "#efe0c2", { opacity: 0.7 }) + circle(130, 70, 14, "#efe0c2", { opacity: 0.6 }), { transform: "rotate(8 100 100)" });
const board = () =>
  g(rect(100, 104, 184, 140, "#c99a62", -6, 16), { filter: "url(#sh)" }) +
  g(Array.from({ length: 6 }, (_, i) => `<path d="M12,${52 + i * 20} q90,${rand(-6, 6)} 176,0" stroke="#b08048" stroke-width="1.4" fill="none" opacity=".6"/>`).join(""), { transform: "rotate(-6 100 104)" });
const glass = (liquid, o = {}) => {
  const { r = 66, ice = 3, straw = null, garnish = "", foam = null, extra = "" } = o;
  let s = g(circle(100, 100, r + 8, "#f6fafb", { stroke: "#d8e4e8", "stroke-width": 2 }), { filter: "url(#sh)" });
  s += circle(100, 100, r, liquid) + circle(100, 100, r, "url(#gIn)");
  if (foam) s += blob(100, 100, r * 0.8, r * 0.8, foam, { irr: 0.06, n: 12, opacity: 0.9 });
  s += extra;
  for (let i = 0; i < ice; i++) {
    const a = (i / ice) * Math.PI * 2 + 0.6;
    s += rect(100 + Math.cos(a) * r * 0.42, 100 + Math.sin(a) * r * 0.42, 30, 28, "#fff", rand(-30, 30), 7, { opacity: 0.42, stroke: "#fff", "stroke-width": 1.5 });
  }
  s += garnish;
  if (straw) s += circle(128, 78, 7, "none", { stroke: straw, "stroke-width": 5 }) + circle(128, 78, 3.5, "#00000033");
  s += `<path d="M${100 - r - 4},100 A${r + 4},${r + 4} 0 0 1 100,${96 - r}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`;
  return s;
};
const cup = (liquid, art = "") =>
  g(circle(100, 104, 90, "#fffdf9"), { filter: "url(#sh)" }) +
  circle(100, 104, 64, "none", { stroke: "#ebe4d8", "stroke-width": 1.5 }) +
  rect(166, 100, 34, 16, "#fffdf9", 0, 8, { stroke: "#e4dccd", "stroke-width": 1.5 }) +
  g(circle(100, 100, 58, "#fffdf9", { stroke: "#e8e0d2", "stroke-width": 1.5 }), { filter: "url(#sh2)" }) +
  circle(100, 100, 49, liquid) +
  circle(100, 100, 49, "url(#gIn)") +
  art +
  rect(52, 150, 50, 7, "#cfc4b2", 35, 3.5);
const citrus = (cx, cy, r, peel, flesh) =>
  circle(cx, cy, r, peel) + circle(cx, cy, r * 0.84, "#fff8e6") + circle(cx, cy, r * 0.76, flesh) +
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<path d="M${cx},${cy} L${f(cx + Math.cos(a) * r * 0.76)},${f(cy + Math.sin(a) * r * 0.76)}" stroke="#fff8e6" stroke-width="1.6"/>`;
  }).join("") + circle(cx, cy, r * 0.12, "#fff8e6");
const heartArt = (c = "#f7ecda") =>
  `<path d="M100,124 C70,104 72,80 88,80 C96,80 100,88 100,92 C100,88 104,80 112,80 C128,80 130,104 100,124Z" fill="${c}"/>` +
  `<path d="M100,124 V140" stroke="${c}" stroke-width="3"/>`;

// ---------------------------------------------------------------- foods
const grains = (cx, cy, r, n, col = "#fff", stroke = "rgba(80,60,30,.10)") =>
  scatter(n, cx, cy, r, (x, y) => ellipse(x, y, 3.4, 1.5, col, rand(0, 180), { stroke, "stroke-width": 0.7 }));
const rice = (cx, cy, r, col = "#fbf8f0", grain = "#fff") =>
  blob(cx, cy + 3, r, r * 0.94, "rgba(60,40,20,.12)", { irr: 0.07, n: 10 }) +
  blob(cx, cy, r, r * 0.94, col, { irr: 0.07, n: 10 }) +
  grains(cx, cy, r * 0.92, Math.round((r * r) / 14), grain) +
  lit(circlePath(cx, cy, r));
const friedRice = (cx, cy, r) =>
  blob(cx, cy, r, r * 0.92, "#c98538", { irr: 0.08, n: 11 }) +
  grains(cx, cy, r * 0.92, Math.round((r * r) / 12), "#dc9d4f", "rgba(90,40,10,.25)") +
  scatter(14, cx, cy, r * 0.85, (x, y) => rect(x, y, 4, 3, "#f4cf5d", rand(0, 90), 1)) +
  scatter(12, cx, cy, r * 0.85, (x, y) => circle(x, y, 2.2, "#5f9a3a")) +
  scatter(8, cx, cy, r * 0.8, (x, y) => rect(x, y, 5, 3, "#c74b36", rand(0, 90), 1)) +
  lit(circlePath(cx, cy, r));
const friedChicken = (cx, cy, s = 1, base = "#c8843a") => {
  let o = blob(cx, cy + 3 * s, 34 * s, 26 * s, "rgba(60,30,10,.25)", { irr: 0.15 });
  o += blob(cx, cy, 34 * s, 26 * s, base, { irr: 0.15, n: 10, rot: rand(0, 3) });
  o += scatter(22, cx, cy, 27 * s, (x, y) => circle(x, y, rand(3, 6.5) * s, pick(["#d99a4c", "#b8732e", "#e3ad5e", "#c27b32"])));
  return o + lit(blobPath(cx, cy, 34 * s, 26 * s, 0.05, 10));
};
const geprek = (cx, cy, s = 1) =>
  friedChicken(cx, cy, s, "#c98a3e") +
  blob(cx + 3 * s, cy - 2 * s, 22 * s, 15 * s, "#cf3b26", { irr: 0.3, n: 11, opacity: 0.95 }) +
  scatter(16, cx + 3 * s, cy - 2 * s, 16 * s, (x, y) => ellipse(x, y, 1.8 * s, 1 * s, "#f3c454", rand(0, 180))) +
  scatter(6, cx + 3 * s, cy - 2 * s, 15 * s, (x, y) => circle(x, y, 1.8 * s, "#fbe7c8"));
const ayamBakar = (cx, cy, s = 1, rot = -20) =>
  g(
    rect(cx + 40 * s, cy, 24 * s, 9 * s, "#f1e4cc", 0, 4 * s) + circle(cx + 52 * s, cy - 5 * s, 6 * s, "#f6ecda") + circle(cx + 52 * s, cy + 5 * s, 6 * s, "#f6ecda") +
      blob(cx, cy + 3 * s, 40 * s, 27 * s, "rgba(40,15,5,.3)", { irr: 0.08 }) +
      blob(cx, cy, 40 * s, 27 * s, "#8e3f1b", { irr: 0.08, n: 10 }) +
      Array.from({ length: 5 }, (_, i) => `<path d="M${f(cx - 28 * s + i * 13 * s)},${f(cy - 20 * s)} l${f(10 * s)},${f(40 * s)}" stroke="#3a1608" stroke-width="${f(3.4 * s)}" stroke-linecap="round" opacity=".75"/>`).join("") +
      ellipse(cx - 8 * s, cy - 9 * s, 18 * s, 7 * s, "#f0a65a", -10, { opacity: 0.35 }) +
      scatter(10, cx, cy, 22 * s, (x, y) => circle(x, y, 1.4 * s, "#c9642a")),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const friedEgg = (cx, cy, s = 1) =>
  blob(cx, cy, 30 * s, 26 * s, "#e8c486", { irr: 0.2, n: 11 }) +
  blob(cx, cy, 27 * s, 23 * s, "#fffdf6", { irr: 0.17, n: 11 }) +
  circle(cx + 2 * s, cy - 1 * s, 10 * s, "#f5a91c") +
  circle(cx - 1 * s, cy - 4 * s, 3.2 * s, "#ffd77a");
const halfEgg = (cx, cy, s = 1, rot = 0, white = "#fffdf6", yolk = "#f4ad22") =>
  ellipse(cx, cy, 15 * s, 11 * s, white, rot, { stroke: "rgba(0,0,0,.08)" }) + circle(cx, cy, 6.5 * s, yolk) + circle(cx - 2 * s, cy - 2 * s, 1.8 * s, "#ffe3a0");
const tempe = (cx, cy, s = 1, rot = 0, col = "#c98b3d") =>
  g(
    rect(cx, cy + 2 * s, 36 * s, 22 * s, "rgba(60,30,10,.25)", 0, 4 * s) + rect(cx, cy, 36 * s, 22 * s, col, 0, 4 * s) +
      scatter(18, cx, cy, 13 * s, (x, y) => ellipse(x, y, 2.6 * s, 2 * s, "#e7bd72", rand(0, 180))) + lit(`M${cx - 18 * s},${cy - 11 * s}h${36 * s}v${22 * s}h${-36 * s}Z`),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const tahu = (cx, cy, s = 1, rot = 0, col = "#d79b40") =>
  g(rect(cx, cy + 2 * s, 26 * s, 26 * s, "rgba(60,30,10,.25)", 0, 6 * s) + rect(cx, cy, 26 * s, 26 * s, col, 0, 6 * s) + rect(cx, cy, 17 * s, 17 * s, "#eec27a", 0, 4 * s, { opacity: 0.55 }), {
    transform: `rotate(${rot} ${f(cx)} ${f(cy)})`,
  });
const mendoan = (cx, cy, s = 1, rot = 0) =>
  g(
    blob(cx, cy + 2 * s, 40 * s, 26 * s, "rgba(60,30,10,.2)", { irr: 0.08 }) + blob(cx, cy, 40 * s, 26 * s, "#d8b360", { irr: 0.1, n: 10 }) +
      scatter(14, cx, cy, 20 * s, (x, y) => ellipse(x, y, 3 * s, 2.2 * s, "#f0dca4", rand(0, 180))) +
      scatter(12, cx, cy, 24 * s, (x, y) => rect(x, y, 5 * s, 1.6 * s, "#5d8f37", rand(0, 180), 0.8)),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const bakwan = (cx, cy, s = 1) =>
  blob(cx, cy + 3 * s, 30 * s, 28 * s, "rgba(60,30,10,.25)", { irr: 0.2 }) +
  blob(cx, cy, 30 * s, 28 * s, "#cf8f36", { irr: 0.24, n: 13 }) +
  scatter(14, cx, cy, 24 * s, (x, y) => rect(x, y, 9 * s, 2.2 * s, "#ea7a2c", rand(0, 180), 1)) +
  scatter(10, cx, cy, 24 * s, (x, y) => rect(x, y, 7 * s, 2.2 * s, "#7aa33f", rand(0, 180), 1)) +
  scatter(16, cx, cy, 26 * s, (x, y) => circle(x, y, rand(1.5, 3.4) * s, "#e4ac58")) +
  lit(circlePath(cx, cy, 30 * s));
const cireng = (cx, cy, s = 1) =>
  blob(cx, cy + 2 * s, 28 * s, 21 * s, "rgba(60,30,10,.18)", { irr: 0.15 }) +
  blob(cx, cy, 28 * s, 21 * s, "#ecd6a2", { irr: 0.15, n: 10 }) +
  scatter(10, cx, cy, 18 * s, (x, y) => circle(x, y, rand(2, 4) * s, "#dcb979", { opacity: 0.8 })) +
  lit(circlePath(cx, cy, 26 * s));
const roll = (cx, cy, s = 1, rot = 0, col = "#d28a35", len = 64) =>
  g(
    rect(cx, cy + 3 * s, len * s, 20 * s, "rgba(60,30,10,.25)", 0, 10 * s) + rect(cx, cy, len * s, 20 * s, col, 0, 10 * s) +
      Array.from({ length: 5 }, (_, i) => `<path d="M${f(cx - len * 0.36 * s + i * len * 0.17 * s)},${f(cy - 10 * s)} l${f(-6 * s)},${f(20 * s)}" stroke="#a8641f" stroke-width="${f(1.4 * s)}" opacity=".6"/>`).join("") +
      scatter(10, cx, cy, 9 * s, (x, y) => circle(x + rand(-20, 20) * s, y, 1.6 * s, "#eab565")) +
      rect(cx, cy - 4 * s, len * 0.8 * s, 5 * s, "#fff", 0, 2.5 * s, { opacity: 0.2 }),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const pangsitGoreng = (cx, cy, s = 1, rot = 0) =>
  g(
    blob(cx, cy, 22 * s, 18 * s, "#e1a54a", { irr: 0.28, n: 8 }) + blob(cx, cy, 11 * s, 9 * s, "#c8812e", { irr: 0.2 }) + scatter(6, cx, cy, 16 * s, (x, y) => circle(x, y, 1.6 * s, "#f3cd86")),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const kerupuk = (cx, cy, s = 1, col = "#f6e9cc") =>
  blob(cx, cy + 2 * s, 28 * s, 26 * s, "rgba(60,40,20,.15)", { irr: 0.15 }) +
  blob(cx, cy, 28 * s, 26 * s, col, { irr: 0.16, n: 15 }) +
  scatter(14, cx, cy, 22 * s, (x, y) => circle(x, y, rand(1.5, 4) * s, "#e7d2a6", { opacity: 0.8 })) +
  blob(cx, cy, 18 * s, 16 * s, "none", { irr: 0.2, n: 12, stroke: "#ead6ab", "stroke-width": 1.2 * s });
const cucumber = (cx, cy, r = 9) =>
  circle(cx, cy, r, "#3f7d33") + circle(cx, cy, r * 0.84, "#d7ecb8") + circle(cx, cy, r * 0.42, "#bfdc98") +
  Array.from({ length: 3 }, (_, i) => ellipse(cx + Math.cos(i * 2.1) * r * 0.25, cy + Math.sin(i * 2.1) * r * 0.25, r * 0.12, r * 0.07, "#f2f8e4", i * 120));
const tomato = (cx, cy, r = 9) =>
  circle(cx, cy, r, "#d8392b") + circle(cx, cy, r * 0.8, "#ec5b45") +
  Array.from({ length: 3 }, (_, i) => ellipse(cx + Math.cos(i * 2.1) * r * 0.42, cy + Math.sin(i * 2.1) * r * 0.42, r * 0.28, r * 0.18, "#f7c06a", i * 120 + 90));
const basil = (cx, cy, s = 1, rot = 0, col = "#3f7f2e") =>
  ellipse(cx, cy, 12 * s, 5 * s, col, rot) + `<path d="M${f(cx - 11 * s * Math.cos((rot * Math.PI) / 180))},${f(cy - 11 * s * Math.sin((rot * Math.PI) / 180))} L${f(cx + 11 * s * Math.cos((rot * Math.PI) / 180))},${f(cy + 11 * s * Math.sin((rot * Math.PI) / 180))}" stroke="#7fb257" stroke-width="${f(0.9 * s)}"/>`;
const cabbage = (cx, cy, s = 1, rot = 0) =>
  g(
    blob(cx, cy, 26 * s, 20 * s, "#dbeebf", { irr: 0.1 }) +
      Array.from({ length: 4 }, (_, i) => `<path d="M${f(cx - 20 * s)},${f(cy - 12 * s + i * 8 * s)} q${f(20 * s)},${f(-6 * s)} ${f(40 * s)},${f(2 * s)}" stroke="#a9cf7f" stroke-width="${f(1.6 * s)}" fill="none"/>`).join(""),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const greenBeans = (cx, cy, s = 1, rot = 0) =>
  g(Array.from({ length: 4 }, (_, i) => rect(cx, cy - 6 * s + i * 4 * s, 46 * s, 3.4 * s, "#4e9136", rand(-6, 6), 1.7 * s)).join(""), { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` });
const sambalDish = (cx, cy, s = 1, col = "#c8321f", kind = "bawang") => {
  let o = g(circle(cx, cy, 20 * s, "#fffdf9", { stroke: "#e8dfcf", "stroke-width": 1.2 }), { filter: "url(#sh2)" });
  o += blob(cx, cy, 15 * s, 14 * s, col, { irr: 0.12, n: 10 });
  if (kind === "kacang") o += scatter(12, cx, cy, 11 * s, (x, y) => ellipse(x, y, 2.2 * s, 1.5 * s, "#c88a4c", rand(0, 180)));
  else if (kind === "kecap") o += scatter(6, cx, cy, 10 * s, (x, y) => circle(x, y, 2.4 * s, "#d8342a") + circle(x, y, 1 * s, "#f3d36a"));
  else o += scatter(14, cx, cy, 11 * s, (x, y) => ellipse(x, y, 1.5 * s, 0.9 * s, kind === "ijo" ? "#e9e2a8" : "#f3c454", rand(0, 180))) + scatter(5, cx, cy, 10 * s, (x, y) => circle(x, y, 1.6 * s, "#fbeede"));
  return o + ellipse(cx - 5 * s, cy - 5 * s, 5 * s, 2.4 * s, "#fff", -30, { opacity: 0.35 });
};
const peanuts = (cx, cy, r, n = 12) => scatter(n, cx, cy, r, (x, y) => ellipse(x, y, 3.4, 2.4, "#c4874a", rand(0, 180)) + ellipse(x - 0.8, y - 0.6, 1.8, 1.2, "#e2b17a", 0));
const teri = (cx, cy, r, n = 14) =>
  scatter(n, cx, cy, r, (x, y) => `<path d="M${f(x)},${f(y)} q${f(rand(3, 5))},${f(rand(-4, 4))} ${f(rand(8, 10))},${f(rand(-1, 1))}" stroke="#b08654" stroke-width="2.6" stroke-linecap="round" fill="none"/>`);
const noodles = (cx, cy, r, col = "#f1cf6a", dark = "#d6a843", n = 34, w = 3.2) => {
  const shape = blobPath(cx, cy, r, r * 0.94, 0.06, 10);
  let lines = "";
  for (let i = 0; i < n; i++) {
    let x = cx + rand(-r, r), y = cy + rand(-r, r), a = rand(0, Math.PI * 2);
    const pts = [[x, y]];
    for (let k = 0; k < 6; k++) {
      a += rand(-1.1, 1.1);
      x += Math.cos(a) * r * 0.32;
      y += Math.sin(a) * r * 0.32;
      pts.push([x, y]);
    }
    const d = smooth(pts, false);
    lines += `<path d="${d}" stroke="${dark}" stroke-width="${w + 1.4}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  }
  return `<path d="${shape}" fill="${dark}"/>` + clipTo(shape, lines) + lit(shape);
};
const meatball = (cx, cy, r = 11, col = "#9e7c5d") =>
  circle(cx, cy + 1.5, r, "rgba(40,20,10,.3)") + circle(cx, cy, r, col) + scatter(8, cx, cy, r * 0.8, (x, y) => circle(x, y, r * 0.09, "#7a5a40")) + circle(cx - r * 0.35, cy - r * 0.35, r * 0.3, "#fff", { opacity: 0.25 });
const shredded = (cx, cy, r, n = 22, col = "#ebc98d") =>
  scatter(n, cx, cy, r, (x, y) => rect(x, y, rand(8, 14), 3.2, col, rand(0, 180), 1.6, { stroke: "#cfa25e", "stroke-width": 0.6 }));
const scallion = (cx, cy, r, n = 14) => scatter(n, cx, cy, r, (x, y) => circle(x, y, 2.3, "none", { stroke: "#5fa046", "stroke-width": 1.6 }));
const shallot = (cx, cy, r, n = 16) => scatter(n, cx, cy, r, (x, y) => `<path d="M${f(x)},${f(y)} q2,-3 4,0" stroke="#9c5a22" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
const celery = (cx, cy, r, n = 8) => scatter(n, cx, cy, r, (x, y) => blob(x, y, 3.4, 2.6, "#4f9a3a", { irr: 0.3, n: 6 }));
const sprouts = (cx, cy, r, n = 16) =>
  scatter(n, cx, cy, r, (x, y) => {
    const a = rand(0, 6.28);
    return `<path d="M${f(x)},${f(y)} q${f(Math.cos(a) * 6)},${f(Math.sin(a) * 6 - 3)} ${f(Math.cos(a) * 12)},${f(Math.sin(a) * 12)}" stroke="#f6f1df" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + circle(x, y, 2, "#e6d36a");
  });
const lime = (cx, cy, s = 1, rot = 0) =>
  g(`<path d="M${cx - 14 * s},${cy} A${14 * s},${14 * s} 0 0 1 ${cx + 14 * s},${cy}Z" fill="#5f9e2f"/><path d="M${cx - 12 * s},${cy} A${12 * s},${12 * s} 0 0 1 ${cx + 12 * s},${cy}Z" fill="#cde58e"/>`, {
    transform: `rotate(${rot} ${f(cx)} ${f(cy)})`,
  });
const chili = (cx, cy, s = 1, rot = 0, col = "#2f8a2f") =>
  g(`<path d="M${cx - 16 * s},${cy} Q${cx},${cy - 7 * s} ${cx + 16 * s},${cy - 2 * s} Q${cx},${cy + 5 * s} ${cx - 16 * s},${cy}Z" fill="${col}"/>` + rect(cx - 18 * s, cy, 5 * s, 2.4 * s, "#5d7d2a", 0, 1), {
    transform: `rotate(${rot} ${f(cx)} ${f(cy)})`,
  });
const beefChunks = (cx, cy, r, n, col = "#4a2614", hi = "#7a3d1d") =>
  scatter(n, cx, cy, r, (x, y) => blob(x, y + 2, 11, 9, "rgba(30,10,0,.3)", { irr: 0.3, n: 7 }) + blob(x, y, 11, 9, col, { irr: 0.3, n: 7 }) + scatter(4, x, y, 6, (a, b) => circle(a, b, 1.3, hi)));
const broth = (cx, cy, r, col, dots = "#fff") =>
  circle(cx, cy, r, col) + scatter(14, cx, cy, r * 0.9, (x, y) => ellipse(x, y, rand(1.5, 4), rand(1.2, 3), dots, 0, { opacity: 0.28 }));
const carrot = (cx, cy, r = 6) => circle(cx, cy, r, "#e9772b") + circle(cx, cy, r * 0.55, "#f39a4e");
const broccoli = (cx, cy, s = 1) => rect(cx, cy + 6 * s, 6 * s, 10 * s, "#9cc46a", 0, 2) + Array.from({ length: 5 }, (_, i) => circle(cx + Math.cos(i * 1.26) * 6 * s, cy - 2 * s + Math.sin(i * 1.26) * 5 * s, 5.5 * s, i % 2 ? "#3d7d2c" : "#4f9238")).join("");
const cauliflower = (cx, cy, s = 1) => Array.from({ length: 5 }, (_, i) => circle(cx + Math.cos(i * 1.26) * 5 * s, cy + Math.sin(i * 1.26) * 4 * s, 5.5 * s, i % 2 ? "#f3ecd6" : "#e9e0c4")).join("");
const sausage = (cx, cy, r = 6) => circle(cx, cy, r, "#b9583e") + circle(cx, cy, r * 0.8, "#e59a83");
const shrimp = (cx, cy, s = 1, rot = 0) =>
  g(`<path d="M${cx - 10 * s},${cy} a${10 * s},${10 * s} 0 1 1 ${10 * s},${10 * s}" stroke="#ef8a62" stroke-width="${7 * s}" fill="none" stroke-linecap="round"/><path d="M${cx - 10 * s},${cy} a${10 * s},${10 * s} 0 1 1 ${10 * s},${10 * s}" stroke="#f7c0a2" stroke-width="${2 * s}" fill="none" stroke-dasharray="2 3"/>`, {
    transform: `rotate(${rot} ${f(cx)} ${f(cy)})`,
  });
const bokchoy = (cx, cy, s = 1, rot = 0) =>
  g(`<path d="M${cx - 26 * s},${cy} Q${cx},${cy - 16 * s} ${cx + 26 * s},${cy} Q${cx},${cy + 16 * s} ${cx - 26 * s},${cy}Z" fill="#3e8a35"/>` + rect(cx - 12 * s, cy, 26 * s, 8 * s, "#cfe6a8", 0, 4 * s), {
    transform: `rotate(${rot} ${f(cx)} ${f(cy)})`,
  });
const wonton = (cx, cy, s = 1) => blob(cx, cy, 20 * s, 17 * s, "#f5ecd6", { irr: 0.3, n: 9, opacity: 0.95 }) + circle(cx, cy, 8 * s, "#e7a98f") + blob(cx, cy, 20 * s, 17 * s, "none", { irr: 0.3, n: 9, stroke: "#e2d4b4", "stroke-width": 1 });
const siomayDim = (cx, cy, s = 1) =>
  circle(cx, cy + 2 * s, 17 * s, "rgba(60,40,20,.2)") + circle(cx, cy, 17 * s, "#f2d26b") +
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * 6.283;
    return `<path d="M${f(cx + Math.cos(a) * 9 * s)},${f(cy + Math.sin(a) * 9 * s)} L${f(cx + Math.cos(a) * 16 * s)},${f(cy + Math.sin(a) * 16 * s)}" stroke="#d9b24a" stroke-width="1.4"/>`;
  }).join("") +
  circle(cx, cy, 10 * s, "#e9a088") + circle(cx, cy, 3.5 * s, "#f07a2a");
const hargow = (cx, cy, s = 1) =>
  blob(cx, cy, 17 * s, 15 * s, "#f6efe6", { irr: 0.08, opacity: 0.95 }) + circle(cx, cy, 9 * s, "#f2b9a3", { opacity: 0.7 }) +
  Array.from({ length: 5 }, (_, i) => `<path d="M${f(cx - 12 * s + i * 6 * s)},${f(cy - 12 * s)} q2,4 0,8" stroke="#e3d6c4" stroke-width="1.4" fill="none"/>`).join("");
const donut = (cx, cy, r, glaze, sprinkles = true) => {
  const ring = (rr, hole) => `${circlePath(cx, cy, rr)}${circlePath(cx, cy, hole)}`;
  let o = `<path d="${ring(r, r * 0.3)}" fill="rgba(60,30,10,.25)" fill-rule="evenodd" transform="translate(0 3)"/>`;
  o += `<path d="${ring(r, r * 0.3)}" fill="#d9974e" fill-rule="evenodd"/>`;
  if (glaze) {
    const outer = blobPath(cx, cy, r * 0.9, r * 0.9, 0.05, 16);
    const inner = blobPath(cx, cy, r * 0.38, r * 0.38, 0.05, 10);
    o += `<path d="${outer}${inner}" fill="${glaze}" fill-rule="evenodd"/>`;
    if (sprinkles)
      o += scatter(Math.round(r * 1.2), cx, cy, r * 0.82, (x, y) => rect(x, y, r * 0.14, r * 0.045, pick(["#f6f1e7", "#e86f8a", "#5fb3d9", "#f4c64e", "#7bc16b"]), rand(0, 180), 1), r * 0.42);
  } else o += scatter(30, cx, cy, r * 0.9, (x, y) => circle(x, y, 0.9, "#fff", { opacity: 0.8 }), r * 0.35);
  return o + `<path d="${ring(r, r * 0.3)}" fill="url(#gLit)" fill-rule="evenodd"/>`;
};
const bombo = (cx, cy, r, cream = "#fff1cf") =>
  circle(cx, cy + 3, r, "rgba(60,30,10,.25)") + circle(cx, cy, r, "#d6924a") + circle(cx, cy, r * 0.86, "#e2a35c") +
  scatter(40, cx, cy, r * 0.9, (x, y) => circle(x, y, 0.9, "#fff")) + blob(cx + r * 0.25, cy - r * 0.2, r * 0.42, r * 0.36, cream, { irr: 0.2, n: 8 }) + lit(circlePath(cx, cy, r));
const bolu = (cx, cy, s = 1, col = "#f29bb4") => {
  let o = circle(cx, cy, 28 * s, "#fffaf2", { stroke: "#eadfcf", "stroke-width": 1 });
  o += Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * 6.283;
    return `<path d="M${f(cx + Math.cos(a) * 22 * s)},${f(cy + Math.sin(a) * 22 * s)} L${f(cx + Math.cos(a) * 28 * s)},${f(cy + Math.sin(a) * 28 * s)}" stroke="#eadfcf" stroke-width="1"/>`;
  }).join("");
  o += [0, 1, 2, 3].map((i) => circle(cx + Math.cos(i * 1.571 + 0.78) * 9 * s, cy + Math.sin(i * 1.571 + 0.78) * 9 * s, 12 * s, col)).join("");
  o += `<path d="M${cx - 9 * s},${cy} h${18 * s} M${cx},${cy - 9 * s} v${18 * s}" stroke="#fff" stroke-width="${2 * s}" opacity=".55"/>`;
  return o + lit(circlePath(cx, cy, 21 * s));
};
const croissant = (cx, cy, s = 1, rot = 0) => {
  let o = "";
  const segs = [
    [-34, 10, 10, 8],
    [-20, -2, 14, 12],
    [0, -6, 17, 15],
    [20, -2, 14, 12],
    [34, 10, 10, 8],
  ];
  o += segs.map(([x, y, rx, ry]) => ellipse(cx + x * s, cy + y * s + 3 * s, rx * s, ry * s, "rgba(60,30,10,.25)")).join("");
  o += segs.map(([x, y, rx, ry]) => ellipse(cx + x * s, cy + y * s, rx * s, ry * s, "#c97b2d", 0, { stroke: "#a45e1c", "stroke-width": 1.2 })).join("");
  o += segs.map(([x, y, rx, ry]) => ellipse(cx + x * s - 1 * s, cy + y * s - 2 * s, rx * 0.6 * s, ry * 0.45 * s, "#eab362")).join("");
  return g(o, { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` });
};
const cookie = (cx, cy, r = 18) =>
  circle(cx, cy + 2, r, "rgba(60,30,10,.2)") + blob(cx, cy, r, r, "#d6a05c", { irr: 0.06, n: 10 }) + scatter(6, cx, cy, r * 0.75, (x, y) => blob(x, y, r * 0.16, r * 0.13, "#4a2a18", { irr: 0.3, n: 6 })) + scatter(10, cx, cy, r * 0.8, (x, y) => circle(x, y, r * 0.06, "#b8813f")) + lit(circlePath(cx, cy, r));
const lapis = (cx, cy, s = 1, rot = 0) => {
  let o = rect(cx, cy + 2 * s, 44 * s, 32 * s, "rgba(60,30,10,.25)", 0, 2);
  o += rect(cx, cy, 44 * s, 32 * s, "#e7b350", 0, 2);
  for (let i = 0; i < 9; i++) o += rect(cx, cy - 14 * s + i * 3.5 * s, 44 * s, 1.3 * s, "#7a4320", 0, 0);
  return g(o, { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` });
};
const martabakSlice = (cx, cy, s = 1, rot = 0) =>
  g(
    rect(cx, cy + 2 * s, 30 * s, 46 * s, "rgba(60,30,10,.25)", 0, 3) + rect(cx, cy, 30 * s, 46 * s, "#dc9b40", 0, 3) +
      scatter(18, cx, cy, 13 * s, (x, y) => circle(x, y, 1.6 * s, "#b9772a")) + rect(cx + 13 * s, cy, 5 * s, 46 * s, "#4a2412", 0, 1) +
      Array.from({ length: 6 }, (_, i) => rect(cx + 13 * s, cy - 18 * s + i * 7 * s, 4 * s, 2 * s, "#f6d469", rand(-20, 20), 0.5)).join(""),
    { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` },
  );
const crepeSlice = (cx, cy, s = 1, rot = 0, top = "#c9893e", layer = "#f3d9a2") => {
  let o = `<path d="M${cx - 40 * s},${cy + 26 * s} L${cx + 40 * s},${cy + 26 * s} L${cx + 6 * s},${cy - 40 * s}Z" fill="rgba(60,30,10,.2)" transform="translate(0 3)"/>`;
  o += `<path d="M${cx - 40 * s},${cy + 26 * s} L${cx + 40 * s},${cy + 26 * s} L${cx + 6 * s},${cy - 40 * s}Z" fill="${layer}"/>`;
  for (let i = 0; i < 10; i++) {
    const y = cy - 34 * s + i * 6.4 * s;
    const t = (y - (cy - 40 * s)) / (66 * s);
    o += `<path d="M${f(cx + 6 * s - t * 46 * s)},${f(y)} L${f(cx + 6 * s + t * 34 * s)},${f(y)}" stroke="#fff7e8" stroke-width="${2.4 * s}"/>`;
  }
  o += `<path d="M${cx - 40 * s},${cy + 26 * s} L${cx + 6 * s},${cy - 40 * s}" stroke="${top}" stroke-width="${5 * s}" stroke-linecap="round"/>`;
  return g(o, { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` });
};
const moci = (cx, cy, r, col) => circle(cx, cy + 2, r, "rgba(60,40,20,.18)") + circle(cx, cy, r, col) + scatter(16, cx, cy, r * 0.85, (x, y) => circle(x, y, 0.8, "#fff", { opacity: 0.9 })) + lit(circlePath(cx, cy, r));
const scoop = (cx, cy, r, col) => blob(cx, cy + 2, r, r, "rgba(60,30,10,.18)", { irr: 0.1 }) + blob(cx, cy, r, r, col, { irr: 0.12, n: 11 }) + lit(circlePath(cx, cy, r));
const fruitCube = (cx, cy, col, s = 1) => rect(cx, cy, 13 * s, 13 * s, col, rand(0, 90), 3, { stroke: "rgba(0,0,0,.06)" });
const skewer = (cx, cy, len, rot, chunk) => {
  let o = rect(cx, cy, len, 3, "#d9b98a", 0, 1.5);
  for (let i = 0; i < 4; i++) o += chunk(cx - len * 0.3 + i * len * 0.18, cy);
  return g(o, { transform: `rotate(${rot} ${f(cx)} ${f(cy)})` });
};
const peanutSauce = (cx, cy, rx, ry, col = "#a8662c") =>
  blob(cx, cy, rx, ry, col, { irr: 0.18, n: 12 }) + scatter(10, cx, cy, Math.min(rx, ry) * 0.7, (x, y) => ellipse(x, y, 2.6, 1.6, "#c88a4c", rand(0, 180))) + ellipse(cx - rx * 0.3, cy - ry * 0.35, rx * 0.3, ry * 0.12, "#fff", -15, { opacity: 0.22 });
const kecapSwirl = (cx, cy, r) => `<path d="M${cx - r},${cy} q${r / 2},${-r / 2} ${r},0 t${r},0" stroke="#3a1c0c" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>`;
const lontong = (cx, cy, s = 1) => rect(cx, cy, 16 * s, 16 * s, "#eef2da", rand(-20, 20), 3, { stroke: "#c9d6a4", "stroke-width": 1.4 });

// ---------------------------------------------------------------- catalog
// Each entry: [category, sizeInCombo, draw()]. draw() returns 200x200 content.
const M = "Makanan Berat", C = "Camilan", D = "Dessert & Kue", B = "Minuman";
const drink = (liquid, o) => () => glass(liquid, o);

const ITEMS = {
  // ---- main dishes
  "Nasi putih": [M, 0.72, () => bowl("#fbf8f0", 80, "#fffdf9", "#b9c9d6") + rice(100, 100, 60)],
  "Nasi goreng": [M, 1, () => plate() + friedRice(92, 104, 56) + friedEgg(96, 92, 0.9) + kerupuk(150, 140, 0.75) + cucumber(46, 150, 9) + cucumber(60, 160, 9) + tomato(150, 52, 9)],
  "Nasi lemak": [M, 1, () => leaf(-8) + rice(84, 96, 44) + sambalDish(138, 70, 0.9) + halfEgg(140, 118, 1.2, 20) + peanuts(80, 154, 14) + teri(122, 156, 14) + cucumber(56, 140, 8) + cucumber(46, 128, 8)],
  "Nasi uduk": [M, 1, () => leaf(6) + rice(88, 94, 46, "#f8efd9", "#fbf3e2") + shallot(88, 86, 26, 22) + Array.from({ length: 5 }, (_, i) => rect(140, 60 + i * 9, 30, 5, "#f3c544", rand(-10, 10), 2)).join("") + Array.from({ length: 7 }, () => rect(rand(126, 158), rand(112, 140), 16, 4, "#8a4b1f", rand(0, 180), 2)).join("") + kerupuk(70, 150, 0.6) + chili(150, 156, 0.8, -30, "#d23a24")],
  "Nasi Padang": [M, 1, () => plate(92, "#fffdf9") + `<path d="M40,50 L150,36 L162,150 L52,166Z" fill="#f5ecd8"/>` + rice(82, 98, 40) + blob(82, 98, 28, 22, "#e3a33b", { irr: 0.3, opacity: 0.7 }) + beefChunks(132, 76, 14, 3) + blob(136, 128, 20, 16, "#3f6b2a", { irr: 0.25, n: 10 }) + scatter(14, 136, 128, 15, (x, y) => rect(x, y, 6, 2, "#5f8f3a", rand(0, 180), 1)) + sambalDish(72, 148, 0.8, "#6f9a3a", "ijo")],
  "Ayam geprek": [M, 1, () => plate() + rice(66, 82, 34) + geprek(116, 112, 1.25) + cucumber(56, 140, 8) + cabbage(150, 58, 0.6, 20)],
  "Ayam bakar": [M, 1, () => plate() + ayamBakar(110, 92, 1.2, -25) + rice(64, 130, 28) + sambalDish(150, 146, 0.75) + cucumber(56, 70, 8) + basil(48, 92, 0.9, 40)],
  "Mi goreng": [M, 1, () => plate() + noodles(98, 102, 56, "#c58a3c", "#9b6224", 34, 3.4) + scatter(12, 98, 102, 46, (x, y) => rect(x, y, 8, 2.6, "#e9772b", rand(0, 180), 1)) + scatter(8, 98, 102, 46, () => "") + cabbage(70, 82, 0.5, 30) + friedEgg(112, 94, 0.75) + tomato(150, 150, 8) + cucumber(46, 148, 8)],
  Bento: [M, 1, () => g(rect(100, 104, 176, 136, "#2b2f36", 0, 14), { filter: "url(#sh)" }) + rect(100, 104, 164, 124, "#3b414a", 0, 10) + rect(62, 104, 72, 112, "#fffdf6", 0, 6) + grains(62, 104, 30, 40) + circle(62, 104, 7, "#c6303a") + rect(138, 74, 66, 52, "#fffdf6", 0, 6) + Array.from({ length: 3 }, (_, i) => rect(130 + i * 7, 74, 26, 9, "#9a4a1c", 70, 4)).join("") + rect(138, 136, 66, 52, "#fffdf6", 0, 6) + broccoli(124, 136, 1.1) + Array.from({ length: 2 }, (_, i) => rect(152, 128 + i * 15, 22, 12, "#f3c544", 0, 3, { stroke: "#e2a92b" })).join("")],
  Rendang: [M, 1, () => plate() + blob(100, 102, 62, 56, "#6b3417", { irr: 0.15, n: 12 }) + scatter(60, 100, 102, 56, (x, y) => circle(x, y, rand(1, 2.4), "#8e4a1f")) + beefChunks(100, 100, 40, 7, "#3e1e0e", "#8a4a22") + Array.from({ length: 5 }, () => rect(rand(70, 130), rand(70, 130), 14, 2.2, "#3b6b2a", rand(0, 180), 1)).join("") + chili(150, 150, 0.8, 30, "#c8321f")],
  Gudeg: [M, 1, () => leaf(-4) + rice(70, 88, 30) + blob(122, 88, 34, 28, "#7a3c1e", { irr: 0.2, n: 11 }) + scatter(14, 122, 88, 26, (x, y) => blob(x, y, 5, 3.6, "#9a5330", { irr: 0.3, n: 6 })) + halfEgg(136, 130, 1.2, 10, "#b06f3a", "#e48a22") + scatter(10, 80, 140, 18, (x, y) => blob(x, y, 6, 4, "#c4552c", { irr: 0.3, n: 6 })) + tahu(56, 132, 0.8, 15, "#9a5c28")],
  "Opor ayam": [M, 1, () => bowl("#efd38b") + scatter(12, 100, 100, 66, (x, y) => ellipse(x, y, rand(2, 4), rand(2, 3), "#f7e2a8", 0, { opacity: 0.8 })) + friedChicken(86, 92, 0.95, "#e2b35f") + halfEgg(132, 118, 1.2, -20, "#a8662f", "#e68e26") + tahu(70, 138, 0.75, 20, "#c98b3d") + shallot(100, 100, 50, 18) + ellipse(140, 72, 14, 5, "#5d7a2e", 40)],
  Bakso: [M, 1, () => bowl("#d6b585") + broth(100, 100, 74, "#d6b585") + noodles(78, 120, 24, "#f2d27a", "#d6ab4a", 10, 2.4) + meatball(108, 82, 15) + meatball(130, 108, 13) + meatball(98, 116, 14) + meatball(78, 86, 11) + bokchoy(132, 144, 0.7, -20) + scallion(100, 100, 54, 12) + shallot(100, 100, 50, 12)],
  "Mi ayam": [M, 1, () => bowl("#c79a52") + noodles(100, 102, 62, "#f2d27a", "#d6ab4a", 40, 3) + blob(110, 88, 24, 20, "#8a4a1f", { irr: 0.2 }) + scatter(18, 110, 88, 18, (x, y) => rect(x, y, 6, 6, "#a8622b", rand(0, 90), 1.5)) + bokchoy(76, 126, 0.85, 30) + wonton(138, 130, 0.8) + scallion(100, 100, 50, 10)],
  Misoa: [M, 1, () => bowl("#eedbb0") + noodles(100, 102, 66, "#fbf5e6", "#e8dcc0", 60, 1.5) + meatball(118, 84, 10, "#b58b66") + meatball(84, 120, 10, "#b58b66") + shredded(110, 120, 16, 8) + scallion(100, 100, 56, 14) + shallot(100, 100, 50, 14)],
  Seblak: [M, 1, () => bowl("#d9502e") + broth(100, 100, 74, "#d9502e", "#f6a04a") + scatter(16, 100, 100, 56, (x, y) => blob(x, y, 9, 6, "#f2b27c", { irr: 0.35, n: 7 })) + sausage(80, 84) + sausage(126, 122) + sausage(110, 72) + blob(118, 98, 16, 12, "#fff2c8", { irr: 0.3, n: 8 }) + cabbage(78, 124, 0.5, 10) + scatter(20, 100, 100, 60, (x, y) => circle(x, y, 1.3, "#8f1d12"))],
  Capcai: [M, 1, () => plate() + blob(100, 102, 62, 56, "#e9c98a", { irr: 0.12, opacity: 0.7 }) + scatter(10, 100, 102, 46, (x, y) => carrot(x, y, 6)) + scatter(5, 100, 102, 44, (x, y) => broccoli(x, y, 1)) + scatter(4, 100, 102, 44, (x, y) => cauliflower(x, y, 1)) + scatter(4, 100, 102, 46, (x, y, i) => shrimp(x, y, 0.8, i * 80)) + scatter(5, 100, 102, 44, (x, y) => ellipse(x, y, 4, 9, "#f2d45c", rand(0, 180))) + scatter(5, 100, 102, 46, (x, y) => cabbage(x, y, 0.4, rand(0, 180))) + ellipse(80, 80, 30, 10, "#fff", -20, { opacity: 0.18 })],
  "Soto Betawi": [M, 1, () => bowl("#f1dcae") + broth(100, 100, 74, "#f1dcae", "#e07a3a") + beefChunks(100, 96, 42, 6, "#7a4426", "#a8663c") + tomato(70, 120, 10) + tomato(132, 76, 10) + scatter(5, 100, 100, 44, (x, y) => rect(x, y, 13, 13, "#f3d78c", rand(0, 90), 3)) + celery(100, 100, 50, 10) + shallot(100, 100, 46, 14) + kerupuk(138, 134, 0.45, "#e9d08c")],
  "Soto ayam": [M, 1, () => bowl("#f0c64a") + broth(100, 100, 74, "#f0c64a", "#fff4c0") + noodles(84, 116, 26, "#fbf6ea", "#efe2c2", 14, 1.6) + shredded(108, 88, 28, 20) + halfEgg(132, 120, 1.2, 30) + tomato(70, 80, 9) + celery(100, 100, 50, 12) + shallot(100, 100, 50, 16) + lime(140, 70, 0.9, 30) + sprouts(80, 120, 14, 6)],
  Rawon: [M, 1, () => bowl("#2e2118") + broth(100, 100, 74, "#2e2118", "#7a5a3a") + beefChunks(96, 98, 40, 6, "#5a2e1a", "#8a4a2a") + sprouts(122, 128, 18, 16) + halfEgg(76, 128, 1.15, -20, "#fffdf6", "#e86f1e") + scallion(100, 96, 48, 14) + celery(100, 100, 46, 6)],
  "Bubur ayam": [M, 1, () => bowl("#f6efe0") + scatter(30, 100, 100, 66, (x, y) => circle(x, y, rand(2, 5), "#fffaf0", { opacity: 0.8 })) + kecapSwirl(64, 126, 18) + shredded(104, 96, 30, 26) + scatter(5, 100, 100, 50, (x, y) => rect(x, y, 22, 7, "#d99a4a", rand(0, 180), 3.5)) + kerupuk(132, 72, 0.45) + peanuts(72, 76, 12, 8) + scallion(100, 100, 50, 14) + shallot(100, 100, 50, 18) + celery(100, 100, 46, 6)],
  "Gado-gado": [M, 1, () => plate() + cabbage(68, 76, 0.9, 10) + greenBeans(130, 70, 0.9, 30) + sprouts(66, 128, 18, 12) + scatter(4, 120, 130, 18, (x, y) => rect(x, y, 13, 13, "#f3d78c", rand(0, 90), 3)) + lontong(100, 64) + tahu(140, 106, 0.8, 10) + tempe(76, 102, 0.7, 30) + peanutSauce(104, 104, 44, 36) + halfEgg(110, 96, 1.1, 20) + kerupuk(144, 140, 0.6) + shallot(100, 102, 34, 12)],
  Ketoprak: [M, 1, () => plate() + noodles(76, 80, 26, "#fbf6ea", "#efe2c2", 16, 1.6) + Array.from({ length: 6 }, (_, i) => lontong(120 + (i % 3) * 16, 74 + Math.floor(i / 3) * 16)).join("") + tahu(70, 130, 0.85, 20) + tahu(100, 140, 0.85, -10) + sprouts(136, 130, 16, 10) + peanutSauce(104, 106, 40, 30) + kecapSwirl(84, 104, 14) + kerupuk(148, 142, 0.55) + shallot(104, 106, 30, 12)],
  "Sate maranggi": [M, 1, () => plate() + [-18, -6, 6, 18].map((dy, i) => skewer(98, 96 + dy * 1.5, 130, -22, (x, y) => blob(x, y, 9, 8, i % 2 ? "#6b2c14" : "#7a3418", { irr: 0.25, n: 7 }) + circle(x - 2, y - 2, 2, "#b0582a"))).join("") + sambalDish(146, 146, 0.8, "#d64a2f", "kecap") + scatter(6, 60, 148, 14, (x, y) => tomato(x, y, 5))],
  Papeda: [M, 1, () => bowl("#e8b64a") + broth(100, 100, 74, "#e8b64a", "#fff1c0") + blob(84, 92, 40, 36, "#e9e5d6", { irr: 0.15, n: 10, opacity: 0.95 }) + `<path d="${blobPath(84, 92, 26, 22, 0.2, 8)}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>` + blob(130, 124, 22, 14, "#f2e8d6", { irr: 0.15, rot: 0.5 }) + scatter(8, 130, 124, 12, (x, y) => circle(x, y, 1.2, "#d9c4a0")) + basil(138, 74, 0.8, 30, "#3d7d2c") + chili(66, 140, 0.6, 40, "#d23a24")],
  Hamburger: [M, 1, () => plate() + blob(100, 104, 66, 64, "#5aa33a", { irr: 0.1, n: 14 }) + blob(100, 104, 62, 62, "#f2c43c", { irr: 0.12, n: 5, rot: 0.3 }) + circle(100, 103, 60, "#c87a2e") + circle(98, 98, 54, "#d99140") + lit(circlePath(100, 100, 60)) + scatter(26, 98, 98, 44, (x, y) => ellipse(x, y, 3, 1.6, "#fbefd2", rand(0, 180)))],
  Piza: [M, 1, () => g(circle(100, 100, 88, "#dca05a"), { filter: "url(#sh)" }) + circle(100, 100, 78, "#c4442b") + blob(100, 100, 74, 74, "#f5d679", { irr: 0.06, n: 16 }) + scatter(10, 100, 100, 58, (x, y) => circle(x, y, 9, "#b33a2a") + circle(x - 2, y - 1, 1.4, "#7a1d14") + circle(x + 3, y + 2, 1.2, "#7a1d14")) + scatter(6, 100, 100, 60, (x, y) => basil(x, y, 0.6, rand(0, 180))) + [0, 60, 120].map((a) => `<path d="M${100 + Math.cos((a * Math.PI) / 180) * 88},${100 + Math.sin((a * Math.PI) / 180) * 88} L${100 - Math.cos((a * Math.PI) / 180) * 88},${100 - Math.sin((a * Math.PI) / 180) * 88}" stroke="#9a5a2a" stroke-width="1.6" opacity=".45"/>`).join("")],
  Sushi: [M, 1, () => g(rect(100, 100, 180, 120, "#2f3540", -8, 12), { filter: "url(#sh)" }) + [[50, 80], [84, 74], [118, 68], [56, 116], [90, 110], [124, 104]].map(([x, y], i) => circle(x, y, 16, "#1d2a22") + circle(x, y, 13, "#fbf8f0") + grains(x, y, 11, 8) + circle(x, y, 5.5, ["#f08a5d", "#6bb04a", "#f3c544"][i % 3])).join("") + [[150, 82], [146, 122]].map(([x, y]) => g(ellipse(x, y, 20, 11, "#fbf8f0") + ellipse(x, y - 1, 21, 10, "#f2875a") + Array.from({ length: 4 }, (_, k) => `<path d="M${x - 12 + k * 7},${y - 9} l-3,17" stroke="#fde3d2" stroke-width="1.6"/>`).join(""), { transform: `rotate(-14 ${x} ${y})` })).join("") + blob(158, 150, 8, 6, "#9cc45a", { irr: 0.2 }) + blob(40, 146, 12, 7, "#f4b6a6", { irr: 0.3 })],
  Martabak: [D, 1, () => g(rect(100, 100, 176, 150, "#f2e3c6", 0, 6), { filter: "url(#sh)" }) + rect(100, 100, 164, 138, "#fbf3e1", 0, 4) + [0, 1, 2, 3].map((i) => martabakSlice(52 + i * 32, 100, 1.05, 0)).join("")],
  // ---- snacks
  Bakwan: [C, 0.8, () => basket() + bakwan(76, 82, 1.1) + bakwan(126, 96, 1.05) + bakwan(90, 132, 1) + chili(146, 146, 0.9, -20) + chili(140, 56, 0.9, 30)],
  Cilok: [C, 0.8, () => bowl("#fffaf2", 80, "#fffdf9", "#c6303a") + scatter(10, 100, 100, 44, (x, y) => meatball(x, y, 11, "#eae2d2")) + peanutSauce(110, 110, 30, 22, "#a8662c") + kecapSwirl(80, 80, 14) + skewer(118, 72, 70, -40, () => "")],
  Cireng: [C, 0.8, () => basket() + cireng(74, 84, 1) + cireng(118, 74, 1) + cireng(124, 120, 1) + cireng(78, 128, 1) + sambalDish(150, 150, 0.8, "#c8321f")],
  Dimsum: [C, 0.85, () => g(circle(100, 100, 90, "#c9a46c"), { filter: "url(#sh)" }) + circle(100, 100, 82, "#e2c48f") + Array.from({ length: 12 }, (_, i) => `<path d="M${100 + Math.cos(i * 0.52) * 30},${100 + Math.sin(i * 0.52) * 30} L${100 + Math.cos(i * 0.52) * 82},${100 + Math.sin(i * 0.52) * 82}" stroke="#d0ac72" stroke-width="2"/>`).join("") + siomayDim(76, 76) + siomayDim(124, 76) + hargow(76, 124) + siomayDim(124, 124) + hargow(100, 100, 0.8)],
  Lumpia: [C, 0.85, () => plate() + roll(96, 76, 1, -14) + roll(104, 104, 1, -14) + roll(96, 132, 1, -14) + sambalDish(150, 60, 0.75, "#c9772d", "kacang") + chili(52, 150, 0.8, 30)],
  Siomay: [C, 0.9, () => plate() + scatter(4, 100, 100, 42, (x, y) => circle(x, y, 15, "#cbbba0") + circle(x, y, 11, "#d9caaf")) + rect(72, 70, 24, 24, "#e9e0c8", 15, 5) + halfEgg(130, 70, 1.1, 20) + scatter(4, 100, 110, 30, (x, y) => rect(x, y, 14, 14, "#f3d78c", rand(0, 90), 4)) + tahu(70, 128, 0.8) + peanutSauce(104, 108, 48, 36, "#9c5c26") + kecapSwirl(92, 100, 16) + lime(150, 140, 0.8, -30)],
  Pempek: [C, 0.9, () => plate() + ellipse(84, 78, 38, 28, "#d8b073", -10) + ellipse(84, 78, 14, 9, "#f4c53c", -10) + ellipse(84, 78, 38, 28, "url(#gLit)", -10) + [[60, 128], [86, 136], [112, 128]].map(([x, y]) => circle(x, y, 13, "#c9a066") + circle(x, y, 10, "#e3c992")).join("") + g(circle(144, 132, 26, "#fffdf9", { stroke: "#e8dfcf" }), { filter: "url(#sh2)" }) + circle(144, 132, 21, "#3a2216") + scatter(10, 144, 132, 15, (x, y) => rect(x, y, 4, 4, "#bde08a", 0, 1)) + scatter(4, 144, 132, 14, (x, y) => circle(x, y, 1.6, "#d8342a"))],
  "Tempe mendoan": [C, 0.85, () => plate() + mendoan(80, 78, 1, -12) + mendoan(112, 110, 1, 18) + mendoan(70, 132, 0.9, -4) + sambalDish(148, 62, 0.8, "#3a1c0c", "kecap")],
  Tempe: [C, 0.6, () => plate(86) + tempe(78, 86, 1.1, -15) + tempe(118, 112, 1.1, 20) + tempe(84, 128, 1, 5)],
  Tahu: [C, 0.6, () => plate(86) + tahu(80, 82, 1.2, 10) + tahu(122, 92, 1.2, -15) + tahu(96, 126, 1.2, 25)],
  Wonton: [C, 0.85, () => bowl("#e9d4a4") + broth(100, 100, 74, "#e9d4a4") + wonton(80, 84, 1.2) + wonton(122, 82, 1.1) + wonton(102, 124, 1.2) + bokchoy(138, 132, 0.6, -40) + scallion(100, 100, 54, 16)],
  "Pangsit goreng": [C, 0.6, () => plate(84) + pangsitGoreng(80, 80, 1.3, 10) + pangsitGoreng(122, 86, 1.3, 70) + pangsitGoreng(90, 124, 1.3, 140) + pangsitGoreng(128, 126, 1.2, 200)],
  Kerupuk: [C, 0.55, () => basket() + kerupuk(80, 84, 1.2) + kerupuk(122, 90, 1.15) + kerupuk(100, 128, 1.2)],
  Lalapan: [C, 0.65, () => plate(86) + cabbage(78, 80, 1, -10) + basil(120, 70, 1.2, 30) + basil(132, 84, 1.1, 60) + basil(116, 90, 1, -20) + greenBeans(108, 132, 0.9, -20) + cucumber(66, 124, 10) + cucumber(76, 142, 10) + cucumber(140, 112, 10)],
  "Sambal bawang": [C, 0.45, () => g(circle(100, 100, 78, "#fffdf9", { stroke: "#e8dfcf", "stroke-width": 2 }), { filter: "url(#sh)" }) + blob(100, 100, 60, 56, "#c8321f", { irr: 0.1, n: 12 }) + scatter(60, 100, 100, 50, (x, y) => ellipse(x, y, 3, 1.8, "#f3c454", rand(0, 180))) + scatter(20, 100, 100, 48, (x, y) => circle(x, y, 3.4, "#fbeede")) + ellipse(80, 78, 20, 8, "#fff", -30, { opacity: 0.3 })],
  "Sambal ijo": [C, 0.45, () => g(circle(100, 100, 78, "#fffdf9", { stroke: "#e8dfcf", "stroke-width": 2 }), { filter: "url(#sh)" }) + blob(100, 100, 60, 56, "#6f9a3a", { irr: 0.1, n: 12 }) + scatter(60, 100, 100, 50, (x, y) => ellipse(x, y, 3, 1.8, "#e9e2a8", rand(0, 180))) + scatter(12, 100, 100, 46, (x, y) => tomato(x, y, 4)) + ellipse(80, 78, 20, 8, "#fff", -30, { opacity: 0.3 })],
  "Sambal kacang": [C, 0.45, () => g(circle(100, 100, 78, "#fffdf9", { stroke: "#e8dfcf", "stroke-width": 2 }), { filter: "url(#sh)" }) + peanutSauce(100, 100, 60, 56) + kecapSwirl(84, 104, 16)],
  Telur: [C, 0.6, () => plate(84) + friedEgg(100, 100, 1.9)],
  "Sate telur": [C, 0.65, () => plate(86) + [-14, 10].map((dy) => skewer(100, 100 + dy * 1.6, 150, -20, (x, y) => circle(x, y + 1.5, 11, "rgba(40,20,0,.3)") + ellipse(x, y, 11, 10, "#8f5a26") + ellipse(x - 3, y - 3, 4, 2.6, "#c99052"))).join("")],
  "Kentang goreng": [C, 0.65, () => g(rect(100, 104, 130, 120, "#d8352a", 0, 14), { filter: "url(#sh)" }) + rect(100, 104, 112, 102, "#fff6e8", 0, 8) + Array.from({ length: 22 }, () => rect(rand(56, 144), rand(66, 142), 40, 8, pick(["#f2c65a", "#eab447", "#f6d474"]), rand(-60, 60), 3, { stroke: "#d49a2e", "stroke-width": 0.8 })).join("")],
  "Roti bakar": [D, 0.75, () => board() + [[86, 92, -8], [108, 112, 10]].map(([x, y, r]) => g(rect(x, y + 3, 80, 74, "rgba(60,30,10,.25)", 0, 14) + rect(x, y, 80, 74, "#b8732e", 0, 14) + rect(x, y, 68, 62, "#e6b76e", 0, 10) + scatter(8, x, y, 26, (a, b) => rect(a, b, 18, 4, "#4a2412", rand(0, 180), 2)) + scatter(18, x, y, 28, (a, b) => rect(a, b, 9, 2.4, "#f6d469", rand(0, 180), 1)), { transform: `rotate(${r} ${x} ${y})` })).join("")],
  "Pisang goreng": [D, 0.75, () => basket() + [[84, 78, -20], [116, 104, -30], [82, 128, -10]].map(([x, y, r]) => g(blob(x, y + 3, 44, 15, "rgba(60,30,10,.25)", { irr: 0.06 }) + blob(x, y, 44, 15, "#d99434", { irr: 0.08, n: 10 }) + scatter(12, x, y, 12, (a, b) => circle(a + rand(-24, 24), b, 2, "#ecb862")), { transform: `rotate(${r} ${x} ${y})` })).join("")],
  // ---- desserts
  "Bento cake": [D, 0.85, () => g(rect(100, 100, 170, 170, "#d7b17a", 0, 10), { filter: "url(#sh)" }) + rect(100, 100, 156, 156, "#e6c798", 0, 6) + circle(100, 100, 60, "#f6d4dc") + Array.from({ length: 20 }, (_, i) => circle(100 + Math.cos(i * 0.314) * 58, 100 + Math.sin(i * 0.314) * 58, 6, "#fffaf4")).join("") + `<path d="M72,96 q8,-10 14,0 t14,0 t14,0 t14,0" stroke="#d2637f" stroke-width="3" fill="none" stroke-linecap="round"/>` + circle(100, 118, 5, "#e5506a") + circle(90, 118, 3, "#7bc16b")],
  "Bolu kukus": [D, 0.75, () => plate() + bolu(76, 76, 1.05, "#f29bb4") + bolu(126, 82, 1.05, "#9fce6c") + bolu(84, 128, 1.05, "#f7c56a") + bolu(130, 130, 1.05, "#f29bb4")],
  Bomboloni: [D, 0.75, () => board() + bombo(76, 84, 28) + bombo(126, 88, 28, "#6b3d22") + bombo(100, 130, 28, "#9ccf6c")],
  Donat: [D, 0.75, () => plate() + donut(74, 80, 34, "#6b3d22") + donut(128, 92, 34, "#f6b7c8") + donut(94, 134, 32, null)],
  Kroisan: [D, 0.8, () => board() + croissant(96, 80, 1.15, -10) + croissant(104, 130, 1.05, 12)],
  Kukis: [D, 0.7, () => plate() + cookie(72, 82, 24) + cookie(126, 78, 24) + cookie(98, 124, 24) + cookie(142, 128, 20) + cookie(58, 130, 18)],
  "Lapis legit": [D, 0.75, () => plate() + lapis(84, 80, 1.3, -10) + lapis(118, 120, 1.3, 14)],
  "Mille crepes": [D, 0.8, () => plate() + crepeSlice(100, 108, 1.15, -8) + circle(132, 64, 5, "#d83b4a") + circle(140, 70, 5, "#d83b4a") + basil(122, 62, 0.6, 30, "#4f9a3a")],
  Moci: [D, 0.7, () => plate() + moci(74, 78, 22, "#fbf7f2") + moci(124, 76, 22, "#f6c5cf") + moci(100, 118, 22, "#cfe3b4") + moci(140, 122, 18, "#fbf7f2") + moci(60, 124, 18, "#f6c5cf")],
  "Es krim": [D, 0.75, () => bowl("#eef5f7", 84, "#eef5f7", "#9ec8d4") + scoop(82, 84, 28, "#f7ecd0") + scoop(122, 88, 28, "#6b3d22") + scoop(100, 124, 28, "#f2a6b4") + rect(140, 130, 40, 12, "#d9a05a", -30, 3) + `<path d="M70,76 q10,8 22,0 q12,-8 24,6" stroke="#7a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/>` + circle(100, 104, 6, "#d83b4a")],
  "Es teler": [D, 0.8, () => glass("#f4efe3", { r: 74, ice: 0, extra: scatter(8, 100, 100, 54, (x, y) => blob(x, y, 11, 8, "#a9c45a", { irr: 0.2, n: 7, stroke: "#5f7a2a", "stroke-width": 1.2 })) + scatter(7, 100, 100, 56, (x, y) => rect(x, y, 18, 6, "#f3c03d", rand(0, 180), 3)) + scatter(8, 100, 100, 56, (x, y) => rect(x, y, 14, 4, "#fffdf6", rand(0, 180), 2)) + `<path d="M60,100 q20,-30 40,0 t40,0" stroke="#e0566b" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>` })],
  "Mango Sticky Rice": [D, 0.85, () => plate() + rice(76, 100, 36, "#fbf6ea") + Array.from({ length: 6 }, (_, i) => ellipse(130, 70 + i * 13, 26, 8, i % 2 ? "#f7b731" : "#f9c54a", -20 + i * 2, { stroke: "#e89a1c", "stroke-width": 1 })).join("") + `<path d="M56,92 q20,-10 40,4" stroke="#fffdf6" stroke-width="6" fill="none" stroke-linecap="round"/>` + scatter(12, 76, 96, 24, (x, y) => circle(x, y, 1.4, "#e7c24a"))],
  "Salad buah": [D, 0.8, () => bowl("#fbf5e4") + scatter(26, 100, 100, 60, (x, y, i) => (i % 5 === 4 ? circle(x, y, 7, "#7a3a6a") : fruitCube(x, y, ["#e8473c", "#8bc34a", "#f59b2a", "#f4d03f"][i % 4]))) + `<path d="M56,90 q14,-14 28,0 t28,0 t28,0" stroke="#fffaf0" stroke-width="7" fill="none" stroke-linecap="round" opacity=".95"/>` + scatter(26, 100, 96, 40, (x, y) => rect(x, y, 8, 2, "#f6d469", rand(0, 180), 1))],
  // ---- drinks
  Teh: [B, 0.7, drink("#c4601c", { ice: 0, garnish: citrus(126, 78, 18, "#e8c21e", "#f7e26a") })],
  "Teh hangat": [B, 0.7, () => cup("#b8561a", ellipse(84, 84, 14, 5, "#fff", -30, { opacity: 0.25 }))],
  "Es teh manis": [B, 0.7, drink("#b8561a", { ice: 3, straw: "#2f8a5a" })],
  "Teh Thailand": [B, 0.7, drink("#e8843a", { ice: 3, straw: "#243247", extra: `<path d="M58,104 q18,-26 42,-6 t42,-2" stroke="#fbf3e6" stroke-width="10" fill="none" stroke-linecap="round" opacity=".85"/>` })],
  "Teh susu": [B, 0.7, drink("#c99a6a", { ice: 3, straw: "#c6303a" })],
  Susu: [B, 0.7, drink("#fbf8f1", { ice: 0, extra: circle(100, 100, 40, "#fff", { opacity: 0.6 }) })],
  "Susu cokelat": [B, 0.7, drink("#7a4a2a", { ice: 2, straw: "#e86f8a", foam: "#a87652" })],
  Kopi: [B, 0.7, () => cup("#5a3a22", circle(100, 100, 40, "#8a5a32", { opacity: 0.8 }) + heartArt("#f2e2c8"))],
  "Kopi hitam": [B, 0.7, () => cup("#24150c", circle(100, 100, 44, "#3a2414") + ellipse(84, 84, 12, 4, "#fff", -30, { opacity: 0.2 }))],
  "Kopi susu": [B, 0.7, drink("#b98a5c", { ice: 3, straw: "#243247", extra: `<path d="M64,110 q20,-24 36,-4 t40,-6" stroke="#f2e3cc" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85"/>` })],
  Matcha: [B, 0.7, () => cup("#86ab4a", heartArt("#f4f1e2"))],
  Jus: [B, 0.7, drink("#e0506a", { ice: 1, straw: "#7bc16b", garnish: ellipse(70, 76, 13, 9, "#d8243a") + scatter(6, 70, 76, 8, (x, y) => ellipse(x, y, 0.9, 1.3, "#f7e26a")) + `<path d="M64,68 l6,-4 l6,4" fill="#4f9a3a"/>` })],
  "Jus jeruk": [B, 0.7, drink("#f59b2a", { ice: 1, straw: "#243247", garnish: citrus(74, 80, 20, "#f08a1c", "#f9b24a") })],
  "Es jeruk": [B, 0.7, drink("#f6a92c", { ice: 3, straw: "#2f8a5a", garnish: citrus(76, 78, 15, "#f08a1c", "#f9b24a") })],
  Smoothies: [B, 0.7, drink("#9a4f8f", { ice: 0, straw: "#f4c64e", garnish: scatter(5, 96, 104, 30, (x, y) => circle(x, y, 7, "#3c2a5a") + circle(x - 2, y - 2, 2, "#7a6aa0")) + [[78, 84], [116, 112], [124, 80]].map(([x, y]) => circle(x, y, 10, "#f7ecc4") + circle(x, y, 3, "#d9c48a")).join("") + scatter(4, 100, 100, 40, (x, y) => basil(x, y, 0.5, rand(0, 180), "#4f9a3a")) })],
  "Air soda": [B, 0.7, drink("#e5f3ef", { ice: 3, straw: "#5fb3d9", garnish: citrus(76, 80, 15, "#5f9e2f", "#cde58e") + scatter(24, 100, 100, 56, (x, y) => circle(x, y, rand(1.2, 2.6), "none", { stroke: "#fff", "stroke-width": 1 })) })],
  Soda: [B, 0.7, drink("#3b1d12", { ice: 3, straw: "#c6303a", garnish: scatter(24, 100, 100, 56, (x, y) => circle(x, y, rand(1, 2.2), "none", { stroke: "#a8705a", "stroke-width": 0.8 })) + citrus(74, 78, 14, "#e8c21e", "#f7e26a") })],
  "Air mineral": [B, 0.65, drink("#e3f0f4", { ice: 3, extra: circle(100, 100, 50, "#fff", { opacity: 0.35 }) })],
};

const CATEGORY_BG = {
  [M]: ["#F3DCD4", "#E9C6B9", "#C8795A"],
  [C]: ["#F7EEDC", "#EEDDBC", "#D9B66F"],
  [D]: ["#F2E4EE", "#E6CFDD", "#C66B65"],
  [B]: ["#E2EEEA", "#CBDFD9", "#6F9690"],
};

function background(w, h, cat, key) {
  const [base, deep, accent] = CATEGORY_BG[cat] ?? CATEGORY_BG[M];
  const pid = id("p");
  let s = `<radialGradient id="${pid}g" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${deep}"/></radialGradient>`;
  s += `<pattern id="${pid}" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="${accent}" opacity=".18"/><circle cx="18" cy="18" r="1.1" fill="${accent}" opacity=".12"/></pattern>`;
  s += `<rect width="${w}" height="${h}" fill="url(#${pid}g)"/><rect width="${w}" height="${h}" fill="url(#${pid})"/>`;
  seed(key + "bg");
  // a few scattered garnish confetti around the edges
  for (let i = 0; i < 10; i++) {
    const x = rand(0, w), y = rand(0, h);
    const edge = Math.min(x, w - x, y, h - y);
    if (edge > Math.min(w, h) * 0.14) continue;
    s += ellipse(x, y, rand(5, 9), rand(2.5, 4), i % 2 ? accent : "#ffffff", rand(0, 180), { opacity: 0.35 });
  }
  return s;
}

const svgDoc = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title.replace(/"/g, "&quot;")}">${DEFS}${body}</svg>\n`;

function drawItem(name) {
  const entry = ITEMS[name];
  seed(name);
  return entry[2]();
}

function menuSvg(name) {
  const [cat] = ITEMS[name];
  const W = 640, H = 640;
  const body = background(W, H, cat, name) + place(W / 2, H / 2, 2.55, drawItem(name));
  return svgDoc(W, H, body, name);
}

function comboSvg(comboName, mainCategory) {
  const parts = comboName.split(" + ");
  const W = 1000, H = 520;
  let body = background(W, H, mainCategory, comboName);
  body += g(rect(W / 2, H / 2 + 4, W - 70, H - 64, "#fffaf2", 0, 36, { opacity: 0.55 }), {});
  const [main, ...sides] = parts;
  body += place(285, 262, 2.05, drawItem(main));
  const slots = [
    [[700, 260]],
    [[615, 262], [845, 262]],
    [[625, 155], [855, 190], [730, 370]],
    [[610, 150], [830, 150], [620, 375], [840, 375]],
  ][sides.length - 1] ?? [];
  sides.forEach((side, i) => {
    const [x, y] = slots[i];
    const size = ITEMS[side][1];
    const s = [1.6, 1.2, 1.28, 1.15][sides.length - 1] * Math.min(1, size + 0.2);
    body += place(x, y, s, drawItem(side));
  });
  return svgDoc(W, H, body, comboName);
}

// ---------------------------------------------------------------- run
const scoring = readJson("src/data/scoring.json");
const combos = readJson("src/data/combo.json");

const menuNames = new Set();
for (const prov of Object.values(scoring)) {
  prov.all.forEach((m) => menuNames.add(m.name));
  Object.values(prov.categories).forEach((list) => list.forEach((m) => menuNames.add(m.name)));
}
Object.keys(combos).forEach((n) => menuNames.add(n));
const comboNames = new Set();
for (const list of Object.values(combos))
  for (const c of list) {
    comboNames.add(c.name);
    c.name.split(" + ").forEach((n) => menuNames.add(n));
  }

const missing = [...menuNames].filter((n) => !ITEMS[n]);
if (missing.length) {
  console.error("No illustration defined for:", missing.join(", "));
  process.exit(1);
}

const outMenu = path.join(root, "public/images/menu");
const outCombo = path.join(root, "public/images/combo");
fs.rmSync(outMenu, { recursive: true, force: true });
fs.rmSync(outCombo, { recursive: true, force: true });
fs.mkdirSync(outMenu, { recursive: true });
fs.mkdirSync(outCombo, { recursive: true });

for (const name of menuNames) fs.writeFileSync(path.join(outMenu, `${slugify(name)}.svg`), menuSvg(name));
for (const name of comboNames) {
  const main = name.split(" + ")[0];
  fs.writeFileSync(path.join(outCombo, `${slugify(name)}.svg`), comboSvg(name, ITEMS[main][0]));
}
console.log(`Wrote ${menuNames.size} menu images and ${comboNames.size} combo images.`);
