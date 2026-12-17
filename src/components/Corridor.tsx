import { useState } from "react";
import { GCOMP, GPATHS, GX, gSim, fmtCM } from "../legacy/core.js";

// Adapted from the Stress Test corridor. Stock is recorded AFTER intake but
// BEFORE dispatch in gSim. Priority deliveries are a subset of total dispatch.
type Plan = {p0:string; p5:string};
type Flow = {stock:number[];head:number[];capA:number[];disp:number[];railA:number[];prioMet:number[];path:string;closeEnd:number};
const kt = (value:number) => value.toLocaleString("en-CA",{maximumFractionDigits:1})+" kt";

export function Corridor({sim,day}:{sim:Flow;day:number}) {
  const t=day, share=100*sim.stock[t]/sim.capA[t];
  const prev=t===0?GX.s0:sim.stock[t-1]-sim.disp[t-1];
  const accepted=sim.stock[t]-prev, refused=Math.max(0,GX.arr-accepted);
  const closed=!GPATHS[sim.path].resolved && t>=GX.close0 && t<sim.closeEnd;
  return <figure className="corridor">
    <figcaption className="kicker">Day {day} · Prairie grain corridor · simulated</figcaption>
    <div className="flow-chain">
      <div className="flow-point"><b>Prairie farms</b><strong>{kt(accepted)}</strong>accepted
        <small className={refused>0?"scarce":""}>{kt(refused)} turned away</small>
      </div>
      <span className="flow-direction" aria-hidden="true">→</span>
      <div className="flow-point">
        <b>Elevators</b>
        <div className="storage">
          <svg viewBox="0 0 52 82" width="50" height="79" aria-hidden="true">
            <path d="M3 20L26 4L49 20V78H3Z M3 20H49" stroke="currentColor" fill="none" strokeWidth="2"/>
            <rect x={6} y={75-52*share/100} width={40} height={52*share/100} fill={share>=99.99?"var(--rust)":"var(--cedar)"}/>
          </svg>
          <div><strong>{Math.round(share)}% full</strong><small>{kt(sim.head[t])} free</small></div>
        </div>
      </div>
      <span className="flow-direction" aria-hidden="true">→</span>
      <div className="flow-routes">
        <div className={closed?"blocked":""}><b>Rail {closed?"closed":"open"}</b> {kt(sim.railA[t])}</div>
        <div><b>Trucks</b> {kt(sim.disp[t]-sim.railA[t])}</div>
      </div>
      <span className="flow-direction" aria-hidden="true">→</span>
      <div className="flow-point"><b>Shipped</b><strong>{kt(sim.disp[t])}</strong>including priority food and feed
        <small className={sim.prioMet[t]<GX.prio?"scarce":""}>{kt(sim.prioMet[t])} of {kt(GX.prio)} needed</small>
      </div>
    </div>
    <p className="small">Each day farms offer {kt(GX.arr)}. Storage is measured after intake, before dispatch. One kt represents 1,000 tonnes.</p>
  </figure>;
}

export function RailReplay({plan}:{plan:Plan}) {
  const [day,setDay]=useState(13);
  const [path,setPath]=useState("long");
  const [wait,setWait]=useState(false);
  const mine=gSim(plan,path), late=gSim(GCOMP,path);
  const sim=wait?late:mine;
  return <section className="rail-replay">
    <h2>When does storage run out?</h2>
    <p>Run the same plan through three possible outcomes. Change the day to see what the elevators could accept and how much food and feed moved.</p>
    <div className="chips">{Object.entries(GPATHS).map(([id,p]:[string,any])=>
      <button key={id} className="chip" aria-pressed={path===id} onClick={()=>setPath(id)}>{p.name}</button>)}</div>
    <div className="day-control"><label>Day {day} of {GX.H}<input type="range" min="0" max={GX.H} value={day} aria-label="Corridor day" onChange={e=>setDay(+e.target.value)}/></label>
      <label><input type="checkbox" checked={wait} onChange={e=>setWait(e.target.checked)}/> Show what happens if we wait</label>
    </div>
    <Corridor sim={sim} day={day}/>
    <p role="status">{sim.firstFull<0?"All farm deliveries fit within available storage over the exercise.":"The first farm delivery was turned away on day "+sim.firstFull+"."} Total cost over the exercise was <b>{fmtCM(mine.c.total)}</b> with your plan and <b>{fmtCM(late.c.total)}</b> with waiting.</p>
    <p className="small">The day 5 choice is applied to both closures. If the warning resolves, only the earlier commitments count. The remaining results below use the long closure.</p>
  </section>;
}
