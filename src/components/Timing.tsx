import { useState } from "react";
import { SCEN } from "../legacy/core.js";
import { cad, dateLabel, dayParam, delay, difference, signs, type Exercise } from "../lib/decisions";

// Vary the planned day for a single threat while holding the rest of the year fixed.
// The chart shows that threat's contribution to total cost including overlap.
export function timingSeries(x:Exercise,k:string) {
  const p=x.state[k], s=SCEN[k], extra=delay(x);
  const run=(day:number)=>{
    const v=s.run(p,day+extra);
    return {day, total:v.cost+v.loss*(1+x.kappa*(x.set.length-1)/100), response:v.cost as number};
  };
  const curve=Array.from({length:dayParam(k).max+1},(_,i)=>run(i));
  const none=run(Infinity).total;
  const late=run(Math.max(0,signs(k,p)[2][1]));
  const best=Math.min(...curve.map(v=>v.total));
  const half=none>best ? curve.filter(v=>none-v.total>=(none-best)/2).pop() : undefined;
  return {curve,none,late,half};
}

export function Timing({x,k,initial,choose}:{x:Exercise;k:string;initial:number;choose:(v:number)=>void}) {
  const [day,setDay]=useState(Number.isFinite(initial)?initial:x.state[k].a);
  const {curve,none,late,half}=timingSeries(x,k);
  const max=curve.length-1, selected=curve[day], top=Math.max(none,...curve.map(v=>v.total),1)*1.06;
  const y=(v:number)=>150-142*v/top, pos=(d:number)=>10+580*d/max;
  const line=curve.map(v=>pos(v.day)+","+y(v.total)).join(" ");
  const [watch,ready,act]=signs(k,x.state[k]);
  return <section className="timing-scan">
    <h3>What if you changed the date?</h3>
    <p>Move the slider to change this response alone. The line shows losses plus response spending for {SCEN[k].tab.toLowerCase()}. The dashed line shows losses without action.</p>
    <div className="timing-preview">
      <span><b>{dateLabel(k,day)}</b> planned{delay(x)>0 && ", starts "+dateLabel(k,day+delay(x))}</span>
      <span><b>{cad(selected.total)}</b> total</span>
      <span>{difference(late.total-selected.total)} {Math.abs(late.total-selected.total)<1e-6?"as":"than"} waiting</span>
    </div>
    <div className="timing-chart">
      <div className="timing-axis"><span>{cad(top)}</span><span>$0</span></div>
      <div>
        <svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label={"Response costs and losses by start date for "+SCEN[k].tab+". Without a response, "+cad(none)+". Selected total "+cad(selected.total)+"."}>
          <path d="M10 8V150H590 M10 79H590 M10 8H590" stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" fill="none"/>
          <line x1="10" x2="590" y1={y(none)} y2={y(none)} stroke="var(--rust)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeDasharray="6 4"/>
          <polyline points={line} fill="none" stroke="var(--cedar)" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
          <line x1={pos(day)} x2={pos(day)} y1={y(selected.total)} y2={150} stroke="var(--ink)" vectorEffect="non-scaling-stroke" strokeDasharray="3 3"/>
          <circle cx={pos(day)} cy={y(selected.total)} r="6" fill="var(--accent)" stroke="white" strokeWidth="2"/>
        </svg>
        <input aria-label="Try another start day" aria-valuetext={dateLabel(k,day)} type="range" min={0} max={max} value={day} onChange={e=>setDay(+e.target.value)}/>
        <div className="date-endpoints"><span>{dateLabel(k,0)}</span><span>{dateLabel(k,max)}</span></div>
      </div>
    </div>
    <div className="chips">{[watch,ready,act].map(([name,d])=><button key={name} className="chip" aria-pressed={d===day} onClick={()=>setDay(Math.max(0,d))}>{name} · {dateLabel(k,d)}</button>)}</div>
    <p>Without a response, losses are {cad(none)}. {half ? <>The last start that keeps at least half the largest modelled saving against doing nothing is <b>{dateLabel(k,half.day)}</b>{half.day===max?" at the end of the tested range":""}.</> : "No tested start reduces cost below doing nothing."} This comparison uses the assumed course of the shock. It cannot set a real deadline.</p>
    <button className="primary apply-date" onClick={()=>choose(day)}>Use this date in my results</button>
  </section>;
}
