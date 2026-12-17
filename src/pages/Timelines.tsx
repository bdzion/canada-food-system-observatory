// Step 4: possible timelines. Month-by-month stories of threats arriving together,
// the moments when acting still helps, and what a bad year could cost.
import { useMemo, useState } from "react";
import { Evidence } from "../components/Badges";
import { StageKey } from "../components/Stages";
import { StepFoot, StepHead } from "../components/Steps";
import { TEST_TITLE } from "../content/plain";
import { SCEN, MODELLED, STORIES, TIMELINES, KIND, fmtM } from "../legacy/core.js";
import { integrated, defaultState } from "../legacy/integrated.js";
import { yearLink, cad } from "../lib/decisions";
import { href } from "../lib/router";

const S: any = SCEN;

/* Timelines are listed from the smallest year to the largest: two, three, four, then seven threats. */
const bySize = () => [...(TIMELINES as any[])].sort((a, b) =>
  STORIES.find((s: any) => s.id === a.id).on.length - STORIES.find((s: any) => s.id === b.id).on.length);

export function TimelinesPage() {
  return (
    <>
      <StepHead id="4.1" />
      <p className="context">Shocks rarely come one at a time. A drought can be followed by a rail stoppage. A war abroad can raise fertilizer prices while a trading partner closes its market. Each timeline below follows one such year, month by month, and marks when acting still changes the outcome. They are built from past events but are illustrations, not forecasts.</p>
      <StageKey />
      <div className="timeline-list">
        {bySize().map((t, n) => {
          const story = STORIES.find(s=>s.id===t.id);
          return <section key={t.id} className="story-line" id={"tl-"+t.id}>
            <span className="kicker">{story.on.length} threats · {story.on.length} decisions</span>
            <h2>{t.title}</h2>
            <p>{t.lead}</p>
            <details className="method-note" open={n === 0 || undefined}><summary>See the year month by month</summary>
              <ol className="tl">
                {t.steps.map(([when,kind,description]:string[],i:number)=><li key={i} className={kind}>
                  <span className="when">{when}</span><span className="kind">{KIND[kind]}</span>
                  {description.replace(/^./,(c:string)=>c.toUpperCase())}
                </li>)}
              </ol>
              <p><b>What makes the difference?</b> {t.change}</p>
              <p className="small">The threats in this year, each with its own what-if test:</p>
              <div className="decision-links">{story.on.map((k:string)=><a key={k} href={href("/threats/"+k)}>{TEST_TITLE[k]}</a>)}</div>
            </details>
            <div className="decision-links">
              <a className="primary play-story" href={"#/timelines/game?story="+t.id}>Decide when to act →</a>
              <a href={"#/timelines/bad-year?story="+t.id}>See what this year could cost</a>
            </div>
          </section>;
        })}
      </div>
      <div className="decision-links"><a href="#/timelines/game">Try a single threat →</a><a href="#/timelines/validation">Check how past warnings performed →</a><a href="#/timelines/evidence">See what early help achieved →</a></div>
      <StepFoot id="4.1" />
    </>
  );
}

export function BadYear({ story }: { story?: string }) {
  const preset = (STORIES as any[]).find((s) => s.id === story);
  const [cfg, setCfg] = useState({ set: preset ? [...preset.on] : [...MODELLED] as string[], kappa: 8, penalty: 5 });
  const [agreedPlan, setAgreedPlan] = useState(false);
  const state = useMemo(() => defaultState(), []);
  const none = integrated(cfg, null, false, state), react = integrated(cfg, "react", agreedPlan, state), early = integrated(cfg, 0, agreedPlan, state);
  const max = Math.max(none.combined, react.combined, early.combined, 1);
  const toggle = (k: string) => setCfg({ ...cfg, set: cfg.set.includes(k) ? cfg.set.filter((x) => x !== k) : [...cfg.set, k] });
  const match = (STORIES as any[]).find((st) => JSON.stringify([...st.on].sort()) === JSON.stringify([...cfg.set].sort()));
  return (
    <>
      <StepHead id="4.2" />
      <p style={{ maxWidth: "75ch" }}>Threats that arrive in the same year draw on the same inspectors, trucks, storage and budgets. Each response then starts later, and losses grow. Choose the threats below and compare three strategies: no response, waiting for “Act now”, and acting at “Get ready”.</p>
      <StageKey />
      <div className="notice model"><Evidence cls="scenario_output" /> A simple illustration. The extra damage and extra delay when threats overlap are assumptions you set below, not estimates. Totals are rounded.</div>
      <div className="labgrid">
        <aside className="panel">
          <h3>Threats arriving this year</h3>
          <div className="chips">{MODELLED.map((k: string) => <button key={k} className="chip" aria-pressed={cfg.set.includes(k)} onClick={() => toggle(k)}>{S[k].tab}</button>)}</div>
          <p className="small"><b>Or start from a timeline on page 4.1</b></p>
          <div className="chips">{(STORIES as any[]).map((st) => <button key={st.id} className="chip" onClick={() => setCfg({ ...cfg, set: [...st.on] })}>{st.title}</button>)}</div>
          <div className="ctrl"><label htmlFor="kap">Extra damage when threats overlap<output>{cfg.kappa}%</output></label><input id="kap" type="range" min={0} max={40} value={cfg.kappa} onChange={(e) => setCfg({ ...cfg, kappa: +e.target.value })} /><div className="hint">Added to losses for each extra threat in the same year.</div></div>
          <div className="ctrl"><label htmlFor="pen">Extra delay when agencies are stretched<output>{cfg.penalty} days</output></label><input id="pen" type="range" min={0} max={21} value={cfg.penalty} onChange={(e) => setCfg({ ...cfg, penalty: +e.target.value })} /><div className="hint">Added to every response for each extra threat, unless a joint plan was agreed in advance.</div></div>
          <label><input type="checkbox" checked={agreedPlan} onChange={(e) => setAgreedPlan(e.target.checked)} /> Governments and industry agreed a joint plan in advance</label>
        </aside>
        <div className="panel">
          {cfg.set.length === 0 ? <p role="status">Select at least one threat to compare costs and make a decision.</p> : <>
          <a className="primary play-year" href={yearLink(cfg.set, cfg.kappa, cfg.penalty, agreedPlan)}>Make the call for this year →</a>
          <h3>Total cost of the year with {cfg.set.length} threat{cfg.set.length === 1 ? "" : "s"}</h3>
          <div className="bars">
            {[["No response", none.combined, "var(--base)"], ["Wait for “Act now”", react.combined, "var(--late)"], ["Act at “Get ready”", early.combined, "var(--act)"]].map(([l, v, c]: any) => (
              <div className="row" key={l}><span>{l}</span><span><span className="bar" style={{ display: "block", width: `${(100 * v) / max}%`, background: c }} /></span><span className="v">{fmtM(v)}</span></div>))}
          </div>
          <p style={{ marginTop: 14 }}>{react.combined > early.combined ? <>Acting at “Get ready” instead of waiting for “Act now” saves about <b>{cad(react.combined - early.combined)}</b> in this illustration.</> : <>In this illustration, acting at “Get ready” does not cost less than waiting for “Act now”.</>} {cfg.set.length>1 && react.overlap > 0 && <>Because the threats overlap, waiting costs <b>{cad(react.overlap)}</b> more than it would if the same threats came in separate years.</>}</p>
          <p className="small">Losses fall mainly on farmers, processors, exporters and households. Response spending falls mainly on governments and industry. The totals add the two as if one budget paid both. They also assume every selected threat arrives; <a href="#/timelines/game">page 4.3</a> shows what changes if a warning comes to nothing.</p>
          {match && <div className="notice info"><b>{match.title}.</b> {match.path}<br /><span className="small">What could change the outcome: {match.change.join("; ")}.</span></div>}
          <h3 style={{ marginTop: 16 }}>Each threat on its own</h3>
          <div className="tablewrap"><table className="data">
            <thead><tr><th>Threat</th><th className="num">Wait for “Act now”</th><th className="num">Act at “Get ready”</th><th className="num">Saved by acting early</th></tr></thead>
            <tbody>{react.per.map((p: any, i: number) => (
              <tr key={p.k}><td><a href={href(`/threats/${p.k}`)}>{S[p.k].tab}</a></td><td className="num">{fmtM(p.solo)}</td><td className="num">{fmtM(early.per[i].solo)}</td><td className="num">{fmtM(p.solo - early.per[i].solo)}</td></tr>))}</tbody>
          </table></div>
          <p className="small muted">Costs for each threat in a year with no other threats, before the overlap effects are added.</p></>}
        </div>
      </div>
      <StepFoot id="4.2" />
    </>
  );
}
