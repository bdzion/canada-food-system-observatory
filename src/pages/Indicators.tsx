// Step 2: the indicators. Page 2.1: twelve published facts on where Canada is exposed.
// Page 2.2: official figures, refreshed automatically, compared with past years.
import { useState } from "react";
import { Evidence, StateChip } from "../components/Badges";
import DroughtMap from "../components/DroughtMap";
import IndicatorCard, { evClass, ROLE } from "../components/IndicatorCard";
import IndicatorChart, { toCSV } from "../components/IndicatorChart";
import { Age, Spark, Trend } from "../components/Spark";
import { Crumb, StepFoot, StepHead } from "../components/Steps";
import { INDIC, NODES, CHECKED } from "../legacy/core.js";
import { NODE_ORDER } from "../content/plain";

/* Weak points listed along the food chain: farm inputs first, then farms, transport,
   processing, stores, and the two links abroad. */
const byChain = (rows: any[]) => [...rows].sort((a, b) => NODE_ORDER.indexOf(a.node) - NODE_ORDER.indexOf(b.node));
import { load, useData } from "../lib/data";
import { dateTime, longDate } from "../lib/format";
import { href } from "../lib/router";
import type { Indicator, Source } from "../lib/types";

const ORDER = ["buffer", "flow", "market", "access", "signal"];
const ROLE_Q: Record<string, string> = {
  buffer: "How much backup is there: stored grain, affordable farm inputs, soil moisture?",
  flow: "Are goods moving: by rail, through ports and through the sea lanes that carry fuel and fertilizer?",
  market: "What are prices doing, at home and on world markets?",
  access: "Can households afford food?",
  signal: "Are there warnings, recalls or disputes that could break a link?",
};
const TEST_NAME: Record<string, string> = {
  rail: "the main rail line to Vancouver closes", drought: "a severe drought hits the Prairies", phosphate: "fertilizer imports are cut before seeding",
};
const fmtV = (v: number | null | undefined, unit?: string) => {
  if (v == null) return "—";
  if (unit === "dollars") return "$" + v.toFixed(2);
  if (unit === "CAD") return "$" + v.toFixed(v < 0.2 ? 4 : 3);
  if (unit === "percent") return v.toFixed(1) + "%";
  if (unit === "cents per litre") return v.toFixed(1) + "¢";
  if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + " million";
  if (Math.abs(v) >= 1e4) return Math.round(v / 1e3).toLocaleString("en-CA") + " thousand";
  return v.toLocaleString("en-CA", { maximumFractionDigits: v < 10 ? 2 : 0 });
};
export function ExposurePage() {
  const [asTable, setAsTable] = useState(false);
  return (
    <>
      <StepHead id="2.1" />
      <div className="actions" style={{marginBlock:"0 18px"}}><a className="primary" href="#/indicators/latest">See the latest figures →</a><a href="#/compare">Compare places →</a></div>
      <KindsFigure at="exposure" />
      <section aria-labelledby="h-weak">
        <h2 id="h-weak" className="sr-only">{(INDIC as any[]).length} weak points</h2>
        <p className="small muted">Each figure comes from the published source named on the card, checked {CHECKED}. The rating (high, raised) and how fixable each weak point is are the research team's judgement.</p>
        <p className="noprint"><button className="btn ghost small" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? "Show as cards" : "Show as one table"}</button></p>
        {asTable ? (
          <div className="tablewrap"><table className="data wtable">
            <thead><tr><th>Link in the chain</th><th>Fact</th><th>Our rating</th><th>How fixable</th><th>Source</th></tr></thead>
            <tbody>{byChain(INDIC as any[]).map((i) => (
              <tr key={i.id}><td>{(NODES as any[]).find((n) => n.id === i.node)?.name}</td>
                <td><b>{i.num}</b> {i.title}<div className="small muted">{i.text}</div></td>
                <td>{i.level === "High" ? "High exposure" : "Raised exposure"}</td><td>{i.fix}</td><td><a href={i.url}>{i.src}</a></td></tr>))}</tbody>
          </table></div>
        ) : NODE_ORDER.map((id) => (NODES as any[]).find((n) => n.id === id)).filter(Boolean).map((n) => {
          const items = (INDIC as any[]).filter((i) => i.node === n.id);
          if (!items.length) return null;
          return (
            <div key={n.id} style={{ marginBottom: 10 }}>
              <h3 style={{ margin: "14px 0 6px" }}>{n.name}</h3>
              <div className="grid3">
                {items.map((i: any) => (
                  <div key={i.id} className="card">
                    <div className="meta"><Evidence cls="source_fact" /><span className={`lvl ${i.level}`} style={{ color: "var(--on-fill)", borderRadius: 4, padding: "0 6px", fontWeight: 700 }}>{i.level === "High" ? "High exposure" : "Raised exposure"}</span></div>
                    <div className="fact" style={{ border: 0, boxShadow: "none", padding: "6px 0", background: "transparent" }}><span className="n">{i.num}</span><span className="t">{i.title}</span></div>
                    <p>{i.text}</p>
                    <p className="small" style={{ marginTop: 6 }}><span className="fixtag">{i.fix}</span> {i.fixwhy}</p>
                    <div className="period">Source: <a href={i.url}>{i.src}</a></div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <StepFoot id="2.1" />
    </>
  );
}

export function IndicatorList({filter}: {filter?: string | null}) {
  const { data, error } = useData<{ indicators: Indicator[] }>("indicators.json");
  const [query,setQuery] = useState("");
  const [role,setRole] = useState("");
  const check = filter === "review" || filter === "late" ? filter : "";
  const setCheck = (value:string) => { location.hash = "#/indicators/latest" + (value ? "?check=" + value : ""); };
  const inds = (data?.indicators || []).filter(i => {
    const h = i.headline;
    if (role && i.role !== role) return false;
    if (check === "review" && (h.late || !h.screen?.worth_a_look)) return false;
    if (check === "late" && !h.late) return false;
    return [i.title,i.question,i.definition,...(i.items || []).map(x=>x.label)].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <>
      <StepHead id="2.2" />
      <section aria-label="The latest figures">
        <div className="find-row">
          <div className="fields">
            <label>Search the figures<input type="search" placeholder="Try grain, diesel or wages" value={query} onChange={e=>setQuery(e.target.value)}/></label>
            <label>Topic<select value={role} onChange={e=>setRole(e.target.value)}>
              <option value="">All topics</option>{ORDER.map(r=><option value={r} key={r}>{ROLE[r]}</option>)}
            </select></label>
            <label>Show<select value={check} onChange={e=>setCheck(e.target.value)}>
              <option value="">All readings</option><option value="review">Worth a closer look</option><option value="late">Source needs review</option>
            </select></label>
          </div>
          <div className="linehead" style={{margin:0}}>
            <p role="status" className="small">{data && <>{inds.length} of {data.indicators.length} groups &nbsp;
              {(query || role || check) && <button className="chip" onClick={()=>{setQuery("");setRole("");setCheck("");}}>Clear filters</button>}</>}</p>
            <a href="#/compare">Compare places →</a>
          </div>
        </div>
        {check === "review" && <p className="small">At least one reading in each group meets its screening rule. The main figure can be within its usual range while an individual series stands out.</p>}
        {error ? <p role="alert">Unable to load this release. <button onClick={()=>location.reload()}>Reload data</button></p> : !data ? <p className="muted">Loading…</p> : ORDER.map((r) => {
          const xs = inds.filter((i) => i.role === r);
          if (!xs.length) return null;
          return (
            <div key={r}>
              <h3 className="rolehead">{ROLE[r]} <span className="small muted" style={{ fontWeight: 400 }}>· {ROLE_Q[r]}</span></h3>
              <div className="grid3">{xs.map((i) => <IndicatorCard key={i.id} i={i} role={false} />)}</div>
            </div>
          );
        })}
        <details className="more"><summary>How we decide what warrants a closer look</summary>
          <p>Where the history permits, we check the level and pace of change against the same time in previous years. A series stands out if both checks agree, or if the only applicable check fires. A record in a short series can happen by chance.</p>
          <a href="#/about">Review the methods and limits →</a>
        </details>
      </section>
      <StepFoot id="2.2" />
    </>
  );
}

/* A small figure that shows how the two kinds of indicator fit together. */
function KindsFigure({ at }: { at: "exposure" | "latest" }) {
  return (
    <div className="kinds" role="img" aria-label="Two kinds of indicator. How exposed a link is (slow-changing facts) and what is happening now (live figures) together say where a shock would hurt.">
      <a className={`kind${at === "exposure" ? " on" : ""}`} href={href("/indicators")}><span className="sn">2.1</span><b>How exposed?</b><span>Slow-changing facts: imports, concentration, storage</span></a>
      <span className="plus" aria-hidden="true">+</span>
      <a className={`kind${at === "latest" ? " on" : ""}`} href={href("/indicators/latest")}><span className="sn">2.2</span><b>What is happening now?</b><span>Official figures, updated four times a day</span></a>
      <span className="plus" aria-hidden="true">=</span>
      <div className="kind result"><b>Where a shock would hurt</b><span>Step 3 tests this against real threats</span></div>
    </div>
  );
}

/* The four questions, always in the same order and always labelled by the kind
 * of claim each one makes. The first is the measured figure; the other three
 * are the team's reading of it, which is a different thing and has to look
 * like one. */
function FourQuestions({ i }: { i: Indicator }) {
  const r = i.reading;
  const sc = i.headline.screen;
  return (
    <section className="panel four-q" aria-labelledby={`fourq-${i.id}`}>
      <h2 id={`fourq-${i.id}`}>Four questions about this figure</h2>
      <dl>
        <div>
          <dt><span className="q-n" aria-hidden="true">1</span> What is happening?</dt>
          <dd>
            <div className="meta"><Evidence cls="observation" /></div>
            <p>{i.headline.text}</p>
            {sc && sc.screens.length > 0 && (
              <p className="small muted">
                <b>{sc.rung_label}.</b> {sc.rung_means}
                {sc.level_luck && <> {sc.level_luck}</>}
              </p>
            )}

          </dd>
        </div>
        {r ? (
          <>
            <div>
              <dt><span className="q-n" aria-hidden="true">2</span> Why does it matter for Canada?</dt>
              <dd><div className="meta"><Evidence cls="author_judgement" /></div><p>{r.why_for_canada}</p></dd>
            </div>
            <div>
              <dt><span className="q-n" aria-hidden="true">3</span> What could happen next?</dt>
              <dd>
                <div className="meta"><Evidence cls="author_judgement" /></div>
                <p>{r.what_next}</p>
                {i.scenario && TEST_NAME[i.scenario] && (
                  <p className="small">
                    <a href={href(`/threats/${i.scenario}`)}>
                      Check which readings match this scenario →
                    </a>
                  </p>
                )}
              </dd>
            </div>
            <div>
              <dt><span className="q-n" aria-hidden="true">4</span> What could decision-makers consider?</dt>
              <dd>
                <div className="meta"><Evidence cls="author_judgement" /></div>
                <p>{r.to_consider}</p>
                <p className="small muted">Options to weigh, not advice. No agency has agreed to any of them.</p>
              </dd>
            </div>
          </>
        ) : (
          <div>
            <dt>The other three questions</dt>
            <dd><p className="muted">We have not yet written our reading of this figure. The measurement above
              stands on its own.</p></dd>
          </div>
        )}
      </dl>
      {r && <p className="small muted note">{r.note}</p>}
    </section>
  );
}

export function IndicatorDetail({ id, product }: { id: string; product?: string }) {
  const { data, error } = useData<{ indicators: Indicator[]; release_id: string }>("indicators.json");
  const { data: sources } = useData<Source[]>("sources.json");
  if (error) return <p role="alert">Unable to verify this release. <button onClick={()=>location.reload()}>Reload data</button></p>;
  if (!data) return <p className="muted">Loading…</p>;
  const i = data.indicators.find((x) => x.id === id);
  if (!i) return <p>We could not find that indicator. <a href={href("/indicators/latest")}>See all indicators</a>.</p>;
  const srcs = (sources || []).filter((s) => i.source_ids?.includes(s.id));
  const tables = srcs.map(s => ({...s, ...s.tables?.[id]}));
  const validation:Record<string,string>={world_prices:"food",store_prices:"food",world_fertilizer:"inputs",farm_inputs:"inputs",rail_freight:"rail",grain_exports:"rail"};
  const related: Record<string, [string,string]> = {
    farm_inputs:["farm","Prices farmers receive"], diesel:["farm","Farm prices by commodity"],
    grain_stocks:["crops","Harvests by province"], farm_grain_stocks:["crops","Harvests by province"],
    prairie_drought:["crops","Crop yields and production"], rail_freight:["trade","Grain destinations"],
    grain_exports:["trade","Exports by destination"],
    food_affordability:["retail","Retail prices by location"], store_prices:["retail","Retail prices by location"],
    provincial_prices:["retail","Product prices by location"], food_insecurity:["retail","Retail prices by location"],
  };
  const download = async () => {
    const d = await load(`series/${id}.json`);
    const blob = new Blob([toCSV(d)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${id}_${data.release_id}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <>
      <Crumb parent="2.2" label={i.title} />
      <div className="eyebrow">{ROLE[i.role]}</div>
      <h1>{i.title}</h1>
      <p className="lede">{i.question}</p>

      {i.headline.late && <p className="flag">{i.headline.late_note}</p>}
      <div className="decision-links">
        {related[id] && <a href={"#/compare?view="+related[id][0]}>{related[id][1]} →</a>}
        {validation[id] && <a href={"#/timelines/validation?signal="+validation[id]}>How well did the related warning work? →</a>}
      </div>

      <section className="panel">
        <h2>{i.headline.period_label || "Latest observation"}</h2>
        <p>{i.headline.text.split(/(?<=\.)\s/)[0]}</p>
        <div className="meta" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <Evidence cls={evClass(id)} />
          <StateChip state={i.headline.state} direction={i.headline.direction} screen={i.headline.screen} />
        </div>
        <div className="cue" style={{ marginBottom: 6 }}><Trend t={i.headline.trend} freq={i.frequency} /><Age t={i.headline.observation_end} freq={i.frequency} /></div>
        <p className="small muted">{tables.map(s => <span key={s.id}>{s.provider} · Collected {dateTime(s.retrieved_at)} &nbsp; </span>)}</p>
        {id === "weather_alerts" ? <p><a href={href("/threats/warnings?kind=weather_alert")}>See every alert in effect, on a map →</a></p> : <IndicatorChart id={id} kind={i.chart} initial={product} />}
        {id !== "weather_alerts" && <p className="noprint"><button className="btn ghost" onClick={download}>Download chart data (CSV)</button></p>}
      </section>

      <details className="explain">
        <summary>How to read this figure and what to check next</summary>
        <FourQuestions i={i} />
      </details>

      {id === "prairie_drought" && (
        <section className="panel">
          <h2>Where the drought is</h2>
          <DroughtMap />
        </section>
      )}

      {i.items && i.chart !== "produce" && (
        <section className="panel">
          <h2>Each series, latest reading</h2>
          <div className="tablewrap"><table className="data">
            <thead><tr><th>Series</th><th className="num">Latest</th><th>Period</th><th className="num">Typical for the time of year</th><th className="num">Change from a year earlier</th><th>Recent trend</th><th>For the time of year</th></tr></thead>
            <tbody>{i.items.map((p: any) => (
              <tr key={p.id}><td><a href={href(`/indicators/${id}?product=${p.id}`)}>{p.label}</a></td>
                <td className="num">{fmtV(p.value, p.unit)}</td><td className="small">{p.period}</td>
                <td className="num">{p.median == null ? "—" : fmtV(p.median, p.unit)}{p.inflation_adjusted && p.median != null && <div className="small muted">in today's dollars</div>}</td>
                <td className="num">{p.vs_year_ago_pct == null ? "—" : `${p.vs_year_ago_pct > 0 ? "+" : ""}${p.vs_year_ago_pct}%`}</td>
                <td><Spark values={p.spark} w={80} h={22} /></td>
                <td><StateChip state={p.state} direction={p.direction} screen={p.screen} /> <span className="small muted">{p.n_years ? `based on ${p.n_years} past year${p.n_years === 1 ? "" : "s"}` : ""}</span></td></tr>))}</tbody>
          </table></div>
          <p className="small muted">“Typical” is the middle value of the same period in past years.{id !== "store_prices" && " Choose a series name to draw it on the chart above."}</p>
        </section>
      )}

      {i.items && i.chart === "produce" && (
        <section className="panel">
          <h2>Each product in the latest week</h2>
          <div className="tablewrap"><table className="data">
            <thead><tr><th>Product</th><th>Latest wholesale price</th><th className="num">Compared with a typical year</th><th className="num">Compared with four weeks ago</th><th>For the time of year</th></tr></thead>
            <tbody>{i.items.map((p: any) => (
              <tr key={p.id}><td><a href={href(`/indicators/produce_prices?product=${p.id}`)}>{p.label}</a><div className="small muted">{p.package}</div></td>
                <td>{p.latest_range}<div className="small muted">{longDate(p.latest_date)}</div></td>
                <td className="num">{p.vs_median_pct == null ? "—" : `${p.vs_median_pct > 0 ? "+" : ""}${p.vs_median_pct}%`}</td>
                <td className="num">{p.vs_4wk_pct == null ? "—" : `${p.vs_4wk_pct > 0 ? "+" : ""}${p.vs_4wk_pct}%`}</td>
                <td><StateChip state={p.state} direction={p.direction} screen={p.screen} /> <span className="small muted">{p.n_years ? `based on ${p.n_years} past year${p.n_years === 1 ? "" : "s"}` : ""}</span></td></tr>))}</tbody>
          </table></div>
          <p className="small muted">“A typical year” is the middle value of past years for the same week, in today's dollars.</p>
        </section>
      )}

      <div className="grid2">
        <section className="panel">
          <h2>What this measures</h2>
          <p>{i.definition}</p>
          <h3>How we work it out</h3>
          <p>{i.how_calculated}</p>
          <p className="small muted">{i.baseline_rule}</p>
        </section>
        <section className="panel">
          <h2>What it does not tell you</h2>
          <p>{i.does_not_show}</p>
          {i.scenario && TEST_NAME[i.scenario] && (
            <div className="notice model">Related what-if test: <a href={href(`/threats/${i.scenario}`)}>what if {TEST_NAME[i.scenario]}?</a> You choose that test's settings yourself; they are not taken from these figures.</div>
          )}
          <h3>Where the data come from</h3>
          <ul>{srcs.map((s) => <li key={s.id}><a href={s.documentation_url}>{s.provider}: {s.dataset}</a> <span className="small muted">(latest data {longDate(s.observation_end)})</span></li>)}</ul>
        </section>
      </div>
    </>
  );
}
