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
  Leaf,
  MapPin,
  Menu,
  PencilLine,
  Scale,
  ShieldCheck,
  Store,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { IndonesiaMap, PROVINCE_COORDINATES } from "@/components/indonesia-map";
import scoringDataImport from "@/data/scoring.json";
import comboDataImport from "@/data/combo.json";
import forecastDataImport from "@/data/forecast.json";
import competitorDataImport from "@/data/competitor.json";

type Screen = "criteria" | "recommendations" | "detail";
type Category =
  | "All"
  | "Makanan Berat"
  | "Camilan"
  | "Dessert & Kue"
  | "Minuman";
type Criteria = {
  province: string;
  category: Category;
  budget: number;
  profit: number;
};
type MenuItem = {
  name: string;
  category: string;
  score: number;
  cost: number;
  sellPrice: number;
  margin: number;
  gnn: number;
  interest: string;
  competition: string;
  availability: number;
  actualIngredients: number;
  proxyIngredients: number;
  unknownIngredients: number;
  competitorCount: number;
  status: string;
  rank: number;
  image: string;
  reason: string;
};
type ProvinceData = {
  all: Omit<MenuItem, "image" | "reason">[];
  categories: Record<string, Omit<MenuItem, "image" | "reason">[]>;
};
type ComboItem = {
  rank: number;
  name: string;
  proof: number;
  basis: string;
  normalPrice: number | null;
  suggestedPrice: number | null;
  detail: string;
};
type ForecastItem = {
  group: string;
  model: string;
  forecast: { month: string; forecast: number | null }[];
};
type AppHistoryState = {
  kulineriaApp?: true;
  screen?: Screen;
  province?: string;
  category?: Category;
  budget?: string;
  profit?: string;
  selectedMenu?: MenuItem;
  detailTab?: "combo" | "sustainability";
};

const provinces = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Bengkulu",
  "Lampung",
  "Kepulauan Bangka Belitung",
  "Banten",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Sulawesi Tengah",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Gorontalo",
  "Sulawesi Barat",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Selatan",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Barat Daya",
];

const scoringData = scoringDataImport as unknown as Record<
  string,
  ProvinceData
>;
const comboData = comboDataImport as unknown as Record<string, ComboItem[]>;
const forecastData = forecastDataImport as unknown as Record<
  string,
  ForecastItem
>;
const competitorData = competitorDataImport as unknown as Record<
  string,
  Record<string, number>
>;

const menuImages: Record<string, string> = {
  "Ayam bakar":
    "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=900&q=85",
  "Ayam geprek":
    "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&q=85",
  "Bubur ayam":
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
  Cireng:
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85",
  Donat:
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=85",
  "Es teler":
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85",
  "Nasi goreng":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85",
  Rawon:
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
};
const categoryImages: Record<string, string> = {
  "Makanan Berat":
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
  Camilan:
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85",
  "Dessert & Kue":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=85",
  Minuman:
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85",
};

function getMenuItems(province: string, category: Category): MenuItem[] {
  const provinceItems = scoringData[province];
  const source = provinceItems
    ? category === "All"
      ? provinceItems.all
      : provinceItems.categories[category]
    : undefined;
  const fallback = scoringData["Jawa Timur"];
  const selected = source?.length
    ? source
    : category === "All"
      ? fallback?.all
      : fallback?.categories[category];
  return (selected ?? []).map((item) => ({
    ...item,
    image: menuImages[item.name] ?? categoryImages[item.category] ?? heroImage,
    reason: `${item.category} dengan peluang regional skor ${item.score.toFixed(1)}. Ketersediaan bahan sekitar ${item.availability.toFixed(1)}%.`,
  }));
}

function getNearestMenuCompetitors(originProvince: string, menuName: string) {
  const origin = PROVINCE_COORDINATES[originProvince];
  if (!origin) return [];

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const distance = (coordinates: readonly [number, number]) => {
    const [lat1, lon1] = origin;
    const [lat2, lon2] = coordinates;
    const deltaLat = toRadians(lat2 - lat1);
    const deltaLon = toRadians(lon2 - lon1);
    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(deltaLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  return Object.entries(competitorData)
    .flatMap(([province, menus]) => {
      const coordinates = PROVINCE_COORDINATES[province];
      const count = menus[menuName];
      if (province === originProvince || !coordinates || count == null)
        return [];
      return [{ province, count, distance: distance(coordinates) }];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3);
}

const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const photo = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const heroImage =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=88";

const scenePhotos = {
  coffee: photo("photo-1527512666523-bb0e4389d842", 600),
  vendor: photo("photo-1710488140458-e1757928a9f8", 600),
  market: photo("photo-1650622053962-7510f5bbda65", 700),
};

const regionPhotos = {
  sumatra: {
    island: "Sumatra",
    place: "Lake Toba, Sumatera Utara",
    src: photo("photo-1617414524442-8423e98a7989"),
  },
  jakarta: {
    island: "Java",
    place: "Monas, DKI Jakarta",
    src: photo("photo-1740500892840-c6f243e2c71e"),
  },
  jabar: {
    island: "Java",
    place: "Tea plantation, Bandung",
    src: photo("photo-1730080783427-be87be437db3"),
  },
  jateng: {
    island: "Java",
    place: "Borobudur, Jawa Tengah",
    src: photo("photo-1677046532505-8ed2597fd659"),
  },
  diy: {
    island: "Java",
    place: "Prambanan, DI Yogyakarta",
    src: photo("photo-1765680482008-45427d959099"),
  },
  jatim: {
    island: "Java",
    place: "Mount Bromo, Jawa Timur",
    src: photo("photo-1686553038356-c2b7162885c6"),
  },
  bali: {
    island: "Bali",
    place: "Tegallalang, Bali",
    src: photo("photo-1555400038-63f5ba517a47"),
  },
  ntb: {
    island: "Nusa Tenggara",
    place: "Street vendor, Lombok",
    src: photo("photo-1710488140458-e1757928a9f8"),
  },
  ntt: {
    island: "Nusa Tenggara",
    place: "Padar Island, Nusa Tenggara Timur",
    src: photo("photo-1604560929658-bbc3c2ba6a36"),
  },
  kalimantan: {
    island: "Kalimantan",
    place: "Berau, Kalimantan Timur",
    src: photo("photo-1719546745255-71ed9270a0e2"),
  },
  sulawesi: {
    island: "Sulawesi",
    place: "Tana Toraja, Sulawesi Selatan",
    src: photo("photo-1676134690674-fa97718b8510"),
  },
  maluku: {
    island: "Maluku",
    place: "Ora Beach, Maluku",
    src: photo("photo-1588450825409-fc4e5145ea73"),
  },
  papua: {
    island: "Papua",
    place: "Raja Ampat, Papua Barat Daya",
    src: photo("photo-1703769605314-18648cfc3428"),
  },
};

const provinceRegion: Record<string, keyof typeof regionPhotos> = {
  Aceh: "sumatra",
  "Sumatera Utara": "sumatra",
  "Sumatera Barat": "sumatra",
  Riau: "sumatra",
  "Kepulauan Riau": "sumatra",
  Jambi: "sumatra",
  "Sumatera Selatan": "sumatra",
  Bengkulu: "sumatra",
  Lampung: "sumatra",
  "Kepulauan Bangka Belitung": "sumatra",
  Banten: "jabar",
  "DKI Jakarta": "jakarta",
  "Jawa Barat": "jabar",
  "Jawa Tengah": "jateng",
  "DI Yogyakarta": "diy",
  "Jawa Timur": "jatim",
  Bali: "bali",
  "Nusa Tenggara Barat": "ntb",
  "Nusa Tenggara Timur": "ntt",
  "Kalimantan Barat": "kalimantan",
  "Kalimantan Tengah": "kalimantan",
  "Kalimantan Selatan": "kalimantan",
  "Kalimantan Timur": "kalimantan",
  "Kalimantan Utara": "kalimantan",
  "Sulawesi Utara": "sulawesi",
  "Sulawesi Tengah": "sulawesi",
  "Sulawesi Selatan": "sulawesi",
  "Sulawesi Tenggara": "sulawesi",
  Gorontalo: "sulawesi",
  "Sulawesi Barat": "sulawesi",
  Maluku: "maluku",
  "Maluku Utara": "maluku",
  Papua: "papua",
  "Papua Barat": "papua",
  "Papua Selatan": "papua",
  "Papua Tengah": "papua",
  "Papua Pegunungan": "papua",
  "Papua Barat Daya": "papua",
};

const regionPhoto = (name: string) =>
  provinceRegion[name] ? regionPhotos[provinceRegion[name]] : undefined;

function BarsIcon({
  size = 24,
  strokeWidth = 2,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3.5" y="13" width="4" height="7.5" rx="1" />
      <rect x="10" y="8.5" width="4" height="12" rx="1" />
      <rect x="16.5" y="3.5" width="4" height="17" rx="1" />
    </svg>
  );
}

const howSteps = [
  {
    title: "Set your criteria",
    text: "Choose a province, food or beverage, your starting budget and a monthly profit target.",
    Icon: MapPin,
  },
  {
    title: "Compare ranked menus",
    text: "Menus are ranked by regional suitability, competition, trend stability and financial feasibility.",
    Icon: BarsIcon,
  },
  {
    title: "Test the numbers",
    text: "Open a menu to explore combo ideas, break-even point and a four-dimension sustainability check.",
    Icon: ClipboardCheck,
  },
];

export default function Home() {
  const [screen, setScreen] = useState<Screen>("criteria");
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<Category>("All");
  const [province, setProvince] = useState("");
  const [budget, setBudget] = useState("");
  const [profit, setProfit] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const fallbackMenu = getMenuItems("Jawa Timur", "All")[0];
  const [selectedMenu, setSelectedMenu] = useState<MenuItem>(fallbackMenu);
  const [detailTab, setDetailTab] = useState<"combo" | "sustainability">(
    "combo",
  );

  const criteria: Criteria = useMemo(
    () => ({
      province: province || "Jawa Timur",
      category,
      budget: Number(budget.replace(/\D/g, "")) || 5000000,
      profit: Number(profit.replace(/\D/g, "")) || 3000000,
    }),
    [province, category, budget, profit],
  );
  const menuSeed = useMemo(
    () => getMenuItems(criteria.province, criteria.category),
    [criteria.province, criteria.category],
  );

  const changeScreen = (
    nextScreen: Screen,
    overrides: Partial<AppHistoryState> = {},
  ) => {
    if (nextScreen === screen) return;
    const historyState: AppHistoryState = {
      ...window.history.state,
      kulineriaApp: true,
      screen: nextScreen,
      province,
      category,
      budget,
      profit,
      selectedMenu,
      detailTab,
      ...overrides,
    };
    window.history.pushState(historyState, "", window.location.href);
    setScreen(nextScreen);
  };

  useEffect(() => {
    const restoreState = (state: AppHistoryState) => {
      if (!state.screen) return;
      setScreen(state.screen);
      if (state.province !== undefined) setProvince(state.province);
      if (state.category !== undefined) setCategory(state.category);
      if (state.budget !== undefined) setBudget(state.budget);
      if (state.profit !== undefined) setProfit(state.profit);
      if (state.selectedMenu) setSelectedMenu(state.selectedMenu);
      if (state.detailTab) setDetailTab(state.detailTab);
    };

    const currentState = window.history.state as AppHistoryState | null;
    if (currentState?.kulineriaApp && currentState.screen) {
      restoreState(currentState);
    } else {
      window.history.replaceState(
        {
          ...window.history.state,
          kulineriaApp: true,
          screen: "criteria",
          province: "",
          category: "All",
          budget: "",
          profit: "",
        } satisfies AppHistoryState,
        "",
        window.location.href,
      );
    }

    const restoreScreen = (event: PopStateEvent) => {
      const state = event.state as AppHistoryState | null;
      if (!state?.kulineriaApp || !state.screen) return;
      restoreState(state);
      setLoading(false);
      setMenuOpen(false);
      window.scrollTo(0, 0);
    };

    window.addEventListener("popstate", restoreScreen);
    return () => window.removeEventListener("popstate", restoreScreen);
  }, []);

  const generate = () => {
    const nextErrors: Record<string, string> = {};
    if (!province) nextErrors.province = "Pilih provinsi";
    if (!budget || Number(budget.replace(/\D/g, "")) <= 0)
      nextErrors.budget = "Masukkan modal awal";
    if (!profit || Number(profit.replace(/\D/g, "")) <= 0)
      nextErrors.profit = "Masukkan target laba";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      changeScreen("recommendations");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 900);
  };

  const formatInput = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "";
    return new Intl.NumberFormat("id-ID").format(Number(digits));
  };

  const openMenu = (item: MenuItem) => {
    setSelectedMenu(item);
    setDetailTab("combo");
    changeScreen("detail", { selectedMenu: item, detailTab: "combo" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startAnalysis = () => {
    changeScreen("criteria");
    window.setTimeout(
      () =>
        document
          .getElementById("business-form")
          ?.scrollIntoView({ behavior: "smooth" }),
      60,
    );
  };

  const [featured, ...others] = menuSeed;
  const selectedRegion = regionPhoto(province);
  const resultRegion = regionPhoto(criteria.province);

  return (
    <main className="site-main min-h-screen text-[var(--navy)]">
      <Header
        screen={screen}
        onMenu={() => setMenuOpen(true)}
        onHome={() => changeScreen("criteria")}
        onStart={startAnalysis}
      />
      {menuOpen && (
        <MobileMenu
          onClose={() => setMenuOpen(false)}
          onHome={() => changeScreen("criteria")}
          onStart={startAnalysis}
        />
      )}

      {screen === "criteria" && (
        <>
          <section className="hero">
            <div className="shell hero-stage">
              <div className="hero-copy">
                <p className="eyebrow reveal">
                  Culinary intelligence for Indonesian UMKM
                </p>
                <h1 className="hero-title reveal" style={delay(80)}>
                  <span className="hero-line">
                    Find the{" "}
                    <span className="title-pill" aria-hidden="true">
                      <img src={heroImage} alt="" fetchPriority="high" />
                    </span>{" "}
                    culinary
                  </span>{" "}
                  <span className="hero-line">business your region</span>{" "}
                  <span className="hero-line">is hungry for.</span>
                </h1>
                <p className="hero-sub reveal" style={delay(180)}>
                  Discover culinary opportunities based on regional market
                  trends, competition, financial feasibility, and business
                  sustainability.
                </p>
                <div className="hero-actions reveal" style={delay(260)}>
                  <button
                    onClick={() =>
                      document
                        .getElementById("criteria-form")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="btn btn-primary"
                  >
                    Start business analysis <ArrowDown size={17} />
                  </button>
                  <a href="#methodology" className="btn btn-ghost">
                    How we score opportunities
                  </a>
                </div>
              </div>
            </div>

            <div className="float-layer">
              <div className="float-slot slot-a" aria-hidden="true">
                <figure
                  className="float-card polaroid"
                  style={{ "--r": "-8deg", "--dur": "7s" } as CSSProperties}
                >
                  <img src={featured.image} alt="" />
                  <figcaption>
                    {featured.name}
                    <b>{featured.score}</b>
                  </figcaption>
                </figure>
              </div>
              <div className="float-slot slot-b" aria-hidden="true">
                <figure
                  className="float-card polaroid"
                  style={{ "--r": "7deg", "--dur": "8.5s" } as CSSProperties}
                >
                  <img src={scenePhotos.coffee} alt="" />
                  <figcaption>Coffee culture</figcaption>
                </figure>
              </div>
              <div className="float-slot slot-c" aria-hidden="true">
                <figure
                  className="float-card polaroid"
                  style={{ "--r": "5deg", "--dur": "9s" } as CSSProperties}
                >
                  <img src={scenePhotos.vendor} alt="" />
                  <figcaption>Street food stalls</figcaption>
                </figure>
              </div>
              <div className="float-slot slot-d">
                <div
                  className="float-card shortlist-card"
                  role="group"
                  aria-label="Sample shortlist"
                  style={{ "--r": "-3deg", "--dur": "8s" } as CSSProperties}
                >
                  <div className="shortlist-head">
                    <p>Sample shortlist</p>
                    <span className="region-tag">
                      <MapPin size={13} /> {criteria.province}
                    </span>
                  </div>
                  <ol className="shortlist-list">
                    {menuSeed.slice(0, 3).map((item, index) => (
                      <li
                        key={item.name}
                        style={{ "--i": index } as CSSProperties}
                      >
                        <img
                          src={item.image}
                          alt=""
                          className="shortlist-thumb"
                          loading="lazy"
                        />
                        <span className="shortlist-dish">{item.name}</span>
                        <span className="shortlist-leader" aria-hidden="true" />
                        <span className="shortlist-score">{item.score}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="shortlist-foot">
                    Opportunity score, ranked from regional data
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="marquee">
            <p className="sr-only">
              Kulineria covers all {provinces.length} provinces of Indonesia.
            </p>
            <div className="marquee-track" aria-hidden="true">
              {[0, 1].map((copy) => (
                <div key={copy} className="marquee-group">
                  {provinces.map((p) => (
                    <span key={p}>{p}</span>
                  ))}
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
                  <path
                    d="M104 258C102 196 108 124 150 22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {[
                    [104, 222, -38],
                    [105, 190, -146],
                    [108, 150, -44],
                    [114, 114, -138],
                    [123, 80, -52],
                    [134, 52, -132],
                    [148, 24, -72],
                  ].map(([x, y, r]) => (
                    <path
                      key={`${x}-${y}`}
                      d="M0 0C16-15 44-17 66 0C44 15 16 15 0 0Z"
                      fill="currentColor"
                      transform={`translate(${x} ${y}) rotate(${r})`}
                    />
                  ))}
                </svg>
              </div>
              <div className="shell how-grid">
                <div className="how-intro reveal-up">
                  <p className="how-eyebrow">How it works</p>
                  <h2 className="how-title">
                    <span>Four inputs</span> <span>in, a ranked</span>{" "}
                    <span>
                      <em>shortlist</em> out.
                    </span>
                  </h2>
                  <p className="how-sub">
                    Recommendations are generated only after you complete this
                    analysis.
                  </p>
                  <figure className="how-photo" aria-hidden="true">
                    <img src={scenePhotos.market} alt="" loading="lazy" />
                    <figcaption>Fresh ingredients, local markets</figcaption>
                    <svg className="how-spark" viewBox="0 0 48 48">
                      <path
                        d="M6 30 18 6M8 38 38 24M14 44 40 44"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </figure>
                </div>
                <ol className="steps">
                  {howSteps.map(({ title, text, Icon }, index) => (
                    <li key={title} className="step reveal-up">
                      <span className="step-icon" aria-hidden="true">
                        <Icon size={34} strokeWidth={1.6} />
                      </span>
                      <div className="step-body">
                        <span className="step-num">
                          {String(index + 1).padStart(2, "0")}
                        </span>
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
                    <p>
                      Fields marked with{" "}
                      <b className="text-[var(--terracotta-ink)]">*</b> are
                      required.
                    </p>
                  </div>
                  <div className="form-fields">
                    <label className="field">
                      <span>
                        Province <b>*</b>
                      </span>
                      <div className="relative">
                        <MapPin className="field-icon" size={18} />
                        <select
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className={`${errors.province ? "input error" : "input"}${province ? "" : " is-empty"}`}
                        >
                          <option value="">Select province</option>
                          {provinces.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                        <ChevronDown className="field-chevron" size={18} />
                      </div>
                      {errors.province && (
                        <small className="visible">{errors.province}</small>
                      )}
                    </label>
                    <div className="field">
                      <span>
                        Business category <b>*</b>
                      </span>
                      <div className="relative">
                        <UtensilsCrossed className="field-icon" size={18} />
                        <select
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as Category)
                          }
                          className={`input${category === "All" ? " is-empty" : ""}`}
                        >
                          <option value="All">All categories</option>
                          <option value="Makanan Berat">Makanan Berat</option>
                          <option value="Camilan">Camilan</option>
                          <option value="Dessert & Kue">Dessert & Kue</option>
                          <option value="Minuman">Minuman</option>
                        </select>
                        <ChevronDown className="field-chevron" size={18} />
                      </div>
                    </div>
                    <label className="field">
                      <span>
                        Available budget <b>*</b>
                      </span>
                      <div
                        className={`currency-input${errors.budget ? " error" : ""}`}
                      >
                        <em>Rp</em>
                        <input
                          value={budget}
                          onChange={(e) =>
                            setBudget(formatInput(e.target.value))
                          }
                          inputMode="numeric"
                          placeholder="5.000.000"
                        />
                      </div>
                      <small className={errors.budget ? "visible" : ""}>
                        {errors.budget || "Available initial business capital"}
                      </small>
                    </label>
                    <label className="field">
                      <span>
                        Target monthly profit <b>*</b>
                      </span>
                      <div
                        className={`currency-input${errors.profit ? " error" : ""}`}
                      >
                        <em>Rp</em>
                        <input
                          value={profit}
                          onChange={(e) =>
                            setProfit(formatInput(e.target.value))
                          }
                          inputMode="numeric"
                          placeholder="3.000.000"
                        />
                      </div>
                      <small className={errors.profit ? "visible" : ""}>
                        {errors.profit ||
                          "Desired net operating profit per month"}
                      </small>
                    </label>
                  </div>
                  <div className="form-actions">
                    <button
                      onClick={generate}
                      disabled={loading}
                      className="btn btn-primary btn-lg w-full sm:w-auto"
                    >
                      {loading ? (
                        <>
                          <span className="spinner" /> Analyzing criteria...
                        </>
                      ) : (
                        <>
                          Generate my recommendations <ArrowUpRight size={18} />
                        </>
                      )}
                    </button>
                    <p className="form-note">
                      <ShieldCheck size={16} /> Results are estimates, not
                      guarantees.
                    </p>
                  </div>
                </div>

                <aside className="region-panel reveal-up">
                  <div className="region-photo">
                    {selectedRegion ? (
                      <img
                        key={selectedRegion.src}
                        src={selectedRegion.src}
                        alt={selectedRegion.place}
                        className="region-photo-img"
                      />
                    ) : (
                      <div className="region-collage" aria-hidden="true">
                        {[
                          regionPhotos.sumatra,
                          regionPhotos.bali,
                          regionPhotos.papua,
                        ].map((item, index) => (
                          <span
                            key={item.place}
                            className="polaroid"
                            style={
                              {
                                "--r": `${[-9, 2, 10][index]}deg`,
                              } as CSSProperties
                            }
                          >
                            <img src={item.src} alt="" loading="lazy" />
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="region-photo-meta">
                      <p className="panel-label">Your region</p>
                      <p
                        className={`region-name${province ? "" : " is-empty"}`}
                      >
                        {province || "Choose a province"}
                      </p>
                      <p className="region-place">
                        {selectedRegion ? (
                          <>
                            <span className="island-chip">
                              {selectedRegion.island}
                            </span>
                            {selectedRegion.place}
                          </>
                        ) : (
                          "Each province has its own market signals"
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="region-body">
                    <div className="region-map">
                      <IndonesiaMap selected={province} />
                    </div>
                    <p className="region-count">
                      {provinces.length} provinces available
                    </p>
                    <div className="region-factors">
                      <h3>How recommendations work</h3>
                      <ul className="factor-list">
                        {[
                          {
                            label: "Regional market suitability",
                            icon: <MapPin size={16} />,
                          },
                          {
                            label: "Competition and trend stability",
                            icon: <TrendingUp size={16} />,
                          },
                          {
                            label: "Budget and target profit",
                            icon: <Wallet size={16} />,
                          },
                        ].map((item) => (
                          <li key={item.label}>
                            <span className="factor-icon">{item.icon}</span>
                            {item.label}
                          </li>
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
            <button
              onClick={() => changeScreen("criteria")}
              className="back-button"
            >
              <ArrowLeft size={17} /> Edit criteria
            </button>
            <div className="results-head">
              <div>
                <div className="illustrative-badge">
                  <Info size={14} /> Illustrative preview
                </div>
                <h1 className="page-title">
                  Recommended for{" "}
                  {resultRegion && (
                    <span className="title-pill" aria-hidden="true">
                      <img src={resultRegion.src} alt="" />
                    </span>
                  )}{" "}
                  {criteria.province}
                </h1>
                <p className="page-sub">
                  Ranked using regional suitability, competition, trend
                  stability, and financial feasibility.
                </p>
              </div>
              <div className="locator">
                <div className="locator-top">
                  <p className="panel-label">Selected province</p>
                  <span>{criteria.province}</span>
                </div>
                <div className="region-map">
                  <IndonesiaMap selected={criteria.province} />
                </div>
                {resultRegion && (
                  <p className="locator-place">
                    <span className="island-chip">{resultRegion.island}</span>
                    {resultRegion.place}
                  </p>
                )}
              </div>
            </div>

            <dl className="criteria-strip">
              <SummaryChip label="Province" value={criteria.province} />
              <SummaryChip label="Category" value={criteria.category} />
              <SummaryChip label="Budget" value={rupiah(criteria.budget)} />
              <SummaryChip
                label="Target profit"
                value={rupiah(criteria.profit)}
              />
            </dl>

            <button
              onClick={() => openMenu(featured)}
              className="featured-card reveal-up"
            >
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
                  <Metric
                    label="Interest"
                    value={featured.interest}
                    tone="teal"
                  />
                  <Metric label="Competition" value={featured.competition} />
                  <Metric
                    label="Est. cost/serving"
                    value={rupiah(featured.cost)}
                  />
                  <Metric
                    label="Gross margin"
                    value={`${featured.margin}%`}
                    tone="teal"
                  />
                </div>
                <div className="featured-foot">
                  <span className="featured-foot-note">
                    Highest opportunity score
                  </span>
                  <span className="btn btn-primary featured-cta">
                    View analysis <ArrowUpRight size={17} />
                  </span>
                </div>
              </div>
            </button>

            <div className="rank-list reveal-up">
              <div className="rank-list-title">
                <h2>More opportunities</h2>
                <p>Select a menu to see its analysis</p>
              </div>
              <div className="rank-head" aria-hidden="true">
                <span>Rank</span>
                <span />
                <span>Menu</span>
                <span>Interest</span>
                <span>Competition</span>
                <span>Cost/serving</span>
                <span>Gross margin</span>
                <span>Score</span>
              </div>
              {others.map((item, index) => (
                <button
                  key={item.name}
                  onClick={() => openMenu(item)}
                  className="rank-row"
                >
                  <span className="rank-num">#{index + 2}</span>
                  <span className="rank-thumb">
                    <img src={item.image} alt={item.name} loading="lazy" />
                    <b>#{index + 2}</b>
                  </span>
                  <span className="rank-dish">
                    <span className="dish-name">{item.name}</span>
                    <span className="dish-category">{item.category}</span>
                  </span>
                  <span className="rank-metrics">
                    <RankMetric
                      label="Interest"
                      value={item.interest}
                      tone="teal"
                    />
                    <RankMetric label="Competition" value={item.competition} />
                    <RankMetric
                      label="Cost/serving"
                      value={rupiah(item.cost)}
                    />
                    <RankMetric
                      label="Gross margin"
                      value={`${item.margin}%`}
                    />
                  </span>
                  <span className="rank-score">
                    <b>{item.score}</b>
                    <span className="score-bar" aria-hidden="true">
                      <i style={{ width: `${item.score}%` }} />
                    </span>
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
          onBack={() => changeScreen("recommendations")}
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
      <path
        d="M15 17v-3M20 17v-7M25 17v-5"
        className="mark-steam"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BrandText() {
  return (
    <span>
      <span className="brand-name">Kulineria</span>
      <span className="brand-sub">UMKM Intelligence</span>
    </span>
  );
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
        setActive(
          reached("methodology")
            ? "method"
            : reached("criteria-form")
              ? "how"
              : document.querySelector(".hero")
                ? "home"
                : null,
        );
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

function Header({
  screen,
  onMenu,
  onHome,
  onStart,
}: {
  screen: Screen;
  onMenu: () => void;
  onHome: () => void;
  onStart: () => void;
}) {
  const active = useActiveSection(screen);
  const linkClass = (section: NavSection) =>
    `nav-link${active === section ? " is-active" : ""}`;
  return (
    <header className="site-header">
      <div className="shell nav-bar">
        <button onClick={onHome} className="brand">
          <BrandMark />
          <BrandText />
        </button>
        <div className="nav-right">
          <nav className="nav hidden md:flex" aria-label="Main">
            <button
              onClick={onHome}
              className={linkClass("home")}
              data-label="Home"
              aria-current={active === "home" ? "true" : undefined}
            >
              Home
            </button>
            <a
              href="#criteria-form"
              className={linkClass("how")}
              data-label="How It Works"
              aria-current={active === "how" ? "true" : undefined}
            >
              How It Works
            </a>
            <a
              href="#methodology"
              className={linkClass("method")}
              data-label="Methodology"
              aria-current={active === "method" ? "true" : undefined}
            >
              Methodology
            </a>
          </nav>
          <button onClick={onStart} className="nav-cta hidden md:inline-flex">
            Get Started <ArrowRight size={17} />
          </button>
          <button
            onClick={onMenu}
            className="icon-button md:hidden"
            aria-label="Open menu"
          >
            <Menu size={19} />
          </button>
        </div>
      </div>
    </header>
  );
}

function MobileMenu({
  onClose,
  onHome,
  onStart,
}: {
  onClose: () => void;
  onHome: () => void;
  onStart: () => void;
}) {
  return (
    <div
      className="mobile-menu on-dark"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
    >
      <div className="shell mobile-menu-top">
        <span className="brand">
          <BrandMark />
          <BrandText />
        </span>
        <button
          onClick={onClose}
          className="icon-button"
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>
      <nav className="shell mobile-nav">
        <button
          onClick={() => {
            onHome();
            onClose();
          }}
        >
          Home <ArrowUpRight size={24} />
        </button>
        <a href="#criteria-form" onClick={onClose}>
          How It Works <ArrowUpRight size={24} />
        </a>
        <a href="#methodology" onClick={onClose}>
          Methodology <ArrowUpRight size={24} />
        </a>
      </nav>
      <div className="shell mobile-menu-cta">
        <button
          onClick={() => {
            onStart();
            onClose();
          }}
          className="nav-cta"
        >
          Get Started <ArrowRight size={18} />
        </button>
      </div>
      <p className="shell mobile-menu-foot">
        Regional culinary intelligence for Indonesian UMKM
      </p>
    </div>
  );
}

function SummaryChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-chip">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "teal";
}) {
  return (
    <div className="metric">
      <p className="metric-label">{label}</p>
      <p
        className={`metric-value ${tone ? "text-[var(--teal-ink)]" : "text-[var(--navy)]"}`}
      >
        {value}
      </p>
    </div>
  );
}

function RankMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "teal";
}) {
  return (
    <span className="rank-metric">
      <span className="rank-metric-label">{label}</span>
      <span
        className={`rank-metric-value ${tone ? "text-[var(--teal-ink)]" : ""}`}
      >
        {value}
      </span>
    </span>
  );
}

function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      className="score-ring"
      style={
        { width: size, height: size, "--c": circumference } as CSSProperties
      }
      role="img"
      aria-label={`Opportunity score ${score}`}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="track"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="fill"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <div>
        <span>{score}</span>
        <small>score</small>
      </div>
    </div>
  );
}

function PanelHead({
  icon,
  dimension,
  title,
  tone,
}: {
  icon: React.ReactNode;
  dimension: string;
  title: string;
  tone: "terracotta" | "gold" | "teal";
}) {
  return (
    <div className="panel-head">
      <div className={`panel-icon tone-${tone}`}>{icon}</div>
      <div>
        <p className="panel-dimension">{dimension}</p>
        <h3 className="panel-title">{title}</h3>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="chart-tooltip-row">
          <i
            className={`line-key${entry.dataKey === "forecast" ? " is-forecast" : ""}`}
          />
          <b>{String(entry.value)}</b>
          <span>{String(entry.name)}</span>
        </div>
      ))}
    </div>
  );
}

const scenarioRamp = ["#DBA992", "#D08D70", "#BF6F4F", "#9A4F36"];

function DetailView({
  criteria,
  menu,
  tab,
  setTab,
  onBack,
}: {
  criteria: Criteria;
  menu: MenuItem;
  tab: "combo" | "sustainability";
  setTab: (tab: "combo" | "sustainability") => void;
  onBack: () => void;
}) {
  const [price, setPrice] = useState(menu.sellPrice || menu.cost * 2.1);
  const [fixedCost, setFixedCost] = useState(4200000);
  const [sales, setSales] = useState(100);
  const grossProfit = price - menu.cost;
  const margin = price ? (grossProfit / price) * 100 : 0;
  const contribution = grossProfit * sales - fixedCost;
  const bepUnits = grossProfit ? Math.ceil(fixedCost / grossProfit) : 0;
  const requiredUnits = grossProfit
    ? Math.ceil((fixedCost + criteria.profit) / grossProfit)
    : 0;
  const nearbyCompetitors = getNearestMenuCompetitors(
    criteria.province,
    menu.name,
  );

  const csvCombos = comboData[menu.name] ?? [];
  const combos = csvCombos.length
    ? csvCombos.map((combo) => {
        const items = combo.name.split(" + ");
        return {
          name: combo.name,
          items,
          normalPrice: combo.normalPrice,
          suggestedPrice: combo.suggestedPrice,
          price: combo.suggestedPrice || combo.normalPrice || price,
          reason: `${combo.basis}. ${combo.detail}`,
        };
      })
    : [
        {
          name: `${menu.name} + Rice + Salted Egg`,
          items: ["Main menu", "Rice", "Salted egg"],
          normalPrice: null,
          suggestedPrice: null,
          price,
          reason: "Moderately priced pairing with strong ingredient overlap.",
        },
        {
          name: `${menu.name} + Rice + Tempeh`,
          items: ["Main menu", "Rice", "Fried tempeh"],
          normalPrice: null,
          suggestedPrice: null,
          price,
          reason: "A cost-efficient combination with familiar local sides.",
        },
        {
          name: `${menu.name} + Rice + Iced Tea`,
          items: ["Main menu", "Rice", "Iced tea"],
          normalPrice: null,
          suggestedPrice: null,
          price,
          reason: "Adds beverage sales while keeping the main menu central.",
        },
      ];

  const forecastAliases: Record<string, string> = {
    "Mango Sticky Rice": "Ketan mangga",
    Bomboloni: "Bombolone",
    "Air soda": "Air Soda",
    "Teh susu": "Milk Tea",
    "Teh Thailand": "Thai Tea",
  };
  const forecastEntry =
    forecastData[menu.name] ?? forecastData[forecastAliases[menu.name]];
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const forecast =
    forecastEntry?.forecast.map((item) => {
      const [year, month] = item.month.slice(0, 7).split("-");
      return {
        month: `${monthNames[Number(month) - 1]} ${year}`,
        forecast: item.forecast,
      };
    }) ?? [];

  const scenarios = [0, 10, 20, 30];

  return (
    <section className="screen-enter detail">
      <div className="detail-hero">
        <div className="shell">
          <button onClick={onBack} className="back-button">
            <ArrowLeft size={17} /> Back to recommendations
          </button>
          <div className="detail-head">
            <div className="detail-photo polaroid">
              <img src={menu.image} alt={menu.name} className="detail-thumb" />
              <span className="detail-score">{menu.score}</span>
            </div>
            <div className="detail-info">
              <p className="detail-label">Selected menu</p>
              <h1 className="dish-name detail-title">{menu.name}</h1>
              <ul className="context-chips detail-chips">
                <li>
                  <MapPin size={14} />
                  {criteria.province}
                </li>
                <li>
                  {criteria.category === "Minuman" ? (
                    <CupSoda size={14} />
                  ) : (
                    <UtensilsCrossed size={14} />
                  )}
                  {criteria.category}
                </li>
                <li>
                  <Wallet size={14} />
                  Budget {rupiah(criteria.budget)}
                </li>
              </ul>
            </div>
          </div>
          <dl className="detail-stats">
            <div className="detail-stat">
              <dt>Opportunity score</dt>
              <dd>{menu.score}</dd>
            </div>
            <div className="detail-stat">
              <dt>Interest</dt>
              <dd className="text-[var(--teal-ink)]">{menu.interest}</dd>
            </div>
            <div className="detail-stat">
              <dt>Competition</dt>
              <dd>{menu.competition}</dd>
            </div>
            <div className="detail-stat">
              <dt>Est. cost/serving</dt>
              <dd>{rupiah(menu.cost)}</dd>
            </div>
          </dl>
          <div
            className="detail-tabs"
            role="tablist"
            aria-label="Menu analysis"
          >
            <button
              role="tab"
              id="tab-combo"
              aria-selected={tab === "combo"}
              aria-controls="panel-combo"
              onClick={() => setTab("combo")}
              className={`detail-tab ${tab === "combo" ? "active" : ""}`}
            >
              Combo recommendations
            </button>
            <button
              role="tab"
              id="tab-sustainability"
              aria-selected={tab === "sustainability"}
              aria-controls="panel-sustainability"
              onClick={() => setTab("sustainability")}
              className={`detail-tab ${tab === "sustainability" ? "active" : ""}`}
            >
              Sustainability analysis
            </button>
          </div>
        </div>
      </div>

      {tab === "combo" ? (
        <div
          id="panel-combo"
          role="tabpanel"
          aria-labelledby="tab-combo"
          className="shell screen-enter detail-panel"
        >
          <div className="section-head">
            <p className="eyebrow">Complementary combinations</p>
            <h2 className="section-title">Build around {menu.name}</h2>
            <p className="section-sub">
              Each combo is priced from your selling price assumption.
            </p>
          </div>
          <div className="combo-grid">
            {combos.map((combo, index) => {
              return (
                <article
                  key={combo.name}
                  className="combo-card reveal-up"
                  style={
                    { "--r": `${[-1.2, 0.8, -0.6][index]}deg` } as CSSProperties
                  }
                >
                  <div className="combo-media">
                    {[
                      menu.image,
                      "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80",
                      "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=400&q=80",
                    ].map((src, i) => (
                      <img key={i} src={src} alt="" loading="lazy" />
                    ))}
                    <span className="combo-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="combo-body">
                    <p className="combo-alt">Alternative {index + 1}</p>
                    <h3 className="dish-name combo-name">{combo.name}</h3>
                    <ul className="chip-list">
                      {combo.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <p className="combo-reason">{combo.reason}</p>
                    <div className="combo-numbers">
                      <dl className="receipt">
                        {combo.normalPrice != null && (
                          <div className="receipt-row">
                            <dt>Normal price</dt>
                            <dd>{rupiah(combo.normalPrice)}</dd>
                          </div>
                        )}
                        {combo.suggestedPrice != null && (
                          <div className="receipt-row total">
                            <dt>Suggested combo price</dt>
                            <dd className="text-[var(--teal-ink)]">
                              {rupiah(combo.suggestedPrice)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          id="panel-sustainability"
          role="tabpanel"
          aria-labelledby="tab-sustainability"
          className="shell screen-enter detail-panel"
        >
          <div className="section-head">
            <p className="eyebrow">Four-dimension assessment</p>
            <h2 className="section-title">Business sustainability</h2>
            <p className="section-sub">
              Economic, market, operational and environmental dimensions for{" "}
              {menu.name}.
            </p>
          </div>
          <div className="sust-grid">
            <article className="panel span-7 reveal-up">
              <PanelHead
                icon={<Store size={20} />}
                dimension="Economic"
                title="Financial feasibility"
                tone="terracotta"
              />
              <div className="assumptions">
                <p className="assumptions-title">
                  <PencilLine size={15} /> Adjust your assumptions
                </p>
                <div className="assumption-fields">
                  <label className="assumption-field">
                    <span>Selling price</span>
                    <div className="assumption-wrap">
                      <em>Rp</em>
                      <input
                        className="assumption-input"
                        type="number"
                        value={Math.round(price)}
                        onChange={(e) => setPrice(Number(e.target.value) || 0)}
                      />
                    </div>
                  </label>
                  <label className="assumption-field">
                    <span>Fixed costs / month</span>
                    <div className="assumption-wrap">
                      <em>Rp</em>
                      <input
                        className="assumption-input"
                        type="number"
                        value={fixedCost}
                        onChange={(e) =>
                          setFixedCost(Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </label>
                </div>
              </div>
              <div className="kpi-grid">
                <div className="kpi">
                  <p className="kpi-label">BEP (break-even point)</p>
                  <p className="kpi-value">
                    {bepUnits.toLocaleString("id-ID")} servings
                  </p>
                </div>
                <div className="kpi">
                  <p className="kpi-label">Sales needed for target profit</p>
                  <p className="kpi-value">
                    {requiredUnits.toLocaleString("id-ID")} / month
                  </p>
                </div>
                <div className="kpi">
                  <p className="kpi-label">Estimated monthly contribution</p>
                  <p
                    className={`kpi-value ${contribution < 0 ? "is-negative" : "is-positive"}`}
                  >
                    {rupiah(contribution)}
                  </p>
                  <p className="kpi-hint">
                    At {sales.toLocaleString("id-ID")} servings / month
                  </p>
                </div>
                <div className="kpi">
                  <p className="kpi-label">Gross margin</p>
                  <p className="kpi-value">{margin.toFixed(1)}%</p>
                </div>
              </div>
              <dl className="receipt">
                <div className="receipt-row">
                  <dt>Initial capital</dt>
                  <dd>{rupiah(criteria.budget)}</dd>
                </div>
                <div className="receipt-row">
                  <dt>Production cost / serving</dt>
                  <dd>{rupiah(menu.cost)}</dd>
                </div>
                <div className="receipt-row">
                  <dt>Gross profit / serving</dt>
                  <dd className="text-[var(--teal-ink)]">
                    {rupiah(grossProfit)}
                  </dd>
                </div>
              </dl>
            </article>

            <article className="panel tint-sky span-5 reveal-up">
              <PanelHead
                icon={<TrendingUp size={20} />}
                dimension="Market"
                title="Menu demand forecast"
                tone="gold"
              />
              <div className="chart-legend">
                <span>
                  <i className="line-key is-forecast" />
                  Forecast
                </span>
                {forecastEntry && <span>Model: {forecastEntry.model}</span>}
              </div>
              <div className="chart-box">
                {forecast.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={forecast}
                      margin={{ top: 10, right: 10, left: -14, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#ECE5DA" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: "#5B6676" }}
                        axisLine={{ stroke: "#D6CAB8" }}
                        tickLine={false}
                        dy={6}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 12, fill: "#5B6676" }}
                        axisLine={false}
                        tickLine={false}
                        width={44}
                      />
                      <Tooltip
                        content={ChartTooltip}
                        cursor={{ stroke: "#C9BEAD", strokeWidth: 1 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="forecast"
                        name="Forecast"
                        stroke="#C8795A"
                        strokeWidth={2}
                        dot={{
                          r: 4,
                          fill: "#C8795A",
                          stroke: "#FFFFFF",
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 5.5,
                          fill: "#C8795A",
                          stroke: "#FFFFFF",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="chart-note">
                    Forecast belum tersedia untuk menu ini.
                  </p>
                )}
              </div>
              <p className="chart-note">
                Forecast berasal dari file model terbaik. Nilainya berupa indeks
                prediksi, bukan jumlah pelanggan atau jaminan permintaan.
              </p>
            </article>

            <article className="panel tint-blush span-6 reveal-up">
              <PanelHead
                icon={<ShieldCheck size={20} />}
                dimension="Operational"
                title="Cost resilience"
                tone="teal"
              />
              <p className="panel-sub">
                HPP per serving if ingredient prices rise
              </p>
              <div className="res-chart">
                {scenarios.map((pct, i) => {
                  const newCost = menu.cost * (1 + pct / 100);
                  const ratio = newCost / (menu.cost * 1.3);
                  return (
                    <div key={pct} className="res-col">
                      <span className="res-value">{rupiah(newCost)}</span>
                      <span
                        className="res-bar"
                        style={{
                          height: `calc((100% - 30px) * ${ratio.toFixed(4)})`,
                          background: scenarioRamp[i],
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="res-labels">
                {scenarios.map((pct) => (
                  <span key={pct}>{pct === 0 ? "Baseline" : `+${pct}%`}</span>
                ))}
              </div>
              <div className="callout">
                <p className="callout-title">Key ingredient sensitivity</p>
                <p>
                  Illustrative scenario analysis: 10–30% ingredient increases
                  should be recalculated from historical ingredient-price
                  datasets.
                </p>
              </div>
            </article>

            <article className="panel tint-teal span-6 reveal-up">
              <PanelHead
                icon={<Store size={20} />}
                dimension="Market competition"
                title="Number of Competitors"
                tone="teal"
              />
              <p className="panel-sub">
                UMKM mapped to {menu.name} in the three nearest provinces with
                data
              </p>
              {nearbyCompetitors.length ? (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={nearbyCompetitors}
                      layout="vertical"
                      margin={{ top: 8, right: 36, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#ECE5DA" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "#5B6676" }}
                        axisLine={{ stroke: "#D6CAB8" }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="province"
                        width={112}
                        tick={{ fontSize: 11, fill: "#5B6676" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={ChartTooltip}
                        cursor={{ fill: "rgba(36, 50, 71, 0.05)" }}
                      />
                      <Bar
                        dataKey="count"
                        name="UMKM"
                        fill="#6F9690"
                        radius={[0, 6, 6, 0]}
                      >
                        <LabelList
                          dataKey="count"
                          position="right"
                          fill="#243247"
                          fontSize={12}
                          fontWeight={700}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="chart-note">
                  Belum ada data pemetaan menu ini di provinsi lain.
                </p>
              )}
              <p className="panel-note">
                Jarak dihitung antar ibu kota provinsi. Perbandingan memakai
                jumlah UMKM_ID unik dari edge_umkm_menu_detail_final.csv;
                provinsi yang dipilih tidak ditampilkan sebagai pembanding.
              </p>
            </article>
          </div>

          <aside className="assessment reveal-up">
            <div>
              <p className="assessment-label">Overall assessment</p>
              <h3>
                Strong market positioning with financial discipline required
              </h3>
              <dl className="assessment-points">
                <div>
                  <dt>Strength</dt>
                  <dd>Regional identity and recognizable demand.</dd>
                </div>
                <div>
                  <dt>Main risks</dt>
                  <dd>
                    Fixed-cost burden, ingredient volatility, and uncertain
                    regional competition.
                  </dd>
                </div>
              </dl>
              <p className="assessment-note">
                These estimates require actual Colab datasets and user
                assumptions.
              </p>
            </div>
            <div className="coverage">
              <p>Monthly fixed-cost coverage</p>
              <p className="coverage-value">{rupiah(fixedCost)}</p>
              <div className="meter">
                <div className="meter-fill w-[68%]" />
              </div>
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
            <h2 className="section-title">
              How Kulineria scores an opportunity
            </h2>
          </div>
          <p>
            Four lenses turn regional data into a ranked shortlist. Every figure
            is an estimate built from available datasets and your own
            assumptions.
          </p>
        </div>
        <div className="method-grid">
          <div className="method-item">
            <MapPin size={22} />
            <h3>Regional market trends</h3>
            <p>
              Menus are matched to your province by regional suitability and
              relative search interest from Google Trends.
            </p>
          </div>
          <div className="method-item">
            <TrendingUp size={22} />
            <h3>Competition analysis</h3>
            <p>
              Competition level and trend stability show how crowded a menu is
              and how steady its demand looks.
            </p>
          </div>
          <div className="method-item">
            <Scale size={22} />
            <h3>Financial feasibility</h3>
            <p>
              Cost per serving, gross margin and break-even point are tested
              against your budget and monthly profit target.
            </p>
          </div>
          <div className="method-item">
            <Leaf size={22} />
            <h3>Business sustainability</h3>
            <p>
              Economic, market, operational and environmental dimensions,
              including ingredient-cost scenarios of +10% to +30%.
            </p>
          </div>
        </div>
        <div className="formula">
          <div>
            <h3>The formulas behind the numbers</h3>
            <p>Used in the financial feasibility view of every menu.</p>
          </div>
          <dl>
            <div>
              <dt>Gross profit / serving</dt>
              <dd>Selling price − production cost (HPP)</dd>
            </div>
            <div>
              <dt>Gross margin</dt>
              <dd>Gross profit ÷ selling price</dd>
            </div>
            <div>
              <dt>BEP (servings)</dt>
              <dd>Fixed costs ÷ gross profit per serving, rounded up</dd>
            </div>
            <div>
              <dt>Sales for target profit</dt>
              <dd>(Fixed costs + target profit) ÷ gross profit per serving</dd>
            </div>
            <div>
              <dt>Monthly contribution</dt>
              <dd>Gross profit × servings sold − fixed costs</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="shell">
        <div className="footer-bar">
          <span className="brand">
            <BrandMark />
            <BrandText />
          </span>
          <p className="footer-note">
            <BadgeCheck size={16} />
            Results are estimates based on available datasets and assumptions.
          </p>
          <p>© 2026 Kulineria UMKM Intelligence</p>
        </div>
      </div>
      <p className="footer-wordmark" aria-hidden="true">
        Kulineria
      </p>
    </footer>
  );
}
