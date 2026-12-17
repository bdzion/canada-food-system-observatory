import { useEffect } from "react";
import { Footer, Header } from "./components/Layout";
import { useRoute } from "./lib/router";
import About from "./pages/About";
import { BriefDetail, BriefList } from "./pages/Briefs";
import Events from "./pages/Events";
import Exposure from "./pages/Exposure";
import Game from "./pages/Game";
import Validation from "./pages/Validation";
import ActionEvidence from "./pages/ActionEvidence";
import { ExposurePage, IndicatorDetail, IndicatorList } from "./pages/Indicators";
import Overview from "./pages/Overview";
import Compare from "./pages/Compare";
import System from "./pages/System";
import { ChainsPage, NowPage, RegisterPage, TestPage, TestsPage } from "./pages/Threats";
import Ongoing from "./pages/Ongoing";
import { BadYear, TimelinesPage } from "./pages/Timelines";

const TITLES: Record<string, string> = {
  "": "Overview", compare: "Compare places", system: "The system", indicators: "The indicators", threats: "The threats",
  timelines: "Possible timelines", briefs: "This week", about: "About the data",
};
// Addresses used by the first version of the site, kept working.
const OLD: Record<string, string> = { events: "/threats/warnings", exposure: "/threats/abroad", methods: "/about" };

export default function App() {
  const { path, query } = useRoute();
  const [sec, sub] = path;
  useEffect(() => { document.title = `${TITLES[sec || ""] || "Page"} · Canada Food System Observatory`; }, [sec]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [path.join("/"), sec === "timelines" && sub!=="validation" ? query.toString() : ""]);
  if (sec === "lab") {
    const to = !sub ? "/threats/tests" : sub === "year" ? "/timelines/bad-year" : sub === "game" ? "/timelines/game" : sub === "register" ? "/threats/all" : `/threats/${sub}`;
    location.replace("#" + to); return null;
  }
  if (sec && OLD[sec]) { location.replace("#" + OLD[sec] + (query.toString() ? "?" + query : "")); return null; }
  let page;
  switch (sec) {
    case undefined:
      // The day-by-day archive moved to the "This week" page.
      if (query.get("day")) { location.replace(`#/briefs?day=${query.get("day")}`); return null; }
      page = <Overview topic={query.get("topic")} />; break;
    case "compare": page = <Compare query={query} />; break;
    case "system": page = <System key={query.get("node") || ""} node={query.get("node") || undefined} />; break;
    case "indicators":
      page = !sub ? <ExposurePage /> : sub === "latest" ? <IndicatorList filter={query.get("check")} /> : <IndicatorDetail id={sub} product={query.get("product") || undefined} />;
      break;
    case "threats":
      page = !sub ? <NowPage /> : sub === "chains" ? <ChainsPage /> : sub === "tests" ? <TestsPage /> : sub === "all" ? <RegisterPage />
        : sub === "warnings" ? <Events key={query.toString()} query={query} /> : sub === "abroad" ? <Exposure /> : sub === "ongoing" ? <Ongoing />
        : <TestPage key={sub} k={sub} />;
      break;
    case "timelines":
      page = !sub ? <TimelinesPage /> : sub === "bad-year" ? <BadYear key={query.toString()} story={query.get("story") || undefined} /> : sub === "game" ? <Game key={query.toString()} query={query} />
        : sub === "validation" ? <Validation signal={query.get("signal")} /> : sub === "evidence" ? <ActionEvidence /> : <p>Page not found.</p>;
      break;
    case "briefs": page = sub ? <BriefDetail id={sub} /> : <BriefList key={query.get("day") || ""} day={query.get("day") || undefined} />; break;
    case "about": page = <About />; break;
    default: page = <p>Page not found. <a href="#/">Go to the overview</a>.</p>;
  }
  return (
    <>
      <Header section={sec || ""} />
      <main id="main" className="wrap" tabIndex={-1}>{page}</main>
      <Footer />
    </>
  );
}
