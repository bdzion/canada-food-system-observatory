import { useState } from "react";
import { Manitoba, Livestock } from "../components/LivestockEvidence";
import { StepFoot, StepHead } from "../components/Steps";
import { csvDownload, rate } from "../lib/evaluation";

const floodPaper="https://bfi.uchicago.edu/wp-content/uploads/2025/11/BFI_WP_2025-140.pdf";
const droughtPaper="https://hdl.handle.net/10986/43301";
const recovery="https://agriculture.canada.ca/en/department/transparency/audits-evaluations/evaluation-agrirecovery";
const canada:[number,number,string][]=[
  [19,27,"active initiatives were announced within 120 days of an assessment request."],
  [14,21,"completed initiatives issued 75% of payments within 300 days of starting the assessment."],
  [20,21,"completed initiatives reported that at least 70% of participants considered the payment important to recovery. One initiative had no survey data."],
];

// Each row is [estimate, standard error, observations in the published regression].
// Table A11 columns 1/4/7, acceptable food consumption. Convert proportions to pp.
// Table 2 columns 1–4, early short relative to traditional. Retain FCS points.
type Estimate = [number,number,number];
const effects:Record<string,Estimate[]> = {
  "Both countries":[[4.2,1.4,6933],[0.5,1.5,7126],[0.2,1.0,6893]],
  Nepal:[[8.3,2.5,2212],[-0.9,2.7,2365],[1.4,2.5,2408]],
  Bangladesh:[[2.2,1.7,4721],[1.2,1.8,4761],[0,1.1,4485]],
  Niger:[[1.85,0.51,3918],[-1.17,0.52,4071],[-0.41,0.54,4080],[0.22,0.60,4131]],
};
const rounds=["Before later payment","After both groups were paid","Final follow-up"];
const seasons=["Before lean season","During lean season","After lean season","Final follow-up"];
const interval=([b,se]:Estimate)=>[b-1.96*se,b+1.96*se];
function download() {
  csvDownload("early-action-studies-2025",[
    ["Study","Series","Round","Unit","Estimate","Standard error","Approximate lower 95%","Approximate upper 95%","Regression N","Source"],
    ...Object.entries(effects).flatMap(([key,rows])=>rows.map((row,i)=>{
      const niger=key==="Niger";
      return [niger?"Pople et al. Table 2":"Christian et al. Table A11",key,(niger?seasons:rounds)[i],
        niger?"FCS points":"percentage points",row[0],row[1],...interval(row).map(v=>v.toFixed(4)),row[2],niger?droughtPaper:floodPaper];
    }))
  ]);
}

function EffectPlot({group}:{group:string}) {
  const niger=group==="Niger", bound=niger?3:15, units=niger?"score points":"percentage points";
  const pct=(v:number)=>(50+50*v/bound)+"%";
  const num=(v:number)=>(v>0?"+":"")+v.toFixed(niger?2:1);
  return <figure className="effect-plot">
    <figcaption><b>{group} · {niger?"Food Consumption Score":"Households with an acceptable Food Consumption Score"}</b>
      <p>Earlier group minus later group, in {units}. Dots show estimated differences. Lines show approximate 95% confidence intervals.</p>
    </figcaption>
    <div className="estimate-row scale" aria-hidden="true"><span/><div><span>−{bound}</span><span>0</span><span>+{bound}</span></div><span>Estimate [95% interval]</span></div>
    {effects[group].map((row,i)=>{
      const [b,,n]=row,[low,high]=interval(row);
      return <div className="estimate-row" key={i}>
        <span>{(niger?seasons:rounds)[i]}<small>{n.toLocaleString("en-CA")} observations</small></span>
        <div className="estimate-axis" aria-hidden="true">
          <i style={{left:pct(low),width:(high-low)*50/bound+"%"}}/><b style={{left:pct(b)}}/>
        </div>
        <strong>{num(b)} <small>[{num(low)}, {num(high)}]</small></strong>
      </div>;
    })}
    <p className="small">Values above zero favour earlier payment. If an interval crosses zero, the data also fit no difference. Counts refer to each regression. The same households can appear in successive rounds.</p>
  </figure>;
}

export default function ActionEvidence() {
  const [group,pick]=useState("Both countries");
  const niger=group==="Niger";
  return <><StepHead id="4.5"/>
    <div className="action-evidence">
      <p className="context">A warning has value only if someone can still act on it, and if acting earlier actually helps. This page gathers the best evidence we found on the second question: Canadian records of how fast disaster help arrives, and studies abroad that compared earlier and later help.</p>
      <div className="evidence-summary">
        <span className="kicker">What the evidence shows so far</span>
        <ol>
          <li><b>Earlier cash helped in the short term.</b> In randomized trials after floods in Nepal and Bangladesh and during a drought in Niger, more households paid early reached an acceptable diet before the later group was paid. The pooled flood result and the Niger result are clear; the Bangladesh result alone is uncertain.</li>
          <li><b>The gap closed once everyone was paid.</b> In later surveys the differences in food consumption mostly disappeared. The flood study’s authors still see an overall gain, because early recipients were better off sooner and no worse afterwards. In Niger, food consumption favoured the later group during the lean season itself.</li>
          <li><b>Canada has delivery records, not impact tests.</b> AgriRecovery tracks how fast help is announced and paid, and asks recipients whether it helped. No study has compared Canadian producers who received help earlier with similar producers who received it later.</li>
        </ol>
        <p className="small">The first two points are findings of the studies below. The third describes the gap we found; it does not mean earlier help has no value in Canada.</p>
      </div>
      <div className="chips evidence-index">{["Canadian support","Manitoba drought","Cash transfers","Livestock protection","Testing this in Canada"].map((label,i)=>
        <button className="chip" key={label} onClick={()=>{const heading=document.querySelectorAll<HTMLElement>(".action-evidence>section>h2")[i];heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:"start"});}}>{label}</button>)}</div>
      <section className="canadian-evidence">
        <span className="kicker">Canada · program evaluation · 2015–16 to 2021–22</span>
        <h2>How quickly could producers count on disaster assistance?</h2>
        <p>AgriRecovery helps producers cover extraordinary costs after a disaster, such as buying feed during drought. Announcing support and paying claims are different milestones.</p>
        <div className="delivery">{canada.map(([a,b,description])=><div key={a}>
          <strong>{a} of {b}</strong><div aria-hidden="true"><i style={{width:rate(a,b)}}/></div><span>{description}</span>
        </div>)}</div>
        <p>These are counts of initiatives, not producers. The 120-day figure is measured against the program’s own target. The recovery measure comes from participants’ own survey answers, which the evaluation notes tend to lean positive. With no comparison between producers paid earlier and later, the evaluation cannot tell us how much faster payment would have saved.</p>
        <a className="small" href={recovery}>Agriculture and Agri-Food Canada · Evaluation of AgriRecovery, sections on timeliness and recovery ↗</a>
      </section>
      <Manitoba/>
      <section className="trials">
        <span className="kicker">Evidence from randomized trials</span>
        <h2>When did earlier payments improve food consumption?</h2>
        <p>In these trials, researchers chose at random which villages or households were paid earlier and which later, so the two groups were alike apart from timing. Choose a study to see how the difference changed over the follow-up surveys.</p>
        <div className="chips study-picker">{Object.keys(effects).map(k=>
          <button key={k} className="chip" aria-pressed={k===group} onClick={()=>pick(k)}>{k==="Both countries"?"Floods · pooled":k==="Niger"?"Drought · Niger":k}</button>)}</div>
        <div aria-live="polite" className="study-finding">
          {niger ? <>
            <h3>In Niger, the advantage changed hands during the lean season.</h3>
            <p>Families receiving large early transfers scored 1.85 points higher before the lean season, when food stocks run low. During the lean season the traditional payment group scored 1.17 points higher. The two later comparisons were less conclusive.</p>
          </> : <>
            <h3>{group==="Both countries"?"The clearest difference appeared before the later payment.":group==="Nepal"?"Nepal had the larger short-term estimate.":"In Bangladesh the short-term estimate was less precise."}</h3>
            <p>In the first survey, the share meeting the acceptable food consumption threshold was {effects[group][0][0]} percentage points higher with earlier cash. {group==="Bangladesh"?"The interval included zero in every round.":"After both groups received cash, the estimates were consistent with no difference."}</p>
          </>}
        </div>
        <EffectPlot group={group}/>
        {niger ? <p>The Niger drought study compares the “early short” payment schedule with the usual lean-season schedule. It reports changes in the Food Consumption Score itself, which reflects dietary diversity and frequency. A score point cannot be compared directly with a percentage point in the flood study.</p> :
          <p>Villages were randomly assigned to equal-value transfers within each country. In Nepal in 2022, early payments began a few days after peak flooding. In Bangladesh in 2024 they came two days before the peak. The comparison groups received cash about six weeks and one month after the peaks, respectively.</p>}
        <div className="provenance"><a href={niger?droughtPaper:floodPaper}>{niger?"Pople et al. (2025) · World Bank Working Paper 11138, Table 2 ↗":"Christian et al. (2025) · Fast Action for Floods, Table A11 ↗"}</a>
          <button className="primary" onClick={download}>Download trial estimates ↓</button></div>
        <details className="method-note"><summary>How to interpret the estimates</summary>
          <p>These are selected working papers with explicit timing comparisons. The first flood survey preceded the later payment. The final follow-up came six months after that payment in Nepal and about six weeks after it in Bangladesh. The pooled results are the study’s inverse-variance weighted estimates.</p>
          <p>We reconstructed intervals as the estimate plus or minus 1.96 times the published standard error. Rounding can affect the limits. The intervals are pointwise and do not adjust for multiple comparisons. The download includes all reported regression sample sizes for the displayed estimates, including other study arms where applicable.</p>
          <p>The study tables are transcribed from the linked publications. They are reviewed separately from the automatic Canadian data updates. We have not re-estimated the studies using household records.</p>
        </details>
      </section>
      <Livestock/>
      <section>
        <span className="kicker">Applying the evidence in Canada</span>
        <h2>Would booking feed earlier keep more cattle on farms?</h2>
        <p>A Canadian test is feasible. For each farm it would record the drought warning, the date of a feed order, the delivery date and how many days of feed remained. It would then compare similar farms offered support at different times, allowing for their starting stocks, herd size, transport access and drought severity.</p>
        <p>The test should follow emergency cattle sales, feed costs and herd rebuilding into the next season. It should also count feed bookings left unused in years when rain returns, because that is the cost of a false alarm.</p>
        <p>Much of the record already exists. AgriRecovery programs log application and payment dates, and provinces track cattle inventories. In our view, linking the two, with consent and for one drought, would be a practical first step for federal and provincial agriculture departments.</p>
        <p>Until then, no study here gives a Canadian dollar return for the seven scenarios. The modelled costs on pages 4.2 and 4.3 depend on the assumptions you choose.</p>
        <div className="decision-links"><a className="primary" href="#/timelines/game?case=drought">Try the Prairie drought →</a><a href="#/timelines/validation">Examine warning performance →</a></div>
      </section>
    </div>
    <StepFoot id="4.5"/>
  </>;
}
