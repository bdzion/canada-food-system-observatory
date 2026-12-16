import { useData } from "../lib/data";
import type { Source } from "../lib/types";
import { monthYear, dateTime } from "../lib/format";
import HistoryPlot, { amount } from "../components/HistoryPlot";

type Cell = [number, string?, string?];
type Group = {label: string; unit: string; periods: Record<string,Record<string,Cell>>};
type Data = {release_id: string; retrieved_at: string; source_id: string; groups: Group[]};
/* In food-chain order, as on the overview: farms, farm prices, exports, then the shop shelf. */
const views = [
  ["crops","CA-14","Field crops","Where are Canadian crops grown?","Production is the harvested quantity. Yield measures output per harvested hectare. Statistics Canada can revise crop estimates as survey results arrive. Blank observations are excluded.","prairie_drought","Drought on the Prairies"],
  ["farm","CA-13","Farm prices","How have farm prices changed since 2007?","The index tracks what farmers receive for their products. Each region’s 2007 average equals 100. A higher index means greater change since then. It does not establish which farmers receive more dollars or earn more profit.","farm_inputs","Costs faced by farmers"],
  ["trade","CA-16","Grain exports","Where does Canadian grain go?","Monthly shipments reported by the Canadian Grain Commission, summed across reporting facilities and grades. Wheat and amber durum are separate. Corrections can be negative. These figures cover the Commission’s reporting system only.","grain_exports","Weekly terminal exports"],
  ["retail","CA-15","Retail prices","What does the same item cost?","These are average prices in Canadian dollars. Stores, varieties and brands differ. Use the grocery CPI for inflation. Whitehorse and Yellowknife represent cities only.","provincial_prices","Grocery inflation by province"],
];
const period = (t: string) => t.length === 4 ? t : monthYear(t + "-01");
const link = (view: string, item?: string, date?: string, place?: string) => {
  const q = new URLSearchParams({view});
  if (item) q.set("item", item);
  if (date) q.set("date", date);
  if (place) q.set("place", place);
  return "#/compare?" + q.toString();
};

function csv(data: Data, g: Group, t: string, source: Source) {
  const lines = [["Period","Place","Measure","Value","Unit","Vector","Status","Provider","URL","Collected UTC","Release"],
    ...Object.entries(g.periods[t]).map(([place,[n,v,s]]) =>
      [t, place,g.label,n,g.unit,v || "",s || "",source.provider,source.documentation_url,data.retrieved_at,data.release_id])];
  const content = lines.map(r => r.map(cell => {
    const x = typeof cell === "string" && /^[=+@\-\t\r]/.test(cell) ? "'" + cell : String(cell);
    return '"' + x.replace(/"/g,'""') + '"';
  }).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + content], {type:"text/csv;charset=utf-8"}));
  a.download = source.id + "-" + g.label.replace(/[^A-Za-z0-9]+/g,"-") + "-" + t + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function Comparisons({spec, data, source, query}: {spec: string[]; data: Data; source: Source; query: URLSearchParams}) {
  const [view,,,,note,related,relatedLabel] = spec;
  const trade = view === "trade", retail = view === "retail";
  const g = data.groups.find(x => x.label === query.get("item")) || data.groups[0];
  const times = Object.keys(g.periods).sort().reverse();
  const t = times.find(k => k === query.get("date")) || times[0];
  const places = g.periods[t], national = places.Canada?.[0];
  const rows = Object.entries(places).filter(([p]) => trade || p !== "Canada")
    .sort(([a,[n]],[b,[m]]) => m-n || a.localeCompare(b));
  const total = trade ? rows.reduce((s,[,[n]]) => s+n,0) : national;
  const requested = query.get("place");
  const place = rows.find(([p]) => p === requested)?.[0] || (!trade && places.Ontario ? "Ontario" : rows[0]?.[0]);
  const selected = places[place]?.[0];
  const maximum = Math.max(...rows.map(([, [v]]) => Math.abs(v)), 1);
  const precision = retail ? 2 : view === "farm" ? 1 : trade ? 2 : 0;
  const format = (n?:number) => n == null ? "Unavailable" : (retail ? "$" : "") + amount(n,precision);
  const years = times.filter(d => d.slice(4) === t.slice(4) && d <= t).sort();
  const unit = g.unit, allLabel = trade ? "All destinations" : "Canada";
  const route = (s: string) => { location.hash = s; };
  const history = years.map(y => ({date: period(y), values: [g.periods[y][place]?.[0] ?? null]}));
  const reset = (query.has("date") && query.get("date") !== t) || (query.has("item") && query.get("item") !== g.label);
  return <>
    <div className="fields">
      <label>{trade ? "Grain" : retail ? "Product and quantity" : view === "farm" ? "Commodity group" : "Crop and measure"}
        <select value={g.label} onChange={e => route(link(view,e.target.value,undefined,trade ? undefined : place))}>
          {data.groups.map(x => <option key={x.label}>{x.label}</option>)}
        </select>
      </label>
      <label>Reporting period<select value={t} onChange={e => route(link(view,g.label,e.target.value,place))}>
        {times.map(d => <option key={d} value={d}>{period(d)}</option>)}
      </select></label>
      <label>{trade ? "Destination" : "Province or city"}<select value={place || ""} disabled={!rows.length} onChange={e => route(link(view,g.label,t,e.target.value))}>
        {rows.map(([p]) => <option key={p}>{p}</option>)}
      </select></label>
    </div>
    {(reset || (requested && requested !== place)) && <p className="flag">That selection is missing for this release. The controls show the available comparison instead.</p>}
    {source.health !== "ok" && <p className="flag">This source needs review. The last usable file was collected {dateTime(data.retrieved_at)}.</p>}
    <div className="comparison">
      <section className="compare-reading" aria-live="polite">
        <div className="kicker">{period(t)} · {unit}</div>
        <h2>{g.label}</h2>
        <div className="numbers">
          {place && <div><span>{place}</span><strong>{format(selected)}</strong></div>}
          <div><span>{allLabel}</span><strong>{format(total)}</strong></div>
        </div>
        {trade && total != null && total > 0 && selected > 0 && selected <= total &&
          <p>{place} accounted for <b>{amount(100*selected/total)}%</b> of reported net shipments of this grain in {period(t)}.</p>}
        <p className="context">{note}</p>
        <a href={"#/indicators/" + related}>{relatedLabel} →</a>
        {!retail && place && years.length > 1 && <details key={view + g.label + t + place} className="prior">
          <summary>Compare {view === "crops" ? "earlier harvests" : "the same month in past years"}</summary>
          <HistoryPlot plot={{rows:history,labels:[place],title:g.label,unit,digits:precision}}/>
          <p className="small">Only periods with published records for this series appear. A dash means no value was reported for this place.</p>
        </details>}
      </section>
      <section className="places">
        <div className="figure-title"><b>{trade ? "Destinations" : "Reporting locations"} · {rows.length}</b><span>{unit}</span></div>
        <p className="small muted">Select a row to see its value alongside {trade ? "the monthly total" : "the national figure"}.</p>
        {!rows.length && <p>No local observations are published for this period.</p>}
        <div className="ranked" aria-label="Values by location" role="group">
          {rows.map(([p,[v]]) => <button type="button" key={p} aria-pressed={place === p}
            onClick={() => route(link(view,g.label,t,p))}>
            <span>{p}</span>
            <i aria-hidden="true"><span style={{width: Math.abs(v) / maximum * 100 + "%", backgroundColor: v < 0 ? "var(--rust)" : undefined}} /></i>
            <b>{format(v)}</b>
          </button>)}
        </div>
        <p className="credit">{trade ? "Bar length shows magnitude. Signed values include corrections." : "Only places with published values appear. Missing values are never counted as zero."}</p>
      </section>
    </div>
    <div className="provenance"><div>
      <a href={source.documentation_url}>{source.provider} · {source.dataset} ↗</a>
      <p>Collected {dateTime(data.retrieved_at)} · {source.expected_frequency} · {data.release_id}</p>
    </div><button className="primary" onClick={() => csv(data,g,t,source)}>Download this table ↓</button></div>
  </>;
}

export default function Compare({query}:{query: URLSearchParams}) {
  const spec = views.find(v => v[0] === query.get("view")) || views[0];
  const [view,id,,question] = spec;
  const {data: sources,error: issue} = useData<Source[]>("sources.json");
  const source = sources?.find(s => s.id === id);
  const {data,error} = useData<Data>("comparisons/" + id + ".json");
  return <div className="compare">
    <div className="kicker">Compare places</div>
    <h1>{question}</h1>
    <nav className="switch" aria-label="Choose a dataset">{views.map(([key,,label]) =>
      <a key={key} aria-current={view === key ? "true" : undefined} href={link(key)}>{label}</a>)}</nav>
    {issue || error || source?.health === "unavailable" || (data && data.source_id !== id) ?
      <p className="flag" role="alert">This table is unavailable. <a href="#/about">Check sources</a> or <button onClick={() => location.reload()}>reload the release</button>.</p> :
      data && source ? <Comparisons key={id} spec={spec} data={data} source={source} query={query}/> : <p role="status">Loading the published table…</p>}
  </div>;
}
