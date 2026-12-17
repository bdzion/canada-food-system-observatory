/* The main navigation already lists the four steps. Only repeat local links. */
import { TOUR, tourPage } from "../content/plain";
import { href } from "../lib/router";

function Rail({ id }: { id: string }) {
  const cur = tourPage(id);
  const pos = TOUR.findIndex((t) => t.id === id) + 1;
  const inStep = TOUR.filter((t) => t.step === cur.step);
  return (
    <div className="rail">
      {inStep.length > 1 && (
        <ol className="substeps" aria-label={`Pages in step ${cur.step}`}>
          {inStep.map((t) => (
            <li key={t.id} aria-current={t.id === id ? "page" : undefined}>
              <a href={href(t.path)}><span className="sn">{t.id}</span>{t.title}</a>
            </li>
          ))}
        </ol>
      )}
      <div className="progress" role="progressbar" aria-valuenow={pos} aria-valuemin={1} aria-valuemax={TOUR.length} aria-label={`Page ${pos} of ${TOUR.length}`}>
        <span style={{ width: `${(100 * pos) / TOUR.length}%` }} />
      </div>
    </div>
  );
}

export function StepHead({ id }: { id: string }) {
  const t = tourPage(id);
  const pos = TOUR.findIndex((x) => x.id === id) + 1;
  return (
    <div className="stephead">
      <Rail id={id} />
      <div className="eyebrow">Step {t.id} · page {pos} of {TOUR.length}</div>
      <h1>{t.title}</h1>
      <p className="lede">{t.q}</p>
    </div>
  );
}

export function StepFoot({ id }: { id: string }) {
  const i = TOUR.findIndex((t) => t.id === id);
  const prev = TOUR[i - 1], next = TOUR[i + 1];
  return (
    <nav className="stepfoot" aria-label="Previous and next pages">
      {prev ? <a href={href(prev.path)}>← {prev.id} {prev.title}</a> : <a href={href("/")}>← Overview</a>}
      {next ? <a className="btn" href={href(next.path)}>Next · {next.id} {next.title} →</a>
        : <a className="btn" href={href("/briefs")}>You have reached the end. See this week's update →</a>}
    </nav>
  );
}

/* For pages one level down (a single figure, a single test, warnings, disasters
 * abroad): the same rail, plus a link back to the page they belong to. */
export function Crumb({ parent, label }: { parent: string; label: string }) {
  const p = tourPage(parent);
  return (
    <div className="stephead">
      <Rail id={parent} />
      <p className="crumb small"><a href={href(p.path)}>← {p.id} {p.title}</a> <span aria-hidden="true">›</span> {label}</p>
    </div>
  );
}
