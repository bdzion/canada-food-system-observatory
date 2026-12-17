/* Plain-language text and the links between the four steps of the site.
 * Model equations and the original register live, unchanged, in src/legacy. */

export const STEPS = [
  { n: 1, path: "/system", title: "The system", q: "How does food move through Canada, and where can it get stuck?",
    blurb: "A map of the chain from farm supplies to grocery stores, with the weak points marked." },
  { n: 2, path: "/indicators", title: "The indicators", q: "How exposed is each link, and what do the latest figures show?",
    blurb: "Published facts on where Canada has little backup, and official figures updated automatically." },
  { n: 3, path: "/threats", title: "The threats", q: "What could go wrong, and is anything happening now?",
    blurb: "What is happening now, how a shock spreads, what acting early could save, and every threat we track." },
  { n: 4, path: "/timelines", title: "Possible timelines", q: "How could a bad year unfold, and when is there still time to act?",
    blurb: "Choose a scenario, decide when to act and check the evidence behind the warnings." },
];

/* The reading order of the whole site: twelve short pages, numbered by step.
 * Every step page shows where it sits in this list, and leads to the next one. */
export type TourPage = { id: string; step: number; path: string; title: string; q: string };
export const TOUR: TourPage[] = [
  { id: "1", step: 1, path: "/system", title: "The food chain", q: "How does food move through Canada, and where can it get stuck?" },
  { id: "2.1", step: 2, path: "/indicators", title: "Where Canada is exposed", q: "Which links in the chain have little backup?" },
  { id: "2.2", step: 2, path: "/indicators/latest", title: "The latest figures", q: "What do the latest official figures show, compared with past years?" },
  { id: "3.1", step: 3, path: "/threats", title: "What is happening now", q: "Is anything disrupting the food system now, at home or abroad?" },
  { id: "3.2", step: 3, path: "/threats/chains", title: "How a shock spreads", q: "Has any shock started moving along the food chain?" },
  { id: "3.3", step: 3, path: "/threats/tests", title: "What if?", q: "How much could acting early save, compared with waiting?" },
  { id: "3.4", step: 3, path: "/threats/all", title: "All the threats we track", q: "What else could go wrong, and how worried should we be?" },
  { id: "4.1", step: 4, path: "/timelines", title: "Four possible timelines", q: "How could several threats arrive in the same year?" },
  { id: "4.2", step: 4, path: "/timelines/bad-year", title: "What a bad year could cost", q: "What does it cost to act early, late, or not at all?" },
  { id: "4.3", step: 4, path: "/timelines/game", title: "Make the call", q: "What would you commit, and when?" },
  { id: "4.4", step: 4, path: "/timelines/validation", title: "Testing past warnings", q: "Would our warning rules have flagged past rises in Canadian food and fertilizer prices, and past falls in grain exports?" },
  { id: "4.5", step: 4, path: "/timelines/evidence", title: "Benefits of early action", q: "What changed when households and producers received help earlier?" },
];
export const tourPage = (id: string) => TOUR.find((t) => t.id === id)!;

/* The three warning stages used on every step 4 page. "Waiting" always means
   acting only at the last stage, so the comparison reads the same everywhere. */
export const STAGES: [string, string][] = [
  ["Watch", "early signs appear; nothing is certain yet."],
  ["Get ready", "the threat looks likely and there is still time to prepare."],
  ["Act now", "damage is already visible. On these pages, “waiting” means acting only at this stage."],
];

/* Where each live data series sits in the system map. */
export const LIVE_NODE: Record<string, string> = {
  world_fertilizer: "inputs", farm_inputs: "inputs", diesel: "inputs", sea_lanes: "inputs",
  weather_alerts: "farms", prairie_drought: "farms",
  grain_stocks: "transport", rail_freight: "transport", work_stoppages: "transport",
  food_recalls: "processing",
  food_affordability: "stores", store_prices: "stores", provincial_prices: "stores", food_insecurity: "stores",
  grain_exports: "exports", ports: "exports",
  produce_prices: "imports", us_drought: "imports", exchange_rate: "imports", world_prices: "imports",
};
/* Order of the links in the food chain, for the "at a glance" strip. */
export const NODE_ORDER = ["inputs", "farms", "transport", "processing", "stores", "exports", "imports"];
/* Register paths (from the original stress-test site) mapped to system-map nodes. */
export const PATH_TO_NODE: Record<string, string> = {
  inputs: "inputs", prod: "farms", logistics: "transport", labour: "processing",
  exports: "exports", imports: "imports", digital: "stores",
};

/* Short titles for the seven tests, written as the question a reader would ask. */
export const TEST_TITLE: Record<string, string> = {
  rail: "The main rail line to Vancouver closes",
  phosphate: "Fertilizer imports are cut before seeding",
  drought: "A severe drought hits the Prairies",
  "avian-flu": "Bird flu reaches a major poultry region",
  export: "A major buyer closes its market",
  cyber: "A cyberattack takes a grocery distributor offline",
  workforce: "Illness spreads through meat-plant workers",
};

/* Live indicators that bear on each test, shown beside it. */
export const TEST_LIVE: Record<string, { ind?: string[]; text: string; link?: string; label?: string }> = {
  rail: { ind: ["grain_exports", "grain_stocks", "rail_freight", "ports", "work_stoppages"], text: "How much grain is moving by rail and through the ports, how much is in storage, and whether strikes are under way." },
  drought: { ind: ["prairie_drought", "weather_alerts", "us_drought"], text: "How much Prairie farmland is in drought (Agriculture and Agri-Food Canada's Canadian Drought Monitor), weather warnings in effect now, and drought where imported produce grows." },
  phosphate: { ind: ["world_fertilizer", "farm_inputs", "sea_lanes"], text: "World fertilizer prices, what Canadian farmers pay, and shipping through the Strait of Hormuz, which has been largely closed since 28 February 2026.", link: "/threats/ongoing", label: "See the ongoing Hormuz disruption" },
  "avian-flu": { text: "Announcements from the Canadian Food Inspection Agency appear with the current warnings. Its outbreak counts are not yet connected.", link: "/threats/warnings", label: "See current warnings" },
  export: { ind: ["grain_exports", "ports", "exchange_rate"], text: "Grain and cargo leaving Canada's ports, and the exchange rate. Government trade announcements appear with the current warnings.", link: "/threats/warnings", label: "See current warnings" },
  cyber: { text: "We do not yet have a live data source for this threat. Public cyber advisories rarely confirm an outage at a food business." },
  workforce: { text: "We do not yet have a live data source for this threat." },
};

/* Plain names for the six threat groups in the register. */
export const GROUP_PLAIN: Record<string, string> = {
  climate: "Weather and climate", health: "Plant and animal disease", trade: "Trade and conflict",
  inputs: "Fertilizer, fuel and other farm supplies", logistics: "Transport and computer systems", people: "Workers and public health",
};
export const ORIGIN_PLAIN: Record<string, string> = { inside: "Starts in Canada", outside: "Starts abroad", both: "Can start in Canada or abroad" };
