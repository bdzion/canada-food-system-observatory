import { useState } from "react";
import { Coverage, Tradeoff } from "../components/WarningEvidence";
import { StepFoot, StepHead } from "../components/Steps";
import { useData } from "../lib/data";
import { monthYear, dateTime } from "../lib/format";
import type { Source } from "../lib/types";
import { csvDownload, evaluate, firstCrossings, marks, onsets, options, outcomes, rate, rules,
  type Grade, type Pair, type Release, type Rule } from "../lib/evaluation";

const tests = {
  food: {name:"Grocery inflation", signal:"World food price index", out:"Canadian grocery CPI", cuts:[3,5,7],
    definition:"the Canadian price index for food bought in stores rises by at least", base:"the same month one year earlier", unit:"index points",
    timing:"Three months later", context:"Exchange rates, wages and retail pricing can change the relationship between world prices and groceries."},
  inputs: {name:"Fertilizer costs", signal:"World fertilizer price index", out:"Canadian farm fertilizer index", cuts:[5,10,20],
    definition:"the price index for fertilizer bought by Canadian farmers rises by at least", base:"the same quarter one year earlier", unit:"index points",
    timing:"Next quarter", context:"Only the first month of each quarter enters the test, so each Canadian quarter appears once. Contract timing and local supply also affect farm costs."},
  rail: {name:"Grain exports", signal:"Grain and canola loaded on Canadian railways", out:"Four grains exported", cuts:[10,20,30],
    definition:"reported Canadian exports of wheat, amber durum, canola and barley fall by at least", base:"the median for that month in the five previous years", unit:"tonnes",
    timing:"Four months later", context:"The export basket covers four grains reported by licensed facilities. Harvest size and foreign demand can reduce both shipments and rail traffic even with the line open."}
};
const month = (s:string) => monthYear(s+"-01");
const targetLabel = (s:string,span:number) => span===1 ? month(s) : "Q"+(1+Math.floor((+s.slice(5)-1)/3))+" "+s.slice(0,4);
const number = (x:number)=>x.toLocaleString("en-CA",{maximumFractionDigits:2});
const signed = (v:number) => (v>0?"+":"")+number(v);
const grades = Object.keys(outcomes) as Grade[];
const statcan:Record<string,string> = {food:"18100004",inputs:"18100258",rail:"23100216"};

function Test({pair,release,sources}:{pair:Pair;release:Release;sources:Source[]}) {
  const t=tests[pair.key], quarterly=pair.span===3, periods=quarterly?"quarters":"months";
  const [cut,changeCut] = useState(t.cuts[1]);
  const [rule,changeRule] = useState<Rule>("both");
  const [windowKey,setWindow] = useState("all");
  const [at,setAt] = useState("");
  const [threshold,setThreshold] = useState(release.high);
  const rows=pair.rows.filter(r=>windowKey==="all" || (windowKey==="recent" ? r.at>="2023-01" : r.at<"2023-01"))
    .map(r=>threshold===release.high ? r : {...r, pace:(pair.down ? -r.score : r.score)>=threshold});
  const result=evaluate(rows,rule,cut,pair.down), {tested,n,hit,miss,quiet,falseAlarm,events,warnings}=result;
  const active=tested.find(r=>r.at===at) || tested[n-1];
  const starts=onsets(pair,rows,rule,cut);
  const episodes=firstCrossings(pair,rows,cut);
  const cross=new Set(episodes.map(r=>r.target));
  // Count separate episodes: runs of consecutive periods that met the cutoff.
  const runs=tested.filter((r,i)=>{
    if(!r.event) return false;
    const p=tested[i-1];
    if(!p || !p.event) return true;
    const gap=(+r.target.slice(0,4)-+p.target.slice(0,4))*12+(+r.target.slice(5,7)-+p.target.slice(5,7));
    return gap!==pair.span;
  }).length;
  const years=Array.from(new Set(tested.map(r=>r.target.slice(0,4))));
  const byTarget=new Map(tested.map(r=>[r.target,r]));
  const common=rows.filter(r=>r.prior!==null);
  const exportRows=()=>csvDownload("canada-"+pair.key+"-"+rule+"-"+cut+"-"+release.release_id,[
    ["Release","Method","Signal sources and outcome sources","Series","Signal month","Reading","Prior minimum","Prior maximum","Pace score","Pace threshold magnitude","Pace basis","Level fired","Pace fired","Rule","Warning","Outcome","Outcome period start","Outcome units","Value","Reference","Change percent","Prior year change percent","Direction","Cutoff percent","Event","Observed episode start","Classification"],
    ...tested.map(r=>[release.release_id,release.method,pair.sources.join(" / "),t.signal,r.at,r.reading,r.low,r.high,r.score,threshold,r.basis,r.level,r.pace,rule,r.signal,t.out,r.target,t.unit,r.observed,r.reference,r.change,r.prior,pair.down?"fall":"rise",cut,r.event,cross.has(r.target),outcomes[r.grade]])
  ]);
  const srcs=pair.sources.map(id=>sources.find(s=>s.id===id));
  const health=srcs.map(s=>s?.id==="CA-08" ? s.tables?.[quarterly?"farm_inputs":"rail_freight"]?.health ?? s.health : s?.health);
  return <>
    <p className="pair-path"><b>{t.signal}</b> <span>{t.timing} →</span> <b>{t.out}</b></p>
    <div className="fields validation-fields">
      <label>Warning rule<select value={rule} onChange={e=>changeRule(e.target.value as Rule)}>{options.map(r=><option key={r} value={r}>{rules[r]}</option>)}</select></label>
      <label>Canadian outcome<select value={cut} onChange={e=>changeCut(+e.target.value)}>{t.cuts.map(c=><option key={c} value={c}>{pair.down?"Fall":"Rise"} of at least {c}%</option>)}</select></label>
      <label>Signal dates<select value={windowKey} onChange={e=>setWindow(e.target.value)}>
        <option value="all">Full history</option><option value="recent">From 2023</option><option value="early">Through 2022</option>
      </select></label>
      <label>Pace threshold<select disabled={rule==="level"} value={threshold} onChange={e=>setThreshold(+e.target.value)}>
        {Array.from(new Set([0.5,release.high,1.5,2])).sort((a,b)=>a-b).map(v=><option key={v} value={v}>{pair.down?"≤ −":"≥ +"}{v.toFixed(1)}{v===release.high?" · site rule":""}</option>)}
      </select></label>
    </div>
    {threshold!==release.high && rule!=="level" && <p className="flag">You are testing an alternative pace threshold. The live Observatory still uses {release.high.toFixed(1)} in magnitude.</p>}
    <p className="context">A warning looks for {pair.down?"unusually low rail volumes":"unusually high world prices"}. A later outcome counts when {t.definition} {cut}% compared with {t.base}.</p>
    {health.some(h=>h && h!=="ok") && <p className="flag">One or more source tables are delayed or unavailable. Only matched records from the last available data are shown.</p>}
    {n===0 ? <p className="flag" role="status">No complete comparisons for these dates. Try the full history or check the sources below.</p> : <>
      <div className="validation-result" aria-live="polite">
        <div className="kicker">{n} paired {periods} · {targetLabel(tested[0].target,pair.span)} – {targetLabel(tested[n-1].target,pair.span)}</div>
        <h2>{events ? <>The rule flagged {hit} of {events} {periods} that met the cutoff.</> : <>No {periods} met the cutoff.</>} {warnings>0 && <>{falseAlarm} false {falseAlarm===1?"alarm":"alarms"} from {warnings} {warnings===1?"warning":"warnings"}.</>}</h2>
        <div className="metric-row">
          <div><span>Outcomes flagged</span><b>{rate(hit,events)}</b><small>{hit} of {events} · sensitivity</small></div>
          <div><span>Warnings followed by the outcome</span><b>{rate(hit,warnings)}</b><small>{hit} of {warnings} · precision</small></div>
          <div><span>Other periods flagged</span><b>{rate(falseAlarm,falseAlarm+quiet)}</b><small>{falseAlarm} of {falseAlarm+quiet} · false positive rate</small></div>
        </div>
      </div>
      <p>Across all {n} periods, {rate(events,n)} met the cutoff.{events>0 && <> Those {events} {periods} fall into <b>{runs} {runs===1?"episode":"separate episodes"}</b>. Neighbouring {periods} are not independent, so the percentages above rest on {runs===1?"a single event":runs<=3?"very few events":"a handful of events"}.</>} {starts.n ? <>Counting only the first {quarterly?"quarter":"month"} of each episode, <b>{starts.hits} of {starts.n}</b> had an earlier warning.</> : <>No episode start could be confirmed.</>} A start needs a previous {quarterly?"quarter":"month"} on record below the cutoff.</p>
      {warnings>0 && <p>The share of warnings followed by the outcome ({rate(hit,warnings)} here) is the figure to set against the break-even on <a href="#/timelines/game">page 4.3</a>. Acting on a warning pays off on average only when this share is above the break-even.</p>}
      {episodes.length>0 && <details className="method-note episode-note">
        <summary>Inspect the first {quarterly?"quarter":"month"} of each episode · {starts.hits} of {starts.n} flagged</summary>
        <p>An episode begins when the outcome crosses the selected cutoff from below. A gap in the record cannot establish a new start. The warning month is the date of the observation. Public release may have come later.</p>
        <div className="tablewrap" role="region" aria-label="First crossings and earlier signals" tabIndex={0}>
          <table className="data">
            <thead><tr><th>Outcome period</th><th>Change</th><th>Signal month</th><th>Level</th><th>Pace score</th><th>Result</th></tr></thead>
            <tbody>{episodes.map(r=>{
              const row=byTarget.get(r.target)!;
              return <tr key={r.target}>
                <th scope="row"><button className="chip" onClick={()=>{setAt(r.at);document.getElementById("period-"+r.target)?.focus();}}>{targetLabel(r.target,pair.span)}</button></th>
                <td>{signed(r.change)}%</td><td>{month(r.at)}</td><td>{r.level?"Flag":"Clear"}</td><td>{signed(r.score)}</td>
                <td><b>{outcomes[row.grade]}</b></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </details>}
      <section className="calendar-section">
        <h2>Which warnings held up?</h2>
        <p>Choose an outcome {quarterly?"quarter":"month"} to see what came before it. A blank cell has no matched pair.</p>
        <div className="grade-key">{grades.map(g=><span key={g}><i className={"grade "+g}>{marks[g]}</i>{outcomes[g]} · {result[g]}</span>)}</div>
        <div className="inspect-pairs">
          <div className={quarterly?"calendar by-quarter":"calendar by-month"} style={{gridTemplateColumns:"3.2em repeat("+(quarterly?4:12)+",minmax(0,1fr))"}}>
            <span/>{(quarterly?["Q1","Q2","Q3","Q4"]:Array.from("JFMAMJJASOND")).map((m,i)=><span key={i}>{m}</span>)}
            {years.map(y=><div className="calendar-row" key={y}><strong>{y}</strong>
              {Array.from({length:12/pair.span},(_,i)=>{
                const key=y+"-"+String(i*pair.span+1).padStart(2,"0"), r=byTarget.get(key);
                if(!r) return <span key={key}/>;
                const label=targetLabel(key,pair.span)+" · "+outcomes[r.grade]+" · "+signed(r.change)+"%";
                return <button key={key} id={"period-"+key} data-month={month(key).split(" ")[0]} className={"grade "+r.grade} aria-label={label} title={label}
                  aria-pressed={r.at===active.at} onClick={()=>setAt(r.at)}>{marks[r.grade]}</button>;
              })}</div>)}
          </div>
          <div className="observation" aria-live="polite">
            <div className="kicker">{outcomes[active.grade]} · {targetLabel(active.target,pair.span)}</div>
            <h3>{t.out} {signed(active.change)}%</h3>
            <p>{number(active.observed)} {t.unit} compared with {number(active.reference)} in the reference period.</p>
            <p><b>{month(active.at)} · {active.signal?"Warning":"No warning"}</b></p>
            <p>{t.signal} stood at {number(active.reading)}. The earlier range was {number(active.low)} to {number(active.high)}.</p>
            <p>Level {active.level?"flagged":"clear"} · Pace {active.pace?"flagged":"clear"} ({signed(active.score)})</p>
          </div>
        </div>
        <p className="small">A hit means the outcome followed a warning. A miss means it happened without a warning. A false alarm means the outcome stayed below the cutoff after a warning. A correct negative means neither occurred.</p>
      </section>
      <details className="method-note">
        <summary>Compare warning rules with the same period last year</summary>
        <p>For a simple benchmark, issue a warning if the same outcome met the cutoff one year earlier. Compare all rules on the {common.length} periods with this history. A dash means the denominator is zero.</p>
        <div className="tablewrap" role="region" aria-label="Warning methods and results" tabIndex={0}><table className="data"><thead><tr><th>Method</th><th>Hits</th><th>Misses</th><th>False alarms</th><th>Sensitivity</th><th>Precision</th></tr></thead>
          <tbody>{([...options,"prior"] as const).map(key=>{
            const e=evaluate(common,key,cut,pair.down);
            return <tr key={key}><th scope="row">{key==="prior"?"Previous year":rules[key]}</th><td>{e.hit}</td><td>{e.miss}</td><td>{e.falseAlarm}</td>
              <td>{rate(e.hit,e.events)}</td><td>{rate(e.hit,e.warnings)}</td></tr>;
          })}</tbody></table></div>
      </details>
      <Tradeoff events={events} hit={hit} warnings={warnings} n={n}/>
      <div className="provenance"><span>{miss} missed · {quiet} correct negatives · {n} comparisons</span><button className="primary" onClick={exportRows}>Download comparisons ↓</button></div>
    </>}
    <details className="method-note">
      <summary>How we reconstructed the warnings</summary>
      <p>For every eligible date, the calculation uses only earlier and current signal readings. The level check asks whether the value is {pair.down?"below the lowest":"above the highest"} for that month in the previous {release.years} years. The pace check looks for a seasonal growth score {pair.down?"at or below −":"at or above +"}{threshold.toFixed(1)}. We use the same underlying checks as the Observatory and require the direction shown here.</p>
      <p>The score combines standardized changes over three months ({Math.round(release.weight*100)}%) and one year ({Math.round(100*(1-release.weight))}%). If only one comparison is available it carries the full weight. The rule uses the weighted score before rounding it for display. The level test uses the earlier range. The default requires both checks to agree. Both checks must be assessable for a period to be included in any comparison.</p>
      <p>The outcome comes from a separate series {pair.horizon} months after the signal date{quarterly?", measured from the start of each quarter":""}. The horizon and cutoffs are exploratory choices. They have not been optimized or tested on an independent future sample.</p>
      <p>Across the full history, {pair.omitted.baseline} potential pairs lacked signal history, {pair.omitted.target} lacked a complete comparison and {pair.omitted.pending} were still awaiting outcomes. Missing periods never count as negatives.</p>
      <p>{t.context} A single episode can span many periods. Neighbouring observations are dependent, and small counts can give unstable percentages.</p>
      <a href={"#/indicators/"+pair.indicator}>Inspect the underlying indicator →</a>
    </details>
    <p className="small">Sources for this comparison · {srcs.map((s,i)=>{
      const id=pair.sources[i];
      const url=id.startsWith("CA-0") ? "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid="+statcan[pair.key]+"01" : s?.documentation_url;
      return <span key={id}>{i>0 && " · "}<a href={url || "#/about"}>{s?.provider || id} {id.startsWith("CA-0") ? statcan[pair.key]+"-01" : id}</a>{health[i] && health[i]!=="ok" && " ("+health[i]+")"}</span>;
    })}</p>
  </>;
}

export default function Validation({signal}:{signal:string|null}) {
  const {data,error}=useData<Release>("validation.json");
  const {data:sources}=useData<Source[]>("sources.json");
  const key=signal==="rail" || signal==="inputs" ? signal : "food";
  const pair=data?.cases.find(c=>c.key===key);
  return <><StepHead id="4.4"/>
    <p className="context">A warning is only useful if it is right often enough to act on. Here we replay three warning rules over past data. For each month or quarter, we ask: did the rule warn, and did the Canadian outcome follow a few months later? Choose a pair below.</p>
    <p className="context">Read the results with three limits in mind. First, the checks use today’s revised figures; in real time, data arrive late and are sometimes revised, so warnings come later than shown. Second, each check tests one indicator, not the three warning stages used in the scenarios. Third, the months that met the cutoff usually come in a few long episodes, so the counts rest on fewer events than they appear to.</p>
    {error || (data && (!pair || data.method!==1)) ? <p role="alert" className="flag">Historical comparisons are unavailable for this release. <a href="#/about">Review source status</a> or <button onClick={()=>location.reload()}>reload</button>.</p> :
     data && pair ? <div id="validation-top" className="validation">
      <div className="chips">{data.cases.map(c=><button key={c.key} className="chip" aria-pressed={key===c.key} onClick={()=>{location.hash="/timelines/validation?signal="+c.key;}}>{tests[c.key].name}</button>)}</div>
      <Test key={key} pair={pair} release={data} sources={sources||[]}/>
      <p className="small muted">Recalculated on each data release · {dateTime(data.generated_at)} · {data.release_id}</p>
     </div> : <p role="status">Loading historical comparisons…</p>}
    <Coverage/>
    <StepFoot id="4.4"/>
  </>;
}
