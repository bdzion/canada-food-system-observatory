import { useState } from "react";
import { useData } from "../lib/data";
import { dateTime } from "../lib/format";
import { href } from "../lib/router";
import type { Manifest, Source } from "../lib/types";

/* Path, label, section key, step number. The four steps keep their numbers so the
   menu reads in the same order as the pages: 1 system, 2 indicators, 3 threats, 4 timelines. */
const NAV: [string, string, string, string?][] = [
  ["/", "Overview", ""], ["/system", "The system", "system", "1"], ["/indicators", "The indicators", "indicators", "2"],
  ["/threats", "The threats", "threats", "3"], ["/timelines", "Possible timelines", "timelines", "4"],
  ["/compare", "Compare places", "compare"], ["/briefs", "This week", "briefs"], ["/about", "About the data", "about"],
];

export function Header({ section }: { section: string }) {
  const [open, setOpen] = useState(false);
  const { data: man, error } = useData<Manifest>("manifest.json");
  const { data: src, error: srcError } = useData<Source[]>("sources.json");
  const bad = src?.filter(s => s.health !== "ok").length;
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
    <header className="top" onKeyDown={e => { if (e.key === "Escape") { setOpen(false); document.getElementById("menu-btn")?.focus(); } }}>
      <div className="wrap topbar">
        <a className="brand" href="#/" onClick={() => setOpen(false)}>
          <img src={import.meta.env.BASE_URL + "logo.png"} width="56" height="56" alt="" />
          <div><b>Canada Food System Observatory</b>
            <span>Arrell Food Institute · University of Guelph</span></div>
        </a>
        <div className="edition">
          <span>{man ? "Release · " + dateTime(man.generated_at) : "Research prototype"}</span>
          <a href="#/about">{bad == null ? "Data and methods" : bad ? bad + " of " + src?.length + " feeds need review" : src?.length + " feeds within reporting windows"}</a>
        </div>
        <button type="button" className="menu-btn" id="menu-btn" aria-controls="nav" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
      <div className="navband">
        <nav id="nav" className={"wrap nav" + (open ? " expanded" : "")} aria-label="Main">
          {NAV.map(([p, l, k, n]) => <a key={p} href={href(p)} aria-current={section === k ? "page" : undefined}
            onClick={() => setOpen(false)}>{n && <span className="num" aria-hidden="true">{n}</span>}{n && <span className="sr">Step {n}: </span>}{l}</a>)}
        </nav>
      </div>
    </header>
    {(error || srcError) && <div role="alert" className="wrap notice warn">This release could not be verified. <button onClick={() => location.reload()}>Reload the data</button></div>}
  </>;
}

export function Footer() {
  const { data: man } = useData<Manifest>("manifest.json");
  return (
    <footer>
      <div className="wrap cols">
        <div>
          <p><b>About this site.</b> The Canada Food System Observatory brings together public data on Canada's food supply for research and planning. It is not a Government of Canada service and does not issue official warnings. Official data can arrive late or be revised. The what-if tests are simple illustrations, not forecasts.</p>
          <p>Developed at the Arrell Food Institute, University of Guelph. It builds on the <a href="https://bdzion.github.io/canada-food-stress-test/">Canada Food System Stress Test</a>. Send questions and corrections to <a href="mailto:mbodrudd@uoguelph.ca">mbodrudd@uoguelph.ca</a>.</p>
        </div>
        <div>
          <p><b>The site</b><br />
            {NAV.map(([p, l, , n]) => <span key={p}><a href={href(p)}>{n ? n + ". " : ""}{l}</a><br /></span>)}</p>
        </div>
        <div>
          <p><b>Get the data</b><br />
            <a href={`${import.meta.env.BASE_URL}data/feed.xml`}>Weekly brief by RSS</a><br />
            <a href="https://bdzion.github.io/global-food-system-observatory/">Global Observatory ↗</a><br />
            <a href={href("/about")}>Sources and methods</a></p>
          {man && <p className="small">Data update <span className="kbd">{man.release_id}</span></p>}
        </div>
      </div>
    </footer>
  );
}
