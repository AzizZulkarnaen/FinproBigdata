"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ClipboardCheck,
  CupSoda,
  Info,
  Layers,
  Leaf,
  MapPin,
  Menu,
  PencilLine,
  Scale,
  ShieldCheck,
  Sprout,
  Store,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { IndonesiaMap } from "@/components/indonesia-map";

type Screen = "criteria" | "recommendations" | "detail";
type Criteria = {
  province: string;
  category: "Food" | "Beverage";
  budget: number;
  profit: number;
};

const provinces = [
  "Aceh","Sumatera Utara","Sumatera Barat","Riau","Kepulauan Riau","Jambi","Sumatera Selatan","Bengkulu","Lampung","Kepulauan Bangka Belitung","Banten","DKI Jakarta","Jawa Barat","Jawa Tengah","DI Yogyakarta","Jawa Timur","Bali","Nusa Tenggara Barat","Nusa Tenggara Timur","Kalimantan Barat","Kalimantan Tengah","Kalimantan Selatan","Kalimantan Timur","Kalimantan Utara","Sulawesi Utara","Sulawesi Tengah","Sulawesi Selatan","Sulawesi Tenggara","Gorontalo","Sulawesi Barat","Maluku","Maluku Utara","Papua","Papua Barat","Papua Selatan","Papua Tengah","Papua Pegunungan","Papua Barat Daya",
];

const menuSeed = [
  { name: "Rawon", category: "Traditional cuisine", score: 92, interest: "High", competition: "Moderate", cost: 14000, margin: 48, image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85", reason: "Strong regional demand with a differentiated traditional menu and stable ingredient availability." },
  { name: "Nasi Pecel", category: "Traditional cuisine", score: 89, interest: "High", competition: "Moderate", cost: 9000, margin: 52, image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85", reason: "Accessible production cost and familiar flavors support broad market appeal." },
  { name: "Tahu Tek", category: "Street food", score: 87, interest: "Stable", competition: "Low", cost: 7000, margin: 55, image: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&q=85", reason: "Low-cost ingredients and lower local competition offer an entry opportunity." },
  { name: "Soto Lamongan", category: "Traditional cuisine", score: 84, interest: "Stable", competition: "Moderate", cost: 11000, margin: 50, image: "https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=900&q=85", reason: "Recognizable regional identity with flexible serving combinations." },
  { name: "Es Dawet Ayu", category: "Beverage", score: 81, interest: "Growing", competition: "Low", cost: 6000, margin: 58, image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85", reason: "Complementary beverage product with potential shared retail traffic." },
];

const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const heroImage = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=88";

const scenePhotos = {
  coffee: photo("photo-1527512666523-bb0e4389d842", 600),
  vendor: photo("photo-1710488140458-e1757928a9f8", 600),
  market: photo("photo-1650622053962-7510f5bbda65", 700),
};

const regionPhotos = {
  sumatra: { island: "Sumatra", place: "Lake Toba, Sumatera Utara", src: photo("photo-1617414524442-8423e98a7989") },
  jakarta: { island: "Java", place: "Monas, DKI Jakarta", src: photo("photo-1740500892840-c6f243e2c71e") },
  jabar: { island: "Java", place: "Tea plantation, Bandung", src: photo("photo-1730080783427-be87be437db3") },
  jateng: { island: "Java", place: "Borobudur, Jawa Tengah", src: photo("photo-1677046532505-8ed2597fd659") },
  diy: { island: "Java", place: "Prambanan, DI Yogyakarta", src: photo("photo-1765680482008-45427d959099") },
  jatim: { island: "Java", place: "Mount Bromo, Jawa Timur", src: photo("photo-1686553038356-c2b7162885c6") },
  bali: { island: "Bali", place: "Tegallalang, Bali", src: photo("photo-1555400038-63f5ba517a47") },
  ntb: { island: "Nusa Tenggara", place: "Street vendor, Lombok", src: photo("photo-1710488140458-e1757928a9f8") },
  ntt: { island: "Nusa Tenggara", place: "Padar Island, Nusa Tenggara Timur", src: photo("photo-1604560929658-bbc3c2ba6a36") },
  kalimantan: { island: "Kalimantan", place: "Berau, Kalimantan Timur", src: photo("photo-1719546745255-71ed9270a0e2") },
  sulawesi: { island: "Sulawesi", place: "Tana Toraja, Sulawesi Selatan", src: photo("photo-1676134690674-fa97718b8510") },
  maluku: { island: "Maluku", place: "Ora Beach, Maluku", src: photo("photo-1588450825409-fc4e5145ea73") },
  papua: { island: "Papua", place: "Raja Ampat, Papua Barat Daya", src: photo("photo-1703769605314-18648cfc3428") },
};

const provinceRegion: Record<string, keyof typeof regionPhotos> = {
  "Aceh": "sumatra", "Sumatera Utara": "sumatra", "Sumatera Barat": "sumatra", "Riau": "sumatra", "Kepulauan Riau": "sumatra",
  "Jambi": "sumatra", "Sumatera Selatan": "sumatra", "Bengkulu": "sumatra", "Lampung": "sumatra", "Kepulauan Bangka Belitung": "sumatra",
  "Banten": "jabar", "DKI Jakarta": "jakarta", "Jawa Barat": "jabar", "Jawa Tengah": "jateng", "DI Yogyakarta": "diy", "Jawa Timur": "jatim",
  "Bali": "bali", "Nusa Tenggara Barat": "ntb", "Nusa Tenggara Timur": "ntt",
  "Kalimantan Barat": "kalimantan", "Kalimantan Tengah": "kalimantan", "Kalimantan Selatan": "kalimantan", "Kalimantan Timur": "kalimantan", "Kalimantan Utara": "kalimantan",
  "Sulawesi Utara": "sulawesi", "Sulawesi Tengah": "sulawesi", "Sulawesi Selatan": "sulawesi", "Sulawesi Tenggara": "sulawesi", "Gorontalo": "sulawesi", "Sulawesi Barat": "sulawesi",
  "Maluku": "maluku", "Maluku Utara": "maluku",
  "Papua": "papua", "Papua Barat": "papua", "Papua Selatan": "papua", "Papua Tengah": "papua", "Papua Pegunungan": "papua", "Papua Barat Daya": "papua",
};

const regionPhoto = (name: string) => (provinceRegion[name] ? regionPhotos[provinceRegion[name]] : undefined);

function BarsIcon({size = 24, strokeWidth = 2}:{size?:number;strokeWidth?:number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="13" width="4" height="7.5" rx="1" />
      <rect x="10" y="8.5" width="4" height="12" rx="1" />
      <rect x="16.5" y="3.5" width="4" height="17" rx="1" />
    </svg>
  );
}

const howSteps = [
  { title: "Set your criteria", text: "Choose a province, food or beverage, your starting budget and a monthly profit target.", Icon: MapPin },
  { title: "Compare ranked menus", text: "Menus are ranked by regional suitability, competition, trend stability and financial feasibility.", Icon: BarsIcon },
  { title: "Test the numbers", text: "Open a menu to explore combo ideas, break-even point and a four-dimension sustainability check.", Icon: ClipboardCheck },
];

export default function Home() {
  const [screen, setScreen] = useState<Screen>("criteria");
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<"Food" | "Beverage">("Food");
  const [province, setProvince] = useState("");
  const [budget, setBudget] = useState("");
  const [profit, setProfit] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState(menuSeed[0]);
  const [detailTab, setDetailTab] = useState<"combo" | "sustainability">("combo");

  const criteria: Criteria = useMemo(() => ({
    province: province || "Jawa Timur",
    category,
    budget: Number(budget.replace(/\D/g,"")) || 5000000,
    profit: Number(profit.replace(/\D/g,"")) || 3000000,
  }), [province, category, budget, profit]);

  const generate = () => {
    const nextErrors: Record<string, string> = {};
    if (!province) nextErrors.province = "Pilih provinsi";
    if (!budget || Number(budget.replace(/\D/g,"")) <= 0) nextErrors.budget = "Masukkan modal awal";
    if (!profit || Number(profit.replace(/\D/g,"")) <= 0) nextErrors.profit = "Masukkan target laba";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setScreen("recommendations");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 900);
  };

  const formatInput = (value: string) => {
    const digits = value.replace(/\D/g,"");
    if (!digits) return "";
    return new Intl.NumberFormat("id-ID").format(Number(digits));
  };

  const openMenu = (item: (typeof menuSeed)[number]) => {
    setSelectedMenu(item);
    setScreen("detail");
    setDetailTab("combo");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startAnalysis = () => {
    setScreen("criteria");
    window.setTimeout(() => document.getElementById("business-form")?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  const [featured, ...others] = menuSeed;
  const selectedRegion = regionPhoto(province);
  const resultRegion = regionPhoto(criteria.province);

  return (
    <main className="site-main min-h-screen text-[var(--navy)]">
      <Header screen={screen} onMenu={() => setMenuOpen(true)} onHome={() => setScreen("criteria")} onStart={startAnalysis} />
      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} onHome={() => setScreen("criteria")} onStart={startAnalysis} />}

      {screen === "criteria" && (
        <>
          <section className="hero">
            <div className="shell hero-stage">
              <div className="hero-copy">
                <p className="eyebrow reveal">Culinary intelligence for Indonesian UMKM</p>
                <h1 className="hero-title reveal" style={delay(80)}>
                  <span className="hero-line">Find the <span className="title-pill" aria-hidden="true"><img src={heroImage} alt="" fetchPriority="high" /></span> culinary</span>{" "}
                  <span className="hero-line">business your region</span>{" "}
                  <span className="hero-line">is hungry for.</span>
                </h1>
                <p className="hero-sub reveal" style={delay(180)}>
                  Discover culinary opportunities based on regional market trends, competition, financial feasibility, and business sustainability.
                </p>
                <div className="hero-actions reveal" style={delay(260)}>
                  <button onClick={() => document.getElementById("criteria-form")?.scrollIntoView({ behavior:"smooth" })} className="btn btn-primary">
                    Start business analysis <ArrowDown size={17} />
                  </button>
                  <a href="#methodology" className="btn btn-ghost">How we score opportunities</a>
                </div>
              </div>
            </div>

            <div className="float-layer">
                <div className="float-slot slot-a" aria-hidden="true">
                  <figure className="float-card polaroid" style={{ "--r": "-8deg", "--dur": "7s" } as CSSProperties}>
                    <img src={featured.image} alt="" />
                    <figcaption>{featured.name}<b>{featured.score}</b></figcaption>
                  </figure>
                </div>
                <div className="float-slot slot-b" aria-hidden="true">
                  <figure className="float-card polaroid" style={{ "--r": "7deg", "--dur": "8.5s" } as CSSProperties}>
                    <img src={scenePhotos.coffee} alt="" />
                    <figcaption>Coffee culture</figcaption>
                  </figure>
                </div>
                <div className="float-slot slot-c" aria-hidden="true">
                  <figure className="float-card polaroid" style={{ "--r": "5deg", "--dur": "9s" } as CSSProperties}>
                    <img src={scenePhotos.vendor} alt="" />
                    <figcaption>Street food stalls</figcaption>
                  </figure>
                </div>
                <div className="float-slot slot-d">
                  <div className="float-card shortlist-card" role="group" aria-label="Sample shortlist" style={{ "--r": "-3deg", "--dur": "8s" } as CSSProperties}>
                    <div className="shortlist-head">
                      <p>Sample shortlist</p>
                      <span className="region-tag"><MapPin size={13} /> {criteria.province}</span>
                    </div>
                    <ol className="shortlist-list">
                      {menuSeed.slice(0, 3).map((item, index) => (
                        <li key={item.name} style={{ "--i": index } as CSSProperties}>
                          <img src={item.image} alt="" className="shortlist-thumb" loading="lazy" />
                          <span className="shortlist-dish">{item.name}</span>
                          <span className="shortlist-leader" aria-hidden="true" />
                          <span className="shortlist-score">{item.score}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="shortlist-foot">Opportunity score, ranked from regional data</p>
                  </div>
                </div>
            </div>
          </section>

          <div className="marquee">
            <p className="sr-only">Kulineria covers all {provinces.length} provinces of Indonesia.</p>
            <div className="marquee-track" aria-hidden="true">
              {[0, 1].map(copy => (
                <div key={copy} className="marquee-group">
                  {provinces.map(p => <span key={p}>{p}</span>)}
                </div>
              ))}
            </div>
          </div>

          <section id="criteria-form" className="how-section">
            <div className="how-band">
              <div className="how-decor" aria-hidden="true">
                <span className="how-blob how-blob-blue" />
                <span className="how-blob how-blob-peach" />
                <span className="how-blob how-blob-peach-low" />
                <span className="how-ring" />
                <svg className="how-leaf" viewBox="0 0 200 260">
                  <path d="M104 258C102 196 108 124 150 22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  {[[104, 222, -38], [105, 190, -146], [108, 150, -44], [114, 114, -138], [123, 80, -52], [134, 52, -132], [148, 24, -72]].map(([x, y, r]) => (
                    <path key={`${x}-${y}`} d="M0 0C16-15 44-17 66 0C44 15 16 15 0 0Z" fill="currentColor" transform={`translate(${x} ${y}) rotate(${r})`} />
                  ))}
                </svg>
              </div>
              <div className="shell how-grid">
                <div className="how-intro reveal-up">
                  <p className="how-eyebrow">How it works</p>
                  <h2 className="how-title">
                    <span>Four inputs</span>{" "}
                    <span>in, a ranked</span>{" "}
                    <span><em>shortlist</em> out.</span>
                  </h2>
                  <p className="how-sub">Recommendations are generated only after you complete this analysis.</p>
                  <figure className="how-photo" aria-hidden="true">
                    <img src={scenePhotos.market} alt="" loading="lazy" />
                    <figcaption>Fresh ingredients, local markets</figcaption>
                    <svg className="how-spark" viewBox="0 0 48 48">
                      <path d="M6 30 18 6M8 38 38 24M14 44 40 44" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                    </svg>
                  </figure>
                </div>
                <ol className="steps">
                  {howSteps.map(({ title, text, Icon }, index) => (
                    <li key={title} className="step reveal-up">
                      <span className="step-icon" aria-hidden="true"><Icon size={34} strokeWidth={1.6} /></span>
                      <div className="step-body">
                        <span className="step-num">{String(index + 1).padStart(2, "0")}</span>
                        <h3>{title}</h3>
                        <p>{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="shell criteria-block">
              <div id="business-form" className="criteria-grid">
                <div className="form-card reveal-up" aria-busy={loading}>
                  <div className="form-card-head">
                    <h3>Tell us about your business idea</h3>
                    <p>Fields marked with <b className="text-[var(--terracotta-ink)]">*</b> are required.</p>
                  </div>
                  <div className="form-fields">
                    <label className="field">
                      <span>Province <b>*</b></span>
                      <div className="relative">
                        <MapPin className="field-icon" size={18} />
                        <select value={province} onChange={e => setProvince(e.target.value)} className={`${errors.province ? "input error" : "input"}${province ? "" : " is-empty"}`}>
                          <option value="">Select province</option>
                          {provinces.map(p => <option key={p}>{p}</option>)}
                        </select>
                        <ChevronDown className="field-chevron" size={18} />
                      </div>
                      {errors.province && <small className="visible">{errors.province}</small>}
                    </label>
                    <div className="field">
                      <span>Business category <b>*</b></span>
                      <div className="segmented">
                        {(["Food","Beverage"] as const).map(item => (
                          <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`category-button ${category === item ? "active" : ""}`}>
                            {item === "Food" ? <UtensilsCrossed size={18} /> : <CupSoda size={18} />}
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="field">
                      <span>Available budget <b>*</b></span>
                      <div className={`currency-input${errors.budget ? " error" : ""}`}><em>Rp</em><input value={budget} onChange={e => setBudget(formatInput(e.target.value))} inputMode="numeric" placeholder="5.000.000" /></div>
                      <small className={errors.budget ? "visible" : ""}>{errors.budget || "Available initial business capital"}</small>
                    </label>
                    <label className="field">
                      <span>Target monthly profit <b>*</b></span>
                      <div className={`currency-input${errors.profit ? " error" : ""}`}><em>Rp</em><input value={profit} onChange={e => setProfit(formatInput(e.target.value))} inputMode="numeric" placeholder="3.000.000" /></div>
                      <small className={errors.profit ? "visible" : ""}>{errors.profit || "Desired net operating profit per month"}</small>
                    </label>
                  </div>
                  <div className="form-actions">
                    <button onClick={generate} disabled={loading} className="btn btn-primary btn-lg w-full sm:w-auto">
                      {loading ? <><span className="spinner" /> Analyzing criteria...</> : <>Generate my recommendations <ArrowUpRight size={18} /></>}
                    </button>
                    <p className="form-note"><ShieldCheck size={16} /> Results are estimates, not guarantees.</p>
                  </div>
                </div>

                <aside className="region-panel reveal-up">
                  <div className="region-photo">
                    {selectedRegion ? (
                      <img key={selectedRegion.src} src={selectedRegion.src} alt={selectedRegion.place} className="region-photo-img" />
                    ) : (
                      <div className="region-collage" aria-hidden="true">
                        {[regionPhotos.sumatra, regionPhotos.bali, regionPhotos.papua].map((item, index) => (
                          <span key={item.place} className="polaroid" style={{ "--r": `${[-9, 2, 10][index]}deg` } as CSSProperties}><img src={item.src} alt="" loading="lazy" /></span>
                        ))}
                      </div>
                    )}
                    <div className="region-photo-meta">
                      <p className="panel-label">Your region</p>
                      <p className={`region-name${province ? "" : " is-empty"}`}>{province || "Choose a province"}</p>
                      <p className="region-place">{selectedRegion ? <><span className="island-chip">{selectedRegion.island}</span>{selectedRegion.place}</> : "Each province has its own market signals"}</p>
                    </div>
                  </div>
                  <div className="region-body">
                    <div className="region-map"><IndonesiaMap selected={province} /></div>
                    <p className="region-count">{provinces.length} provinces available</p>
                    <div className="region-factors">
                      <h3>How recommendations work</h3>
                      <ul className="factor-list">
                        {[
                          { label: "Regional market suitability", icon: <MapPin size={16} /> },
                          { label: "Competition and trend stability", icon: <TrendingUp size={16} /> },
                          { label: "Budget and target profit", icon: <Wallet size={16} /> },
                        ].map(item => (
                          <li key={item.label}><span className="factor-icon">{item.icon}</span>{item.label}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </section>
        </>
      )}

      {screen === "recommendations" && (
        <section className="screen-enter results">
          <div className="shell">
            <button onClick={() => setScreen("criteria")} className="back-button"><ArrowLeft size={17} /> Edit criteria</button>
            <div className="results-head">
              <div>
                <div className="illustrative-badge"><Info size={14} /> Illustrative preview</div>
                <h1 className="page-title">
                  Recommended for{" "}
                  {resultRegion && <span className="title-pill" aria-hidden="true"><img src={resultRegion.src} alt="" /></span>}{" "}
                  {criteria.province}
                </h1>
                <p className="page-sub">Ranked using regional suitability, competition, trend stability, and financial feasibility.</p>
              </div>
              <div className="locator">
                <div className="locator-top">
                  <p className="panel-label">Selected province</p>
                  <span>{criteria.province}</span>
                </div>
                <div className="region-map"><IndonesiaMap selected={criteria.province} /></div>
                {resultRegion && <p className="locator-place"><span className="island-chip">{resultRegion.island}</span>{resultRegion.place}</p>}
              </div>
            </div>

            <dl className="criteria-strip">
              <SummaryChip label="Province" value={criteria.province} />
              <SummaryChip label="Category" value={criteria.category} />
              <SummaryChip label="Budget" value={rupiah(criteria.budget)} />
              <SummaryChip label="Target profit" value={rupiah(criteria.profit)} />
            </dl>

            <button onClick={() => openMenu(featured)} className="featured-card reveal-up">
              <div className="featured-visual">
                <div className="polaroid featured-polaroid">
                  <img src={featured.image} alt={featured.name} />
                  <span className="polaroid-caption">{featured.name}</span>
                </div>
                <span className="rank-sticker">#1</span>
              </div>
              <div className="featured-body">
                <div className="featured-top">
                  <div className="min-w-0">
                    <p className="rank-label">#1 Recommended</p>
                    <p className="dish-category">{featured.category}</p>
                    <h2 className="dish-name featured-name">{featured.name}</h2>
                  </div>
                  <ScoreRing score={featured.score} />
                </div>
                <p className="featured-reason">{featured.reason}</p>
                <div className="metric-grid">
                  <Metric label="Interest" value={featured.interest} tone="teal" />
                  <Metric label="Competition" value={featured.competition} />
                  <Metric label="Est. cost/serving" value={rupiah(featured.cost)} />
                  <Metric label="Gross margin" value={`${featured.margin}%`} tone="teal" />
                </div>
                <div className="featured-foot">
                  <span className="featured-foot-note">Highest opportunity score</span>
                  <span className="btn btn-primary featured-cta">View analysis <ArrowUpRight size={17} /></span>
                </div>
              </div>
            </button>

            <div className="rank-list reveal-up">
              <div className="rank-list-title">
                <h2>More opportunities</h2>
                <p>Select a menu to see its analysis</p>
              </div>
              <div className="rank-head" aria-hidden="true">
                <span>Rank</span><span /><span>Menu</span><span>Interest</span><span>Competition</span><span>Cost/serving</span><span>Gross margin</span><span>Score</span>
              </div>
              {others.map((item, index) => (
                <button key={item.name} onClick={() => openMenu(item)} className="rank-row">
                  <span className="rank-num">#{index + 2}</span>
                  <span className="rank-thumb"><img src={item.image} alt={item.name} loading="lazy" /><b>#{index + 2}</b></span>
                  <span className="rank-dish">
                    <span className="dish-name">{item.name}</span>
                    <span className="dish-category">{item.category}</span>
                  </span>
                  <span className="rank-metrics">
                    <RankMetric label="Interest" value={item.interest} tone="teal" />
                    <RankMetric label="Competition" value={item.competition} />
                    <RankMetric label="Cost/serving" value={rupiah(item.cost)} />
                    <RankMetric label="Gross margin" value={`${item.margin}%`} />
                  </span>
                  <span className="rank-score">
                    <b>{item.score}</b>
                    <span className="score-bar" aria-hidden="true"><i style={{ width: `${item.score}%` }} /></span>
                  </span>
                  <ArrowUpRight size={18} className="rank-go" />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {screen === "detail" && (
        <DetailView
          criteria={criteria}
          menu={selectedMenu}
          tab={detailTab}
          setTab={setDetailTab}
          onBack={() => setScreen("recommendations")}
        />
      )}
      <Footer />
    </main>
  );
}

function BrandMark() {
  return (
    <svg viewBox="0 0 40 40" className="brand-mark" aria-hidden="true">
      <rect width="40" height="40" rx="12" className="mark-bg" />
      <path d="M9 21.5h22a11 11 0 0 1-22 0Z" className="mark-bowl" />
      <path d="M15 17v-3M20 17v-7M25 17v-5" className="mark-steam" fill="none" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function BrandText() {
  return <span><span className="brand-name">Kulineria</span><span className="brand-sub">UMKM Intelligence</span></span>;
}

type NavSection = "home" | "how" | "method" | null;

function useActiveSection(screen: Screen) {
  const [active, setActive] = useState<NavSection>("home");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = window.innerHeight * 0.45;
        const reached = (id: string) => {
          const el = document.getElementById(id);
          return !!el && el.getBoundingClientRect().top <= line;
        };
        setActive(reached("methodology") ? "method" : reached("criteria-form") ? "how" : document.querySelector(".hero") ? "home" : null);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [screen]);
  return active;
}

function Header({screen,onMenu,onHome,onStart}:{screen:Screen;onMenu:()=>void;onHome:()=>void;onStart:()=>void}) {
  const active = useActiveSection(screen);
  const linkClass = (section: NavSection) => `nav-link${active === section ? " is-active" : ""}`;
  return (
    <header className="site-header">
      <div className="shell nav-bar">
        <button onClick={onHome} className="brand">
          <BrandMark />
          <BrandText />
        </button>
        <div className="nav-right">
          <nav className="nav hidden md:flex" aria-label="Main">
            <button onClick={onHome} className={linkClass("home")} data-label="Home" aria-current={active === "home" ? "true" : undefined}>Home</button>
            <a href="#criteria-form" className={linkClass("how")} data-label="How It Works" aria-current={active === "how" ? "true" : undefined}>How It Works</a>
            <a href="#methodology" className={linkClass("method")} data-label="Methodology" aria-current={active === "method" ? "true" : undefined}>Methodology</a>
          </nav>
          <button onClick={onStart} className="nav-cta hidden md:inline-flex">Get Started <ArrowRight size={17} /></button>
          <button onClick={onMenu} className="icon-button md:hidden" aria-label="Open menu"><Menu size={19} /></button>
        </div>
      </div>
    </header>
  );
}

function MobileMenu({onClose,onHome,onStart}:{onClose:()=>void;onHome:()=>void;onStart:()=>void}) {
  return (
    <div className="mobile-menu on-dark" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="shell mobile-menu-top">
        <span className="brand"><BrandMark /><BrandText /></span>
        <button onClick={onClose} className="icon-button" aria-label="Close menu"><X size={20} /></button>
      </div>
      <nav className="shell mobile-nav">
        <button onClick={() => { onHome(); onClose(); }}>Home <ArrowUpRight size={24} /></button>
        <a href="#criteria-form" onClick={onClose}>How It Works <ArrowUpRight size={24} /></a>
        <a href="#methodology" onClick={onClose}>Methodology <ArrowUpRight size={24} /></a>
      </nav>
      <div className="shell mobile-menu-cta">
        <button onClick={() => { onStart(); onClose(); }} className="nav-cta">Get Started <ArrowRight size={18} /></button>
      </div>
      <p className="shell mobile-menu-foot">Regional culinary intelligence for Indonesian UMKM</p>
    </div>
  );
}

function SummaryChip({label,value}:{label:string;value:string}) {
  return <div className="summary-chip"><dt>{label}</dt><dd>{value}</dd></div>;
}

function Metric({label,value,tone}:{label:string;value:string;tone?: "teal"}) {
  return <div className="metric"><p className="metric-label">{label}</p><p className={`metric-value ${tone ? "text-[var(--teal-ink)]" : "text-[var(--navy)]"}`}>{value}</p></div>;
}

function RankMetric({label,value,tone}:{label:string;value:string;tone?: "teal"}) {
  return <span className="rank-metric"><span className="rank-metric-label">{label}</span><span className={`rank-metric-value ${tone ? "text-[var(--teal-ink)]" : ""}`}>{value}</span></span>;
}

function ScoreRing({score,size=88}:{score:number;size?:number}) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="score-ring" style={{ width: size, height: size, "--c": circumference } as CSSProperties} role="img" aria-label={`Opportunity score ${score}`}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} className="track" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} className="fill" strokeWidth={stroke} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - score / 100)} />
      </svg>
      <div><span>{score}</span><small>score</small></div>
    </div>
  );
}

function PanelHead({icon,dimension,title,tone}:{icon:React.ReactNode;dimension:string;title:string;tone:"terracotta"|"gold"|"teal"}) {
  return (
    <div className="panel-head">
      <div className={`panel-icon tone-${tone}`}>{icon}</div>
      <div><p className="panel-dimension">{dimension}</p><h3 className="panel-title">{title}</h3></div>
    </div>
  );
}

function ChartTooltip({active,payload,label}:TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map(entry => (
        <div key={String(entry.dataKey)} className="chart-tooltip-row">
          <i className={`line-key${entry.dataKey === "forecast" ? " is-forecast" : ""}`} />
          <b>{String(entry.value)}</b>
          <span>{String(entry.name)}</span>
        </div>
      ))}
    </div>
  );
}

const scenarioRamp = ["#DBA992", "#D08D70", "#BF6F4F", "#9A4F36"];

function DetailView({criteria,menu,tab,setTab,onBack}:{criteria:Criteria;menu:(typeof menuSeed)[number];tab:"combo"|"sustainability";setTab:(tab:"combo"|"sustainability")=>void;onBack:()=>void}) {
  const [price,setPrice] = useState(menu.cost * 2.1);
  const [fixedCost,setFixedCost] = useState(4200000);
  const [sales,setSales] = useState(100);
  const grossProfit = price-menu.cost;
  const margin = price ? (grossProfit/price)*100 : 0;
  const contribution = grossProfit*sales-fixedCost;
  const bepUnits = grossProfit ? Math.ceil(fixedCost/grossProfit) : 0;
  const requiredUnits = grossProfit ? Math.ceil((fixedCost+criteria.profit)/grossProfit) : 0;

  const combos = [
    {name:`${menu.name} + Rice + Salted Egg`,items:["Main menu","Rice","Salted egg"],hpp:menu.cost+4500+3500,price:price+7000,reason:"Moderately priced pairing with strong ingredient overlap."},
    {name:`${menu.name} + Rice + Tempeh`,items:["Main menu","Rice","Fried tempeh"],hpp:menu.cost+4500+3000,price:price+6500,reason:"A cost-efficient combination with familiar local sides."},
    {name:`${menu.name} + Rice + Iced Tea`,items:["Main menu","Rice","Iced tea"],hpp:menu.cost+4500+2500,price:price+6000,reason:"Adds beverage sales while keeping the main menu central."},
  ];

  const forecast = [
    {month:"Jan",historical:62,forecast:64},{month:"Feb",historical:68,forecast:67},{month:"Mar",historical:65,forecast:69},
    {month:"Apr",historical:74,forecast:72},{month:"May",historical:71,forecast:75},{month:"Jun",historical:76,forecast:78},
  ];

  const scenarios = [0,10,20,30];

  return (
    <section className="screen-enter detail">
      <div className="detail-hero">
        <div className="shell">
          <button onClick={onBack} className="back-button"><ArrowLeft size={17} /> Back to recommendations</button>
          <div className="detail-head">
            <div className="detail-photo polaroid">
              <img src={menu.image} alt={menu.name} className="detail-thumb" />
              <span className="detail-score">{menu.score}</span>
            </div>
            <div className="detail-info">
              <p className="detail-label">Selected menu</p>
              <h1 className="dish-name detail-title">{menu.name}</h1>
              <ul className="context-chips detail-chips">
                <li><MapPin size={14} />{criteria.province}</li>
                <li>{criteria.category === "Food" ? <UtensilsCrossed size={14} /> : <CupSoda size={14} />}{criteria.category}</li>
                <li><Wallet size={14} />Budget {rupiah(criteria.budget)}</li>
              </ul>
            </div>
            <div className="illustrative-badge detail-badge"><Info size={14} /> Illustrative data</div>
          </div>
          <dl className="detail-stats">
            <div className="detail-stat"><dt>Opportunity score</dt><dd>{menu.score}</dd></div>
            <div className="detail-stat"><dt>Interest</dt><dd className="text-[var(--teal-ink)]">{menu.interest}</dd></div>
            <div className="detail-stat"><dt>Competition</dt><dd>{menu.competition}</dd></div>
            <div className="detail-stat"><dt>Est. cost/serving</dt><dd>{rupiah(menu.cost)}</dd></div>
          </dl>
          <div className="detail-tabs" role="tablist" aria-label="Menu analysis">
            <button role="tab" id="tab-combo" aria-selected={tab==="combo"} aria-controls="panel-combo" onClick={()=>setTab("combo")} className={`detail-tab ${tab==="combo"?"active":""}`}>Combo recommendations</button>
            <button role="tab" id="tab-sustainability" aria-selected={tab==="sustainability"} aria-controls="panel-sustainability" onClick={()=>setTab("sustainability")} className={`detail-tab ${tab==="sustainability"?"active":""}`}>Sustainability analysis</button>
          </div>
        </div>
      </div>

      {tab==="combo" ? (
        <div id="panel-combo" role="tabpanel" aria-labelledby="tab-combo" className="shell screen-enter detail-panel">
          <div className="section-head">
            <p className="eyebrow">Complementary combinations</p>
            <h2 className="section-title">Build around {menu.name}</h2>
            <p className="section-sub">Each combo is priced from your selling price assumption.</p>
          </div>
          <div className="combo-grid">
            {combos.map((combo,index)=>{
              const profitShare = combo.price > 0 ? Math.min(Math.max((combo.price-combo.hpp)/combo.price,0),1) : 0;
              const comboMargin = combo.price ? ((combo.price-combo.hpp)/combo.price)*100 : 0;
              return (
                <article key={combo.name} className="combo-card reveal-up" style={{ "--r": `${[-1.2, 0.8, -0.6][index]}deg` } as CSSProperties}>
                  <div className="combo-media">
                    {[menu.image,"https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80","https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=400&q=80"].map((src,i)=><img key={i} src={src} alt="" loading="lazy" />)}
                    <span className="combo-index">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="combo-body">
                    <p className="combo-alt">Alternative {index+1}</p>
                    <h3 className="dish-name combo-name">{combo.name}</h3>
                    <ul className="chip-list">{combo.items.map(item => <li key={item}>{item}</li>)}</ul>
                    <p className="combo-reason">{combo.reason}</p>
                    <div className="combo-numbers">
                      <dl className="receipt">
                        <div className="receipt-row"><dt>Estimated HPP</dt><dd>{rupiah(combo.hpp)}</dd></div>
                        <div className="receipt-row"><dt>Selling price</dt><dd>{rupiah(combo.price)}</dd></div>
                        <div className="receipt-row total"><dt>Gross profit</dt><dd className="text-[var(--teal-ink)]">{rupiah(combo.price-combo.hpp)}</dd></div>
                      </dl>
                      <div className="split" role="img" aria-label={`HPP ${rupiah(combo.hpp)}, gross profit ${rupiah(combo.price-combo.hpp)}`}>
                        <div className="split-bar">
                          {profitShare < 1 && <span className="split-cost" style={{ flexGrow: 1 - profitShare }} />}
                          {profitShare > 0 && <span className="split-profit" style={{ flexGrow: profitShare }} />}
                        </div>
                        <div className="split-legend">
                          <span><i className="split-cost" />HPP</span>
                          <span><i className="split-profit" />Gross profit ({comboMargin.toFixed(0)}% of price)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div id="panel-sustainability" role="tabpanel" aria-labelledby="tab-sustainability" className="shell screen-enter detail-panel">
          <div className="section-head">
            <p className="eyebrow">Four-dimension assessment</p>
            <h2 className="section-title">Business sustainability</h2>
            <p className="section-sub">Economic, market, operational and environmental dimensions for {menu.name}.</p>
          </div>
          <div className="sust-grid">
            <article className="panel span-7 reveal-up">
              <PanelHead icon={<Store size={20} />} dimension="Economic" title="Financial feasibility" tone="terracotta" />
              <div className="assumptions">
                <p className="assumptions-title"><PencilLine size={15} /> Adjust your assumptions</p>
                <div className="assumption-fields">
                  <label className="assumption-field">
                    <span>Selling price</span>
                    <div className="assumption-wrap"><em>Rp</em><input className="assumption-input" type="number" value={Math.round(price)} onChange={e=>setPrice(Number(e.target.value)||0)} /></div>
                  </label>
                  <label className="assumption-field">
                    <span>Fixed costs / month</span>
                    <div className="assumption-wrap"><em>Rp</em><input className="assumption-input" type="number" value={fixedCost} onChange={e=>setFixedCost(Number(e.target.value)||0)} /></div>
                  </label>
                </div>
              </div>
              <div className="kpi-grid">
                <div className="kpi"><p className="kpi-label">BEP (break-even point)</p><p className="kpi-value">{bepUnits.toLocaleString("id-ID")} servings</p></div>
                <div className="kpi"><p className="kpi-label">Sales needed for target profit</p><p className="kpi-value">{requiredUnits.toLocaleString("id-ID")} / month</p></div>
                <div className="kpi"><p className="kpi-label">Estimated monthly contribution</p><p className={`kpi-value ${contribution < 0 ? "is-negative" : "is-positive"}`}>{rupiah(contribution)}</p><p className="kpi-hint">At {sales.toLocaleString("id-ID")} servings / month</p></div>
                <div className="kpi"><p className="kpi-label">Gross margin</p><p className="kpi-value">{margin.toFixed(1)}%</p></div>
              </div>
              <dl className="receipt">
                <div className="receipt-row"><dt>Initial capital</dt><dd>{rupiah(criteria.budget)}</dd></div>
                <div className="receipt-row"><dt>Production cost / serving</dt><dd>{rupiah(menu.cost)}</dd></div>
                <div className="receipt-row"><dt>Gross profit / serving</dt><dd className="text-[var(--teal-ink)]">{rupiah(grossProfit)}</dd></div>
              </dl>
            </article>

            <article className="panel tint-sky span-5 reveal-up">
              <PanelHead icon={<TrendingUp size={20} />} dimension="Market" title="Search-interest outlook" tone="gold" />
              <div className="chart-legend">
                <span><i className="line-key" />Historical</span>
                <span><i className="line-key is-forecast" />Illustrative forecast</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={forecast} margin={{top:10,right:10,left:-14,bottom:0}}>
                    <CartesianGrid stroke="#ECE5DA" vertical={false} />
                    <XAxis dataKey="month" tick={{fontSize:12,fill:"#5B6676"}} axisLine={{stroke:"#D6CAB8"}} tickLine={false} dy={6} />
                    <YAxis domain={[40,100]} ticks={[40,60,80,100]} tick={{fontSize:12,fill:"#5B6676"}} axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={ChartTooltip} cursor={{stroke:"#C9BEAD",strokeWidth:1}} />
                    <Line type="monotone" dataKey="historical" name="Historical" stroke="#2F5D96" strokeWidth={2} dot={{r:4,fill:"#2F5D96",stroke:"#FFFFFF",strokeWidth:2}} activeDot={{r:5.5,fill:"#2F5D96",stroke:"#FFFFFF",strokeWidth:2}} />
                    <Line type="monotone" dataKey="forecast" name="Illustrative forecast" stroke="#C8795A" strokeWidth={2} strokeDasharray="6 5" dot={{r:4,fill:"#C8795A",stroke:"#FFFFFF",strokeWidth:2,strokeDasharray:"0"}} activeDot={{r:5.5,fill:"#C8795A",stroke:"#FFFFFF",strokeWidth:2,strokeDasharray:"0"}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-note">Google Trends values indicate relative search interest, not actual customers or guaranteed demand.</p>
            </article>

            <article className="panel tint-blush span-6 reveal-up">
              <PanelHead icon={<ShieldCheck size={20} />} dimension="Operational" title="Cost resilience" tone="teal" />
              <p className="panel-sub">HPP per serving if ingredient prices rise</p>
              <div className="res-chart">
                {scenarios.map((pct,i)=>{const newCost=menu.cost*(1+pct/100);const ratio=newCost/(menu.cost*1.3);return (
                  <div key={pct} className="res-col">
                    <span className="res-value">{rupiah(newCost)}</span>
                    <span className="res-bar" style={{height:`calc((100% - 30px) * ${ratio.toFixed(4)})`,background:scenarioRamp[i]}} />
                  </div>
                );})}
              </div>
              <div className="res-labels">
                {scenarios.map(pct=><span key={pct}>{pct===0?"Baseline":`+${pct}%`}</span>)}
              </div>
              <div className="callout"><p className="callout-title">Key ingredient sensitivity</p><p>Illustrative scenario analysis: 10–30% ingredient increases should be recalculated from historical ingredient-price datasets.</p></div>
            </article>

            <article className="panel tint-teal span-6 reveal-up">
              <PanelHead icon={<Leaf size={20} />} dimension="Environmental" title="Resource efficiency" tone="teal" />
              <dl className="env-list">
                {[["Ingredient variety","Moderate"],["Shared ingredients","Potential"],["Local sourcing","To verify"]].map(([a,b],i)=><div key={a} className="env-item"><span className="env-icon" aria-hidden="true">{[<Sprout key="s" size={17} />,<Layers key="l" size={17} />,<MapPin key="m" size={17} />][i]}</span><dt>{a}</dt><dd>{b}</dd></div>)}
              </dl>
              <p className="panel-note">Environmental estimates require sufficient recipe, ingredient sourcing, and waste assumptions. This preview makes no carbon-emission claims.</p>
            </article>
          </div>

          <aside className="assessment reveal-up">
            <div>
              <p className="assessment-label">Overall assessment</p>
              <h3>Strong market positioning with financial discipline required</h3>
              <dl className="assessment-points">
                <div><dt>Strength</dt><dd>Regional identity and recognizable demand.</dd></div>
                <div><dt>Main risks</dt><dd>Fixed-cost burden, ingredient volatility, and uncertain regional competition.</dd></div>
              </dl>
              <p className="assessment-note">These estimates require actual Colab datasets and user assumptions.</p>
            </div>
            <div className="coverage">
              <p>Monthly fixed-cost coverage</p>
              <p className="coverage-value">{rupiah(fixedCost)}</p>
              <div className="meter"><div className="meter-fill w-[68%]" /></div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

function Footer() {
  return (
    <footer id="methodology" className="site-footer on-dark">
      <div className="shell method">
        <div className="method-head reveal-up">
          <div>
            <p className="eyebrow">Methodology</p>
            <h2 className="section-title">How Kulineria scores an opportunity</h2>
          </div>
          <p>Four lenses turn regional data into a ranked shortlist. Every figure is an estimate built from available datasets and your own assumptions.</p>
        </div>
        <div className="method-grid">
          <div className="method-item">
            <MapPin size={22} />
            <h3>Regional market trends</h3>
            <p>Menus are matched to your province by regional suitability and relative search interest from Google Trends.</p>
          </div>
          <div className="method-item">
            <TrendingUp size={22} />
            <h3>Competition analysis</h3>
            <p>Competition level and trend stability show how crowded a menu is and how steady its demand looks.</p>
          </div>
          <div className="method-item">
            <Scale size={22} />
            <h3>Financial feasibility</h3>
            <p>Cost per serving, gross margin and break-even point are tested against your budget and monthly profit target.</p>
          </div>
          <div className="method-item">
            <Leaf size={22} />
            <h3>Business sustainability</h3>
            <p>Economic, market, operational and environmental dimensions, including ingredient-cost scenarios of +10% to +30%.</p>
          </div>
        </div>
        <div className="formula">
          <div>
            <h3>The formulas behind the numbers</h3>
            <p>Used in the financial feasibility view of every menu.</p>
          </div>
          <dl>
            <div><dt>Gross profit / serving</dt><dd>Selling price − production cost (HPP)</dd></div>
            <div><dt>Gross margin</dt><dd>Gross profit ÷ selling price</dd></div>
            <div><dt>BEP (servings)</dt><dd>Fixed costs ÷ gross profit per serving, rounded up</dd></div>
            <div><dt>Sales for target profit</dt><dd>(Fixed costs + target profit) ÷ gross profit per serving</dd></div>
            <div><dt>Monthly contribution</dt><dd>Gross profit × servings sold − fixed costs</dd></div>
          </dl>
        </div>
      </div>
      <div className="shell">
        <div className="footer-bar">
          <span className="brand"><BrandMark /><BrandText /></span>
          <p className="footer-note"><BadgeCheck size={16} />Results are estimates based on available datasets and assumptions.</p>
          <p>© 2026 Kulineria UMKM Intelligence</p>
        </div>
      </div>
      <p className="footer-wordmark" aria-hidden="true">Kulineria</p>
    </footer>
  );
}