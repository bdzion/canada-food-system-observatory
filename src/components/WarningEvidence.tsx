import { useState } from "react";
import { actionCost } from "../lib/evaluation";
import { MODELLED, SCEN } from "../legacy/core.js";

export function Tradeoff({events,hit,warnings,n}:{events:number;hit:number;warnings:number;n:number}) {
  const [cost,setCost]=useState(25);
  const v=actionCost(events,hit,warnings,n,cost);
  const largest=Math.max(1,v.never,v.always,v.signal);
  return <details className="method-note tradeoff">
    <summary>Would it have been worth acting on the warnings?</summary>
    <p><b>Illustrative cost comparison.</b> Assume that each period reaching the cutoff has 100 units of loss we could prevent. Acting costs the same each time, including false alarms. Set that cost below. The counts come from your historical selection.</p>
    <div className="ctrl"><label htmlFor="unit-cost">Cost per action<output>{cost} units</output></label>
      <input id="unit-cost" type="range" min="0" max="100" step="1" value={cost} onChange={e=>setCost(+e.target.value)}/></div>
    <div className="cost-illustration" aria-live="polite">
      <b>Total cost over {n} periods · lower is better</b>
      {([["Never act",v.never],["Act every period",v.always],["Act on warnings",v.signal]] as const).map(([name,amount])=>
        <div className="unit-bar" key={name}><span>{name}</span><span aria-hidden="true"><i style={{width:100*amount/largest+"%"}}/></span><strong>{amount.toLocaleString("en-CA")}</strong></div>)}
      <p>{warnings===0?"No warnings were issued, so following the rule gives the same result as never acting." :
        v.difference===0 ? "Responding to warnings ties the cheaper fixed strategy." :
        <>Acting on warnings costs <b>{Math.abs(v.difference).toLocaleString("en-CA")} units {v.difference>0?"less":"more"}</b> than the cheaper fixed strategy.</>}</p>
      {v.limit!==null && <p>The break-even cost against never acting is <b>{v.limit.toFixed(1)} units</b> per warning. That comes from {hit} hits × 100 units divided by {warnings} warnings.</p>}
    </div>
    <p>Costs equal responses × cost per action plus missed periods × 100. This assumes separate decisions in each period and no lasting protection. An actual programme may cover several months. These units do not measure Canadian savings or establish that an intervention works.</p>
    <a href="#/timelines/evidence">What benefits have been measured? →</a>
  </details>;
}

const coverage:Record<string,[string,string,string?]>={
  drought:["A dry spring leaves livestock short of feed.","The regional drought series used here starts in 2023. The five prior same-month readings and linked delivery records needed for this test are missing."],
  "avian-flu":["An outbreak affects more poultry farms.","The chain needs dated Canadian farm-level counts, comparable areas and response dates. Public notices alone cannot establish the timing of spread."],
  export:["A trading partner restricts access.","Monthly grain shipments provide an outcome. A test of trade restrictions also needs a dated record of measures and comparable unaffected markets.","rail"],
  phosphate:["Input costs increase ahead of seeding.","We compare a world fertilizer index with Canadian farm fertilizer costs. This does not test a phosphate shortage, a seeding deadline or a specific order.","inputs"],
  rail:["Grain traffic slows before exports fall.","We compare loading volumes with subsequent exports. The point when storage actually fills would require dated capacity and intake records.","rail"],
  cyber:["A distribution outage affects shelves.","Public price indices cannot identify a distributor outage. Store availability and incident start and recovery times are needed."],
  workforce:["Worker absences interrupt processing.","Sector-level figures cannot establish a plant absence threshold. This would require matched absence and production records."],
};

export function Coverage() {
  return <details className="method-note coverage-note">
    <summary>Which of the seven threats have been tested?</summary>
    <p>The checks above cover two signals related to the scenarios and a separate grocery price comparison. None of the seven full response schedules has been validated against dated Canadian decisions.</p>
    {MODELLED.map(k=>{
      const [question,limit,pair]=coverage[k];
      return <div className="coverage-entry" key={k}>
        <div><b>{SCEN[k].tab}</b><p>{question}</p></div>
        <div><strong>{k==="rail" || k==="phosphate" ? "Related signal tested" : k==="export" ? "Outcome only" : "No matched test yet"}</strong>
          <p>{limit}</p><div className="decision-links">
            {pair && <a href={"#/timelines/validation?signal="+pair} onClick={()=>document.getElementById("validation-top")?.scrollIntoView()}>View comparison →</a>}
            <a href={"#/timelines/game?case="+k}>Try this scenario →</a>
          </div>
        </div>
      </div>;
    })}
  </details>;
}
