import { useState } from "react";
import { csvDownload } from "../lib/evaluation";
const report="https://www.gov.mb.ca/agriculture/markets-and-statistics/economic-analysis/pubs/effects-of-the-2021-drought-on-livestock-production-in-manitoba.pdf";
const paper="https://pmc.ncbi.nlm.nih.gov/articles/PMC9290448/";

// Manitoba Agriculture Table 1, all cattle operations, thousands of head.
// Historical vintage reported in the provincial analysis. The measured stock
// change cannot be assigned to the drought or a specific assistance program.
const inventories=[1105,1140,1130,1105,1095,1080,1005];
export function Manitoba() {
  return <section className="drought-record">
    <span className="kicker">Manitoba · 2021 drought · observed outcomes</span>
    <h2>What happened to feed supplies and cattle inventories?</h2>
    <p>Manitoba Agriculture reported that tame hay production fell <b>39.5%</b> from 2020 to 2021. The number of cattle on farms fell by 15,000 in 2021 and by another 75,000 in 2022.</p>
    <figure className="inventory">
      <figcaption>Cattle on Manitoba farms · thousands of head</figcaption>
      {inventories.map((count,i)=><div key={i} className="unit-bar">
        <span>{2016+i}</span>
        <span aria-hidden="true"><i style={{width:count/12+"%"}}/></span>
        <strong>{count.toLocaleString("en-CA")}</strong>
      </div>)}
    </figure>
    <p>Some 2,773 producers applied for AgriRecovery support. The measures covered buying and transporting feed, moving livestock and rebuilding herds. Applications tell us about demand for help. They do not show how many sales the support prevented.</p>
    <details className="method-note"><summary>Could the Observatory have warned them?</summary>
      <p>The regional drought data used by this site begin in 2023. The 2021 season predates that series. We cannot score an earlier alert from those records. A historical test would need dated pasture and feed conditions, purchase commitments, delivery dates and herd outcomes for comparable farms.</p>
      <p>The inventory was already changing before the drought. Inventory falls include multiple causes and are not a direct count of animals sold in distress. Values are from the report’s historical data vintage.</p>
      <a href="#/indicators/prairie_drought">Inspect the current drought observations →</a>
    </details>
    <div className="provenance">
      <a href={report}>Manitoba Agriculture · effects of the 2021 drought, Table 1 and sections on hay and AgriRecovery ↗</a>
      <button className="primary" onClick={()=>csvDownload("manitoba-cattle-2016-2022",[
        ["Year","Cattle inventory, thousands of head","Source"],
        ...inventories.map((value,i)=>[2016+i,value,report])
      ])}>Download inventories ↓</button>
    </div>
  </section>;
}

const specifications=["Minimal","Core","Extended"];
const results=[
  {name:"Horse mortality",n:176,data:[[-7.9,3.0],[-9.4,2.9],[-10.7,3.0]]},
  {name:"Goat offspring survival",n:195,data:[[6.8,5.2],[8.0,4.7],[11.8,5.0]]},
  {name:"Sheep offspring survival",n:200,data:[[-0.3,5.2],[0.3,4.5],[-3.9,4.7]]}
];
function downloadLivestock(){
  csvDownload("mongolia-assisted-herders-table-2",[
    ["Specification","Outcome","Difference in percentage points","Standard error","N","Source"],
    ...results.flatMap(r=>r.data.map(([b,se],i)=>[specifications[i],r.name,b,se,r.n,paper]))
  ]);
}
const fmt=(n:number)=>(n>0?"+":"")+n.toFixed(1);
export function Livestock() {
  const [index,setIndex]=useState(1);
  return <section className="livestock">
    <span className="kicker">Mongolia · winter of 2017–18 · matched comparison</span>
    <h2>Did earlier help protect livestock?</h2>
    <p>Herders received cash and animal care kits ahead of a severe winter (a <i>dzud</i>). Researchers compared recipients who said they received support by January 31, 2018 with similar recipients who said they received it later.</p>
    <p>With the study’s core adjustments, horse mortality was <b>9.4 percentage points lower</b> in the earlier group. The evidence for survival of young goats depended on which household characteristics the analysis accounted for. The estimates for sheep remained uncertain.</p>
    <figure className="effect-plot">
      <figcaption><b>How much does the adjustment matter?</b><p>Change the set of characteristics used to match households. Estimates show earlier minus later receipt, in percentage points. For mortality, a negative value favours earlier help. For survival, a positive value favours it.</p></figcaption>
      <div className="chips">{specifications.map((v,i)=><button key={v} className="chip" aria-pressed={index===i} onClick={()=>setIndex(i)}>{v} adjustments</button>)}</div>
      <div className="estimate-row scale" aria-hidden="true"><span/><div><span>−25</span><span>0</span><span>+25</span></div><span>Estimate [95% interval]</span></div>
      <div aria-live="polite">{results.map(r=>{
        const [b,se]=r.data[index],lo=b-1.96*se,hi=b+1.96*se;
        return <div className="estimate-row" key={r.name}>
          <span>{r.name}<small>{r.n} observations</small></span>
          <div className="estimate-axis" aria-hidden="true">
            <i style={{left:(50+2*lo)+"%",width:2*(hi-lo)+"%"}}/><b style={{left:(50+2*b)+"%"}}/>
          </div>
          <strong>{fmt(b)} <small>[{fmt(lo)}, {fmt(hi)}]</small></strong>
        </div>;
      })}</div>
      <p className="small">Lines show approximate 95% intervals computed from the published standard errors. The same households can contribute to several outcomes.</p>
    </figure>
    <p>Treat this as a lead, not a measured effect. The dates were self-reported months later and often differ from the project’s own distribution records. Only 42 households fall in the earlier group for the mortality comparison. The authors chose the January 31 cut-off partly because livestock deaths rose sharply after that point. Access to transport and other differences between households could affect both timing and losses, and matching can only allow for differences that were measured.</p>
    <p>A later randomized study in Mongolia found that cash paid before an extreme winter peaked raised herd size, herd investment and home consumption of livestock afterwards, but mainly for households with smaller herds (<a href="https://doi.org/10.1086/735534">Mogge, Roeckert and Kraehnert, 2025</a>). Who benefits matters as much as when. Neither study gives an effect for Prairie cattle; both suggest what a Canadian test should measure.</p>
    <div className="provenance"><a href={paper}>Gros et al. (2022) · Disasters, Table 2, specifications A–C ↗</a>
      <button className="primary" onClick={downloadLivestock}>Download livestock estimates ↓</button>
    </div>
  </section>;
}
