import { useEffect, useRef, useState } from "react";
import { StepFoot, StepHead } from "../components/Steps";
import { TEST_TITLE } from "../content/plain";
import { SCEN, MODELLED, STORIES } from "../legacy/core.js";
import { breakEven, calculate, cad, dateLabel, dayParam, delay, difference, names, params, readExercise, signs,
  type Call, type Calls, type Exercise, type Option } from "../lib/decisions";
import { Timing } from "../components/Timing";
import RailDrill from "./RailDrill";
import { StageKey } from "../components/Stages";

const briefs: Record<string, [string,string,string]> = {
  drought: ["Prairie livestock producers", "Book feed from other regions and arrange freight.", "Rain may still restore pasture. A later order could leave too little time for deliveries."],
  rail: ["Freight coordinators", "Reserve trucks and alternate port space for food, feed and fertilizer.", "A quick settlement could leave bookings unused. After a long closure, full elevators stop accepting grain."],
  phosphate: ["Farm input buyers", "Order replacement phosphate and reserve transport before seeding.", "A replacement shipment takes about 55 days. Paying a premium helps only if supplies arrive in time."],
  export: ["Producer groups and exporters", "Find alternate buyers and secure temporary storage.", "The duty may be withdrawn. Once storage fills, growers may have to sell at a discount."],
  "avian-flu": ["Poultry sector coordinators", "Release contingency funds and coordinate support for affected producers.", "Committing staff has a cost. Waiting can leave more farms needing support. Official animal health requirements always apply."],
  workforce: ["Meat processors", "Fund worker protections and stagger shifts across plants.", "Extended cover costs money. Once too many workers are away, an entire shift can be lost."],
  cyber: ["Grocery distribution managers", "Arrange backup ordering and share deliveries across distributors.", "Service may return quickly. Stores have little time before fresh food runs out."],
};

function Picker({invalid}: {invalid:boolean}) {
  return <div className="decision-picker">
    {invalid && <p role="alert" className="flag">This selection is unavailable. Choose a timeline or a single threat below.</p>}
    <div className="linehead"><h2>Choose a timeline</h2><a href="#/timelines/bad-year">Build your own year →</a></div>
    <p>Make one decision per threat: commit at one of the three warning stages, pick your own date, or hold back. At the end, compare your choices with acting at “Get ready”, waiting for “Act now” and doing nothing.</p>
    <StageKey />
    <div className="story-choices">{STORIES.map(s => <a key={s.id} href={"#/timelines/game?story="+s.id}>
      <span className="kicker">{s.on.length} decisions</span><strong>{s.title} <span aria-hidden="true">↗</span></strong>
      <span>{s.on.map((k:string) => SCEN[k].tab).join(" · ")}</span>
    </a>)}</div>
    <h2>Try one threat</h2>
    <div className="solo-choices">{MODELLED.map(k => <a key={k} href={"#/timelines/game?case="+k}>{TEST_TITLE[k]} <span aria-hidden="true">→</span></a>)}</div>
    <div className="guided-case">
      <span className="kicker">Worked example · before seeding</span>
      <h3>Should buyers order replacement phosphate in January?</h3>
      <p>Half of planned imports are missing. Alternative suppliers can replace 70% of the shortfall. Try January 21, then compare March 7 in the results. How much does the 55-day shipping time matter?</p>
      <div className="decision-links"><a className="primary phosphate-example" href="#/timelines/game?case=phosphate&test=1&short=50&eff=70&a=20">Try the phosphate example →</a>
      <a href="https://bdzion.github.io/canada-food-stress-test/guide.html">Original Stress Test guide ↗</a></div>
    </div>
    <p className="context"><a href="#/timelines/game?case=rail-detail">Run the detailed rail exercise →</a> Choose a freight plan with 72 hours’ notice, review it on day 5 and see day 35.</p>
  </div>;
}

function Decision({x,k,previous,commit}: {x:Exercise; k:string; previous?:Call; commit:(c:Call)=>void}) {
  const p = x.state[k], range = dayParam(k);
  const [choice,setChoice] = useState<Option | undefined>(previous?.choice);
  const [day,setDay] = useState(previous?.day ?? p.a);
  const [role,action,tension] = briefs[k];
  const sig = signs(k,p);
  const idx = {watch:0, ready:1, late:2};
  return <div className="decision-grid">
    <section className="call-brief">
      <span className="kicker">{role}</span>
      <h2>{TEST_TITLE[k]}</h2>
      <p><b>Proposed action</b></p><p>{action}</p>
      <p>{tension}</p>
      <details open={x.fromTest || undefined}><summary>{x.fromTest ? "Your what-if settings" : "Model assumptions"}</summary>
        {params(k).filter(a => a.id !== "a").map(a => <p key={a.id}>{a.label} · <b>{a.fmt(p[a.id])}</b></p>)}
        <a href={"#/threats/"+k}>Adjust this test →</a>
      </details>
    </section>
    <fieldset className="choose-timing">
      <legend>When would you commit?</legend>
      {(["watch","ready","late","custom","none"] as const).map(v => {
        const signal = v === "custom" || v === "none" ? null : sig[idx[v]];
        const date = signal ? dateLabel(k, Math.max(0, signal[1])) : v === "custom" ? dateLabel(k, day) : "";
        return <div className={"timing-option"+(choice===v ? " chosen" : "")} key={v}>
          <label><input type="radio" name="timing" value={v} checked={choice===v} onChange={()=>setChoice(v)}/>
            <span><b>{v==="custom" ? (x.fromTest ? "Use your test date" : "Set a date") : names[v]}</b>
              {signal ? <small>{signal[2]}</small> : v==="none" ? <small>Keep funds in reserve for this threat</small> : null}</span>
            {date && <strong>{date}</strong>}
          </label>
          {v==="custom" && choice===v && x.fromTest && <p className="small test-date">You brought your settings from the test. Slide to change the planned start.</p>}
          {v==="custom" && choice===v && <input type="range" aria-label="Planned start day" aria-valuetext={date} min={range.min} max={range.max} step={range.step} value={day} onChange={e=>setDay(+e.target.value)}/>}
        </div>;
      })}
      {x.set.length>1 && <p className="small">The model adds {delay(x)} days to each response{x.plan ? " under your joint plan" : " because agencies are stretched"}.</p>}
      <button className="primary commit" disabled={!choice} onClick={()=>choice && commit({choice,day})}>
        {x.set.indexOf(k)===x.set.length-1 ? "See the outcome" : "Commit and continue"} →</button>
    </fieldset>
  </div>;
}

function Debrief({x,calls,edit,apply,other,setOther}: {x:Exercise; calls:Calls; edit:(i:number)=>void; apply:(k:string,day:number)=>void; other:boolean; setOther:(v:boolean)=>void}) {
  const sim = other ? {...x,plan:!x.plan} : x;
  const mine = calculate(sim,calls), late = calculate(sim,"late");
  const rows = [["Your decisions",mine],["Act at ‘Get ready’",calculate(sim,"ready")],["Wait for ‘Act now’",late],["No response",calculate(sim,"none")]] as const;
  // Spending committed before the 'Act now' date would be spent even if the threat never came.
  const committed = mine.per.reduce((a,r,i)=>a+(Number.isFinite(r.start) && r.start < late.per[i].start ? r.cost : 0),0);
  const saved = late.total - mine.total, share = breakEven(committed, saved);
  const max = Math.max(1,...rows.map(([,v]) => v.total));
  return <div className="debrief">
    <div className="result-lead" aria-live="polite">
      <div className="kicker">Simulated costs · Canadian dollars</div>
      <h2>Your decisions cost {difference(late.total-mine.total)} {Math.abs(mine.total-late.total)<1e-6 ? "as" : "than"} waiting for ‘Act now’.</h2>
      <p>Losses were {cad(mine.loss)} and the response cost {cad(mine.cost)}. If you wait for “Act now”, losses are {cad(late.loss)} and the response costs {cad(late.cost)}. Figures are rounded and assume every threat arrives.</p>
    </div>
    <div className="cost-key"><span>Remaining losses</span><span>Response spending</span></div>
    {rows.map(([label,v]) => <div className="cost-line" key={label}>
      <b>{label}</b><div><div className="cost-track" aria-hidden="true">
        <i style={{width:100*v.loss/max+"%"}}/><i style={{width:100*v.cost/max+"%"}}/>
      </div><small>{cad(v.loss)} losses + {cad(v.cost)} response</small></div><strong>{cad(v.total)}</strong>
    </div>)}
    {x.set.length>1 && <label className="plan-test"><input type="checkbox" checked={other} onChange={e=>setOther(e.target.checked)}/> Recalculate all four strategies {x.plan ? "without" : "with"} a joint plan. This changes the extra delay from {delay(x)} to {delay({...x,plan:!x.plan})} days.</label>}
    <h2>What changed?</h2>
    {mine.per.map((r,i)=><div key={r.k}><div className="call-outcome">
      <div><b>{SCEN[r.k].tab}</b><p>{names[r.choice]}{Number.isFinite(r.start) && <> · {dateLabel(r.k,r.start)}{r.actual!==r.start && " → starts "+dateLabel(r.k,r.actual)}</>}</p>
        <p>{r.outcome}</p>{r.lateStart && <p className="flag">The delayed response starts after this test ends. The model still counts committed costs.</p>}</div>
      <div><b>{cad(r.total)}</b><p>Waiting costs {cad(late.per[i].total)}</p><p>{late.per[i].outcome}</p></div>
      <button className="chip" onClick={()=>edit(i)}>Change call<span className="sr-only"> for {SCEN[r.k].tab}</span></button>
    </div>
    <details className="timing-details" open={x.set.length===1 || undefined}>
      <summary>Explore the cost of waiting · {SCEN[r.k].tab}</summary>
      <Timing x={sim} k={r.k} initial={r.start} choose={d=>apply(r.k,d)}/>
    </details></div>)}
    <section className="breakeven" aria-live="polite">
      <h3>What if the warning comes to nothing?</h3>
      <p>The costs above assume every threat arrives. Some warnings pass without damage. Then the {cad(committed)} you committed before “Act now” buys nothing, while waiting costs nothing because “Act now” is never reached.</p>
      {committed === 0 ? <p>You committed nothing before “Act now”, so a false alarm would cost you nothing here.</p> :
        share === null ? <p>Your early commitments did not save money even when the threats arrive. They would not pay off if a warning came to nothing either.</p> :
        <p>Acting on the warning is cheaper on average only if the threats go on to arrive in <b>more than about {Math.round(100*share)} out of 100</b> warnings like this one. Below that, money spent on false alarms outweighs the {cad(saved)} saved when the threats do arrive.</p>}
      <p className="small">This assumes none of the early spending can be recovered. If bookings can be cancelled or stocks resold, the break-even is lower. Losses and response spending also fall on different people: producers and households carry most losses, governments and industry most response costs. <a href="#/timelines/validation">Page 4.4</a> shows how often past warnings were followed by the outcome.</p>
    </section>
    <div className="decision-links"><a href="#/timelines/validation">How often were past warnings right? →</a><a href="#/timelines/evidence">Did earlier help work in practice? →</a></div>
  </div>;
}

function Play({exercise:x}: {exercise:Exercise}) {
  const [calls,setCalls] = useState<Calls>({});
  const [other,setOther] = useState(false);
  const [i,move] = useState(0);
  const done = i===x.set.length, k=x.set[i];
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(()=>{ if (moved.current) {
    panel.current?.focus({preventScroll:true});
    panel.current?.scrollIntoView({block:"start"});
  } },[i]);
  const go = (next:number) => {moved.current=true; move(next);};
  const revisit=Object.keys(calls).length===x.set.length;
  return <>
    <div className="linehead"><span className="kicker">Simulation · {x.title}</span><a href="#/timelines/game">Change scenario</a></div>
    <div className="call-stage" ref={panel} tabIndex={-1} role="group" aria-label={done ? "Your results" : "Decision "+(i+1)+" of "+x.set.length}>
      <div className="call-steps">{x.set.map((v,n)=>
        <button key={v} disabled={!calls[v] && n!==i} aria-current={n===i ? "step" : undefined} onClick={()=>go(n)}>{n+1}. {SCEN[v].tab}{calls[v] && " · "+names[calls[v].choice]}</button>)}</div>
      {done ? <Debrief x={x} calls={calls} edit={go} other={other} setOther={setOther}
        apply={(key,day)=>{setCalls({...calls,[key]:{choice:"custom",day}}); panel.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:"start"});}}/> :
        <Decision key={k} x={x} k={k} previous={calls[k]} commit={c=>{setCalls({...calls,[k]:c});go(revisit ? x.set.length : i+1);}}/>}
      <div className="decision-links">
        {i>0 && !done && <button className="chip" onClick={()=>go(i-1)}>← Previous decision</button>}
        {done && <button className="primary replay" onClick={()=>{setCalls({});setOther(false);go(0);}}>Play again</button>}
        {x.story && <a href={"#/timelines/bad-year?story="+x.story}>Change the year’s assumptions →</a>}
        {x.set.includes("rail") && <a href="#/timelines/game?case=rail-detail">Detailed rail exercise →</a>}
      </div>
      <details className="method-note"><summary>How the exercise works</summary>
        <p>Each shock has its own clock. “Watch”, “Get ready” and “Act now” follow the dates in the individual tests if no one intervenes. You can also choose a different date. The dates are assumptions. No likelihood is assigned to a shock.</p>
        {x.set.length>1 && <p>Each additional threat adds {x.kappa}% to losses and {x.penalty} days to response times. A joint plan removes the extra days. Its preparation cost is unknown and excluded. The model adds costs across threats, so some losses could be counted twice. Decisions do not change when the next threat arrives.</p>}
        <p>All strategies use the same severity and response assumptions. Values are rounded. Review the equations and assumptions in the individual tests.</p>
        <div className="decision-links">{x.set.map(v=><a key={v} href={"#/threats/"+v}>{SCEN[v].tab}</a>)}</div>
      </details>
    </div>
  </>;
}

export default function Game({query}: {query:URLSearchParams}) {
  if(query.get("case")==="rail-detail") return <RailDrill/>;
  const x = readExercise(query);
  return <><StepHead id="4.3"/>{x ? <Play exercise={x}/> : <Picker invalid={["story","set","case"].some(k=>query.has(k))}/>}<StepFoot id="4.3"/></>;
}
