// The front page: what this site is, how it is organised, and where things stand
// today, in two figures. Everything else lives one click away, in numbered order.
import { Evidence } from "../components/Badges";
import { LIVE_NODE, STEPS, TOUR } from "../content/plain";
import { INDIC, NODES } from "../legacy/core.js";
import { useData } from "../lib/data";
import { dateTime } from "../lib/format";
import { href } from "../lib/router";
import type { Indicator, Situation } from "../lib/types";

export default function Overview() {
  const { data: s } = useData<Situation>("situation.json");
  const { data: indData } = useData<{ indicators: Indicator[] }>("indicators.json");
  const { data: ongoing } = useData<{ items: any[] }>("ongoing.json");
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Is Canada's food system ready for the next shock?</h1>
          <p className="lede">
            Droughts, animal diseases, strikes and trade disputes will keep happening. Whether one becomes a
            crisis depends on how much backup the food system has, and on how early people act.
          </p>
          <p>
            This site brings Canada's official food-system data together in one place and reads it in four
            steps, from how food moves to how a bad year could unfold.
          </p>
          <p><a className="btn big" href={href(TOUR[0].path)}>Start at step 1 →</a></p>
          <p><a href={href("/briefs")}>Or go straight to this week's update</a></p>
          <ul className="meta-list">
            <li>{TOUR.length} short pages, read in order</li>
            <li>Official data, updated four times a day</li>
            <li>A research tool, not an official warning service</li>
          </ul>
        </div>
        <Framework />
      </section>

      <section aria-labelledby="h-today" className="today">
        <div className="today-head">
          <h2 id="h-today">Today, along the food chain</h2>
          <span className="small muted">{s ? `Updated ${dateTime(s.generated_at)}` : "Loading…"}</span>
        </div>
        <p className="small muted" style={{ maxWidth: "80ch", marginTop: 0 }}>
          Each box is one link in the chain. It shows how exposed the link is (our rating, from page 2.1) and
          whether any of the official figures we follow there stand out today (page 2.2). Choose a box to open it.
        </p>
        {indData ? <ChainFigure inds={indData.indicators} ongoing={ongoing?.items || []} /> : <p className="muted">Loading…</p>}
        {s && <NowInOneLine s={s} />}
      </section>

      <p className="notice judge small" style={{ marginTop: 18 }}>
        No one checks the automatic updates before they are published, so treat them as a starting point for
        questions, not as advice. Only the responsible agency can issue a warning. Labels such as{" "}
        <Evidence cls="observation" /> and <Evidence cls="author_judgement" /> tell you what kind of information
        you are looking at. <a href={href("/about")}>About the data →</a>
      </p>
    </>
  );
}

/* How the site is organised: four numbered steps and the pages inside each.
 * Steps 2 and 3 are the ones the automatic updates refresh. */
function Framework() {
  return (
    <figure className="framework" aria-labelledby="fw-cap">
      <figcaption id="fw-cap"><b>How this site works</b></figcaption>
      <div className="fw-shocks"><b>Shocks:</b> extreme weather, plant and animal disease, conflict and trade disputes, failures of transport or computer systems, policy decisions</div>
      <div className="fw-body">
        <ol className="fw-steps">
          {STEPS.map((x) => (
            <li key={x.n}>
              <a className="fw-step" href={href(x.path)}>
                <span className="num">{x.n}</span>
                <span className="fw-t"><b>{x.title}</b><span>{x.q}</span></span>
              </a>
              {(x.n === 2 || x.n === 3) && <span className="fw-live">↻ Updated with new data four times a day</span>}
              <span className="fw-pages">
                {TOUR.filter((t) => t.step === x.n).map((t) => (
                  <a key={t.id} href={href(t.path)}><span className="sn">{t.id}</span>{t.title}</a>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="fw-out">→ What could be agreed before the next shock, and when to act</p>
    </figure>
  );
}

const MAIN = ["inputs", "farms", "transport", "processing", "stores"];
const RANK: Record<string, number> = { High: 3, Raised: 2 };

/* The food chain, with each link's exposure (team rating) and today's figures. */
function ChainFigure({ inds, ongoing }: { inds: Indicator[]; ongoing: any[] }) {
  const nodes = NODES as any[];
  const Box = ({ id }: { id: string }) => {
    const n = nodes.find((x) => x.id === id);
    const xs = inds.filter((i) => LIVE_NODE[i.id] === id);
    const look = xs.filter((i) => i.headline.screen?.worth_a_look);
    const late = xs.filter((i) => (i.headline as any).late_note);
    const weak = (INDIC as any[]).filter((i) => i.node === id);
    const lvl = weak.reduce((m: string, i: any) => ((RANK[i.level] || 0) > (RANK[m] || 0) ? i.level : m), "");
    return (
      <a className={`cbox${look.length ? " look" : ""}`} href={href(`/system?node=${id}`)}>
        <b>{n?.name || id}</b>
        <span className="row">Exposure: {lvl ? <span className={`lvl ${lvl}`}>{lvl === "High" ? "high" : "raised"}</span> : <span className="muted">not rated</span>}</span>
        <span className="row">
          {xs.length === 0 ? <span className="muted">No live figure yet</span>
            : look.length ? <span className="flag">◆ {look.length} of {xs.length} figures stand out</span>
            : <span className="ok">● {xs.length} figure{xs.length === 1 ? "" : "s"}, none stand out</span>}
        </span>
        {late.length > 0 && <span className="row late">{late.length} out of date</span>}
      </a>
    );
  };
  const og = ongoing[0];
  return (
    <figure className="chainfig2" aria-label="Diagram of Canada's food chain with today's status at each link">
      {og && (
        <a className="shockbox" href={href("/threats/ongoing")}>
          <span className="tag">Ongoing disruption · day {og.days}</span>
          <b>{og.title}</b>
          <span className="small">Reaches farm supplies through fertilizer and fuel prices. {og.live?.state === "still_showing" ? "Still showing in the shipping data." : "Check the latest data."}</span>
        </a>
      )}
      <div className="cmain">
        {MAIN.map((id, i) => (
          <div key={id} className="cstep">
            {i > 0 && <span className="carrow" aria-hidden="true">→</span>}
            <Box id={id} />
          </div>
        ))}
      </div>
      <div className="cbranches">
        <div className="cbranch exp"><span className="barrow" aria-hidden="true">↓ sold abroad: grain, oilseeds, meat</span><Box id="exports" /></div>
        <div className="cbranch imp"><span className="barrow" aria-hidden="true">↑ bought abroad: most fresh fruit, many vegetables</span><Box id="imports" /></div>
      </div>
    </figure>
  );
}

/* The state of the system in one line each, for a reader who has thirty seconds. */
function NowInOneLine({ s }: { s: Situation }) {
  const t = s.transmission;
  const look = s.counts?.worth_a_look ?? 0;
  const total = s.counts?.indicators ?? 0;
  const late = s.gaps?.length ?? 0;
  return (
    <ul className="nowline3">
      <li><span className="sn">2.2</span><span><b>{look} of {total}</b> official figures stand out today, meaning both our checks agree on them. <a href={href("/indicators/latest")}>See the figures →</a></span></li>
      {t && <li><span className="sn">3.2</span><span>
        {t.n_moving === 0
          ? <>None of the <b>{t.n_chains}</b> chains of knock-on effects shows signs of a shock moving along it.</>
          : <><b>{t.n_moving} of {t.n_chains}</b> chains of knock-on effects show signs of a shock moving along them{t.furthest[0]?.stage_label && <>; the furthest has reached “{t.furthest[0].stage_label.toLowerCase()}”</>}.</>}{" "}
        <a href={href("/threats/chains")}>See the chains →</a></span></li>}
      {late > 0 && <li><span className="sn">!</span><span><b>{late}</b> source{late === 1 ? " is" : "s are"} late or unavailable, so some figures are the last ones published. <a href={href("/briefs")}>Which ones →</a></span></li>}
    </ul>
  );
}
