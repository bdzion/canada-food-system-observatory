import { useEffect, useMemo } from "react";
import { Evidence } from "../components/Badges";
import { DATA, useData } from "../lib/data";
import type { EventItem, Situation } from "../lib/types";
import { isNew, lastVisit, remember } from "../lib/visit";
import { longDate, dateTime } from "../lib/format";
import { href } from "../lib/router";
import { TEST_TITLE } from "../content/plain";

/* "This week": the latest summary, the questions it raises, the what-if of the
 * week, what changed since the previous update, gaps, and the weekly briefs.
 * Moved here from the overview so that page can stay short. */
export function BriefList({ day }: { day?: string }) {
  const { data, error } = useData<{ briefs: any[] }>("briefs/index.json");
  const { data: current, error: currentError } = useData<Situation>("situation.json");
  const { data: events } = useData<{ items: EventItem[] }>("events.json");
  const { data: archive } = useData<{ days: string[] }>("archive/index.json");
  const {data: saved, error: pastError} = useData<{situation: Situation}>(
    day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? "archive/" + day + ".json" : null
  );
  const visit = lastVisit();
  const newEvents = useMemo(() => (events && visit ? events.items.filter((e) => isNew(e.id)) : []), [events, visit]);
  useEffect(() => {
    if (current && events && !day) remember(current.release_id, events.items.map((e) => e.id));
  }, [current, events, day]);
  const s = day ? saved?.situation : current;
  if (day && (pastError || (archive && !archive.days.includes(day))))
    return <p role="alert">No archived release was found for that day. <a href="#/briefs">Return to the latest brief</a></p>;
  if (!day && currentError) return <p role="alert">The latest release could not be verified. <button onClick={()=>location.reload()}>Reload data</button></p>;
  return (
    <>
      <div className="eyebrow">This week</div>
      <h1>{day ? `The situation on ${longDate(day)}` : "This week's update"}</h1>
      <p className="lede">The latest summary of the figures, the questions it raises, and a what-if to try. It is written automatically from official data four times a day and is not reviewed by an analyst.</p>
      <nav className="small" aria-label="On this page" style={{ margin: "0 0 12px" }}>On this page: <a href="#w-sum" onClick={jump("w-sum")}>1 Summary</a> · <a href="#w-q" onClick={jump("w-q")}>2 Questions</a> · <a href="#w-new" onClick={jump("w-new")}>3 What changed</a> · <a href="#w-briefs" onClick={jump("w-briefs")}>4 Weekly briefs</a></nav>

      <section className="panel" id="w-sum">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "baseline" }}>
          <h2 style={{ margin: 0 }}>1. Summary</h2>
          <span className="small muted">Updated {s ? dateTime(s.generated_at) : "…"}</span>
        </div>
        {!s ? <p className="muted">Loading…</p> : (
          <ul className="brief5" style={{ marginTop: 10 }}>
            {s.headline.map((h, i) => <li key={i}><span className="theme">{h.theme}</span><span>{h.text} <a href={href(h.link.replace("/exposure", "/threats/abroad"))} className="small">See the data →</a></span></li>)}
          </ul>
        )}
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", marginTop: 10, fontSize: ".9rem" }}>
          {!day && (visit ? <a href={href("/threats/warnings?new=1")} className="pill new">{newEvents.length} new item{newEvents.length === 1 ? "" : "s"} since your last visit</a> : <span className="pill">New items will be marked on your next visit.</span>)}
          <label>See an earlier day:{" "}
            <select value={day || ""} onChange={(e) => { location.hash = e.target.value ? `#/briefs?day=${e.target.value}` : "#/briefs"; }}>
              <option value="">Latest release</option>
              {(archive?.days || []).slice().reverse().map((d) => <option key={d} value={d}>{longDate(d)}</option>)}
            </select>
          </label>
        </div>
        {day && <div className="notice info">You are looking at the summary as it was recorded on {longDate(day)}. <a href={href("/briefs")}>Back to today</a>.</div>}
      </section>

      {s && (
        <div className="grid2" id="w-q">
          <section className="panel">
            <h2>2. Questions to ask</h2>
            <p className="small muted">Prompted by the latest figures. They are questions, not advice.</p>
            <ul className="qlist">{s.questions.map((q, i) => <li key={i}>{q.text}{q.scenario && <> <a href={href(`/threats/${q.scenario}`)}>Try the what-if →</a></>}</li>)}</ul>
          </section>
          <section className="sow">
            <div className="eyebrow" style={{ color: "#c9d6ee" }}>The what-if of the week</div>
            <h2>What if {(TEST_TITLE[s.scenario_of_week.id] || s.scenario_of_week.title).replace(/^./, (c) => c.toLowerCase())}?</h2>
            <p>We chose this one because {s.scenario_of_week.reason}. Move the settings and see how much acting early could save compared with waiting.</p>
            <a className="btn" href={href(`/threats/${s.scenario_of_week.id}`)}>Try it</a>
            <p className="small" style={{ marginTop: 12, opacity: 0.85 }}>A simple illustration with every assumption listed. Not a forecast.</p>
          </section>
        </div>
      )}

      {s && (
        <section className="panel" id="w-new">
          <h2>3. What changed, and what is missing</h2>
          <div className="grid2">
            <div>
              <h3>New since the previous update</h3>
              {s.changes.length ? <ul className="changes">{s.changes.map((c, i) => <li key={i}><a href={href(c.link)}>{c.text}</a></li>)}</ul> : <p className="empty">Nothing new since the previous update.</p>}
            </div>
            <div>
              <h3>Gaps in the data</h3>
              {s.gaps.length ? <ul className="changes">{s.gaps.map((g, i) => <li key={i}><span className="dot stale" />{g.text}</li>)}</ul> : <p className="empty">All feeds were within their review intervals when this release was built.</p>}
            </div>
          </div>
        </section>
      )}

      <section id="w-briefs" style={{ marginTop: 18 }}>
        <h2>4. Weekly briefs</h2>
        <p className="small muted">Every Monday the site writes a one-page summary of the week just ended. A brief is never changed after it is published, so you can see what was known at the time.</p>
        <p><a className="btn ghost" href={`${DATA}feed.xml`}>Get new briefs by RSS (a news-reader feed)</a></p>
        {error && <p className="empty">No briefs yet. The first appears on the Monday after the site starts.</p>}
        {(data?.briefs || []).map((b) => (
          <a key={b.id} className="card" href={href(`/briefs/${b.id}`)}>
            <div className="meta"><span className="pill">{b.id}</span><span>{longDate(b.week_start)} to {longDate(b.week_end)}</span></div>
            <p>{b.lead}</p>
          </a>
        ))}
      </section>
    </>
  );
}

const jump = (id: string) => (e: { preventDefault: () => void }) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

export function BriefDetail({ id }: { id: string }) {
  const { data: b, error } = useData<any>(`briefs/${id}.json`);
  if (error) return <p>That brief could not be found. <a href={href("/briefs")}>All briefs</a></p>;
  if (!b) return <p className="muted">Loading…</p>;
  return (
    <article className="brief-doc">
      <p className="small noprint"><a href={href("/briefs")}>← All briefs</a> · <a href={`${DATA}briefs/${id}.md`}>Plain-text version</a> · <button className="chip" onClick={() => window.print()}>Print or save as PDF</button></p>
      <div className="eyebrow">Weekly brief · {b.id}</div>
      <h1>Week of {longDate(b.week_start)} to {longDate(b.week_end)}</h1>
      <p className="small muted">Prepared {dateTime(b.prepared_at)} (data update {b.release_id}).</p>
      <div className="notice">{b.status}</div>
      <h2>Summary</h2>
      <ul>{b.overview.map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
      <h2>New this week</h2>
      {b.changed.length ? b.changed.map((c: any) => (
        <div key={c.theme}><h3>{c.theme}: {c.count}</h3><ul>{c.items.map((i: any) => <li key={i.id}><a href={i.url}>{i.title}</a> <span className="muted small">({longDate(i.date)})</span></li>)}</ul></div>
      )) : <p>No new government notices were recorded this week.</p>}
      <h2>Latest readings</h2>
      <p className="small muted">Each line gives the period its data cover, which can be earlier than the week of the brief.</p>
      <ul>{b.conditions.map((c: any) => <li key={c.id}><b>{c.title}.</b> {c.text} <span className="small muted">Period: {c.period}.</span></li>)}</ul>
      <h2>Disasters abroad in countries that supply Canada</h2>
      {b.global.length ? <ul>{b.global.map((g: any, i: number) => <li key={i}><Evidence cls="supplier_link" /> <a href={g.url}>{g.title}</a>: {g.text.replace("Specific impact unknown.", "We do not yet know whether this disaster affects that supply.")}</li>)}</ul> : <p>None this week.</p>}
      <h2>Gaps in the data</h2>
      {b.gaps.length ? <ul>{b.gaps.map((g: string) => <li key={g}>{g}</li>)}</ul> : <p>No source issue was recorded for this brief.</p>}
      <h2>Questions to ask</h2>
      <ul>{b.questions.map((q: string) => <li key={q}>{q}</li>)}</ul>
      <h2>A what-if to try</h2>
      <p><a href={href(`/threats/${b.stress_test.id}`)}>{TEST_TITLE[b.stress_test.id] || b.stress_test.title}</a>. We chose it because {b.stress_test.reason}. It is a simple illustration, not a forecast.</p>
      <h2>Sources</h2>
      <ul className="small">{b.sources.map((s: any) => <li key={s.id}><a href={s.url}>{s.provider}, {s.dataset}</a> (data to {longDate(s.observation_end)})</li>)}</ul>
    </article>
  );
}
