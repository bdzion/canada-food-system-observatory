import { STAGES } from "../content/plain";

/* A short key to the three warning stages, shown wherever the pages compare
   acting early with waiting. */
export function StageKey() {
  return <dl className="stage-key" aria-label="Warning stages">
    {STAGES.map(([name, text], i) => <div key={name}><dt><span aria-hidden="true">{i + 1}</span>{name}</dt><dd>{text}</dd></div>)}
  </dl>;
}
