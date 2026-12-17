import HistoryPlot, { amount, type Plot } from "../components/HistoryPlot";
import { useData } from "../lib/data";
import { longDate, monthYear } from "../lib/format";
import type { Indicator, Situation } from "../lib/types";

/* Chips run along the food chain (inputs, farms, storage, transport, households).
   The wages-and-groceries question stays the default view. */
const topics = [
  ["diesel", "Fuel costs", "How much does diesel cost?", "The average covers five cities. It gives a sense of pressure on transport costs. Farm contracts can differ.", "See prices farmers receive", "farm"],
  ["prairie_drought", "Drought", "How much of the Prairies is in drought?", "The figures cover land south of 54°N. Crop losses depend on the timing of dry weather and the crops in the ground.", "Compare field crops", "crops"],
  ["grain_stocks", "Grain stocks", "How much grain is in storage?", "The weekly count covers licensed facilities. Farmers also hold grain on their farms.", "Explore field crops", "crops"],
  ["rail_freight", "Rail freight", "How much grain moves by rail?", "Rail volumes reflect demand as well as capacity. A drop alone cannot tell us whether a route is blocked.", "Explore grain destinations", "trade"],
  ["food_affordability", "Grocery prices", "Are wages keeping up with grocery prices?", "National averages can hide the pressure on households with low or fixed incomes.", "Compare retail prices", "retail"],
  ["food_insecurity", "Food insecurity", "Who struggles to afford food?", "The survey covers the ten provinces. It measures household experience over the previous year and takes time to publish.", "Explore retail prices", "retail"],
];
type Series = {
  rows: { t: string; food: number; wage: number }[];
  series: {rows: {t: string | null; v: number | null; med: number | null}[]}[];
  lines: {id: string; points: {t: string; v: number | null}[]}[];
};

function plotFor(id: string, d: Series): Plot {
  if (id === "food_affordability") return {
    labels: ["Groceries", "Hourly wages"], title: "Change from a year earlier", unit: "Percent", digits: 1,
    rows: d.rows.slice(-36).map(r => ({ date: monthYear(r.t), values: [r.food, r.wage] })),
  };
  if (id === "grain_stocks") return {
    labels: ["This crop year", "Prior median"], title: "Stocks by crop week", unit: "Million tonnes", digits: 2,
    rows: d.series[0].rows.filter(r => r.t).map(r => ({
      date: longDate(r.t).replace(/([A-Za-z]{3})[a-z]+/, "$1"),
      values: [r.v,r.med].map(v => v == null ? null : v / 1000)
    })),
  };
  const spec: Record<string,[string[],string[],string,string,number,number]> = {
    diesel: [["avg"],["Five cities"],"Self-serve diesel","Cents per litre",1,1],
    rail_freight: [["grain","potash"],["Grain and canola","Potash"],"Rail shipments","Million tonnes",2,1e6],
    prairie_drought: [["AB","SK","MB"],["Alberta","Saskatchewan","Manitoba"],"Moderate drought or worse","% of southern area",1,1],
    food_insecurity: [["any","children"],["All ages","Under 18"],"People in food-insecure households","Percent",1,1],
  };
  const [keys,labels,title,unit,digits,scale] = spec[id];
  const lines = keys.map(k => new Map(d.lines.find(l => l.id === k)?.points.map(p => [p.t,p.v])));
  const dates = [...new Set(lines.flatMap(l => [...l.keys()]))].sort().slice(-36);
  return { labels, title, unit, digits, rows: dates.map(t => ({
    date: id === "food_insecurity" ? t.slice(0,4) : monthYear(t),
    values: lines.map(l => l.get(t) == null ? null : l.get(t)! / scale)
  })) };
}

function Finding({ topic, indicator }: {topic: string[]; indicator: Indicator}) {
  const [id,,question,note,more,view] = topic;
  const {data, error} = useData<Series>("series/" + id + ".json");
  const h = indicator.headline;
  const plot = data && plotFor(id, data);
  const latest = plot?.rows[plot.rows.length - 1]?.values;
  const first = latest?.[0], second = latest?.[1];
  const duo = id === "food_affordability";
  return <section className="finding" aria-labelledby="question">
    <div className="finding-text" aria-live="polite">
      <div className="kicker">{h.period_label || "Latest available period"}</div>
      <h1 id="question">{question}</h1>
      {h.late && <p className="flag">{h.late_note || "The source needs review. This is the last available observation."}</p>}
      {duo && first != null && second != null ? <>
        <div className="pair"><div><b>{amount(first)}%</b>Grocery prices</div><div><b>{amount(second)}%</b>Hourly wages</div></div>
        <p>{first === second ? "Prices and wages changed at the same rate over the past year." :
          (second > first ? "Wage growth exceeded grocery inflation by " : "Grocery inflation exceeded wage growth by ") + amount(Math.abs(first-second)) + " percentage " + (Math.abs(first-second).toFixed(1) === "1.0" ? "point" : "points") + " over the past year."}</p>
      </> : <p className="answer">{h.text.split(/(?<=\.)\s/)[0]}</p>}
      <p className="context">{note}</p>
      <div className="actions">
        <a className="primary" href={"#/indicators/" + id}>See the evidence <span aria-hidden="true">→</span></a>
        <a href={"#/compare?view=" + view}>{more} →</a>
      </div>
    </div>
    <div className="figure">
      {error ? <p role="alert">The chart could not be verified. <button onClick={() => location.reload()}>Reload data</button></p> :
        plot ? <HistoryPlot plot={plot} /> : <p role="status">Loading observations…</p>}
      <div className="credit">Source · <a href={"#/indicators/" + id}>{id === "grain_stocks" ? "Canadian Grain Commission" : id === "prairie_drought" ? "Agriculture and Agri-Food Canada" : "Statistics Canada"}</a>
        {id === "grain_stocks" && " · Median for the same week in the preceding five crop years"}</div>
    </div>
  </section>;
}

const tracks = [
  ["Production", "What did farms produce?", "Compare harvests, yields and land area across ten crops.", "/compare?view=crops"],
  ["Markets", "What prices do farmers receive?", "Follow prices received for crops, milk, meat and eggs.", "/compare?view=farm"],
  ["Trade", "Where does Canadian grain go?", "Explore monthly shipments by grain and destination.", "/compare?view=trade"],
  ["Households", "What do groceries cost locally?", "Check the price of a specific item and package size.", "/compare?view=retail"],
];

export default function Overview({topic}: {topic: string | null}) {
  const current = topics.find(t => t[0] === topic) || topics.find(t => t[0] === "food_affordability")!;
  const {data, error} = useData<{indicators: Indicator[]}>("indicators.json");
  const {data: sit} = useData<Situation>("situation.json");
  const indicator = data?.indicators.find(i => i.id === current[0]);
  const n = data?.indicators.filter(i => i.headline.screen?.worth_a_look && !i.headline.late).length;
  return <div className="overview">
    <div className="choose">
      <span className="kicker">In focus</span>
      <nav className="switch" aria-label="Choose a question">{topics.map(([id,label]) =>
        <a key={id} href={"#/?topic=" + id} aria-current={id === current[0] ? "true" : undefined}>{label}</a>)}</nav>
    </div>
    {indicator ? <Finding key={current[0]} indicator={indicator} topic={current} /> :
      error || data ? <p role="alert">This reading is unavailable. <a href="#/about">Review data coverage</a></p> : <p role="status">Loading Canadian observations…</p>}
    <section className="explore">
      <div className="linehead"><h2>From Canadian farms to the table</h2><a href="#/system">How the system works →</a></div>
      <div className="tracks">
        {tracks.map(([stage,title,desc,path],i) => <a href={"#"+path} key={stage}>
          <span className="kicker">0{i+1} &nbsp; {stage}</span><h3>{title}</h3><p>{desc}</p><b aria-hidden="true">↗</b></a>)}
      </div>
    </section>
    <section className="follow">
      <div><div className="kicker">In this release {sit && " · " + longDate(sit.generated_at)}</div><h2>What warrants a closer look?</h2>
        {data && <p><b>{n} of {data.indicators.length} indicator groups</b> have a recent reading that stands out under the screening rules. An unusual reading can have several explanations.</p>}
        <a href="#/indicators/latest?check=review">Review the figures →</a></div>
      <div className="follow-list">
        <a href="#/briefs">Read the weekly brief <span>Archive →</span></a>
        <a href="#/threats/warnings">Check official notices <span>Warnings →</span></a>
        <a href="#/threats/chains">Trace possible knock-on effects <span>Evidence →</span></a>
        <a href="#/threats/tests">Try a what-if test <span>Scenarios →</span></a>
        <a href="#/timelines/game">Make the call <span>Decisions →</span></a>
        <a href="#/timelines/validation">Test past warnings <span>Historical data →</span></a>
        <a href="#/timelines/evidence">Did early action help? <span>Studies →</span></a>
      </div>
    </section>
  </div>;
}
