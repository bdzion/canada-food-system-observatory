"""Canadian Grain Commission: Grain Statistics Weekly.

One CSV per crop year (1 August to 31 July). We aggregate four weekly
measures, in thousand tonnes, summed over all grains:

- stocks_total:   commercial stocks (Summary worksheet), all locations
- stocks_primary: stocks in Prairie primary (country) elevators
- stocks_ports:   stocks in port terminal elevators
- exports_week:   exports from licensed terminal elevators in the week
                  (the "Terminal Exports" worksheet). This is narrower than
                  the "Exports" line of the Commission's weekly summary, which
                  also counts exports direct from primary elevators, producer
                  cars and containers. Week 18 of 2026-27: 1,153.6 kt here,
                  about 1,191 kt in the summary. Do not treat them as the same.
- deliveries_week: producer deliveries into primary elevators in the week

Where the files are. In autumn 2026 the Commission moved its statistics to
canada.ca. The old grainscanada.gc.ca file for 2026-27 kept answering but
stopped at week 9 (4 October), so a hard-coded address went stale without
any error. We therefore read the current file links from the Commission's
page on every run, fall back to the known canada.ca file names, and compare
the newest week in the file with the newest week the page lists: if the page
is ahead, the source is reported as late instead of silently up to date.

Grain week n of one crop year is compared with week n of earlier crop years,
which keeps harvest timing aligned. Earlier crop years do not change, so they
are downloaded once and kept in the extract.
"""
from __future__ import annotations

import csv
import io
import re
from collections import defaultdict
from datetime import date

from ..core import SourceError, config, crop_year_of, fetch, iso, parse_date, registry, utc_now

ID = "CA-05"
PARSER_VERSION = 3  # bump when parsing or the file location changes, so cached years are re-read
DAM = "https://www.canada.ca/content/dam/cgc-ccg/documents/statistiques-statistics/grain-statistics-weekly/"
# Both naming patterns in use on canada.ca, newest first.
NAMES = ("grain-stats-weekly-{cy}.csv", "grain-statistics-weekly-{cy}.csv")
CSV_LINK = re.compile(r'href="([^"]*/(\d{4})-(\d{4})/[^"/]+\.csv)"', re.I)
WEEK_ROW = re.compile(r"<td>\s*Week\s+\d+[^<]*</td>.*?<td>\s*(\d{4}-\d{2}-\d{2})\s*</td>", re.S | re.I)
PORTS = {"Vancouver", "Prince Rupert", "Churchill", "Thunder Bay", "Bay & Lakes", "St. Lawrence"}

# Older files use snake_case headers; newer ones use title case. Normalise both.
HEADER = {
    "crop year": "crop_year", "crop_year": "crop_year",
    "grain week": "week", "grain_week": "week",
    "week ending date": "week_end", "week_ending_date": "week_end",
    "worksheet": "worksheet", "metric": "metric", "period": "period",
    "grain": "grain", "grade": "grade", "region": "region", "ktonnes": "kt",
}


def _num(s: str) -> float | None:
    s = (s or "").strip().replace(",", "")
    if s in ("", "-", "--"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def parse_crop_year(text: str) -> dict:
    """Aggregate one crop-year CSV into weekly measures."""
    rd = csv.DictReader(io.StringIO(text))
    rd.fieldnames = [HEADER.get(h.strip().lower(), h.strip().lower()) for h in rd.fieldnames or []]
    need = {"week", "week_end", "worksheet", "metric", "period", "region", "kt"}
    if not need.issubset(rd.fieldnames):
        raise SourceError(f"CGC CSV missing columns: {need - set(rd.fieldnames)}")
    weeks: dict[int, dict] = defaultdict(lambda: defaultdict(float))
    seen: dict[int, set] = defaultdict(set)
    ends: dict[int, str] = {}
    for r in rd:
        if r["period"] != "Current Week":
            continue
        try:
            w = int(r["week"])
        except ValueError:
            continue
        v = _num(r["kt"])
        if v is None:
            continue
        d = parse_date(r["week_end"])
        if d:
            ends[w] = d.isoformat()
        ws, m, reg = r["worksheet"], r["metric"], r["region"]
        if ws == "Summary" and m in ("Stocks", "Commercial Stocks"):  # renamed in 2025-26
            weeks[w]["stocks_total"] += v
            seen[w].add("stocks_total")
            if reg == "Primary Elevators":
                weeks[w]["stocks_primary"] += v
                seen[w].add("stocks_primary")
            elif reg in PORTS:
                weeks[w]["stocks_ports"] += v
                seen[w].add("stocks_ports")
        elif ws == "Terminal Exports" and m == "Exports":
            weeks[w]["exports_week"] += v
            seen[w].add("exports_week")
        elif ws == "Primary" and m == "Deliveries":
            weeks[w]["deliveries_week"] += v
            seen[w].add("deliveries_week")
    out = {}
    for w in sorted(weeks):
        # A measure absent from a week's file stays missing; it is not zero.
        out[str(w)] = {"week_end": ends.get(w), **{k: round(weeks[w][k], 1) for k in seen[w]}}
    return out


def discover(html: str) -> tuple[dict[str, str], str | None]:
    """Read the crop-year CSV links and the newest listed week from the Commission's page."""
    links = {}
    for href, a, b in CSV_LINK.findall(html):
        url = href if href.startswith("http") else "https://www.canada.ca" + href
        links[f"{a}-{b}"] = url
    weeks = [d for d in WEEK_ROW.findall(html) if d <= date.today().isoformat()]
    return links, (max(weeks) if weeks else None)


def _candidates(crop_year: str, links: dict[str, str]) -> list[str]:
    out = [links[crop_year]] if crop_year in links else []
    out += [DAM + f"{crop_year}/" + n.format(cy=crop_year) for n in NAMES]
    return list(dict.fromkeys(out))


def _get(crop_year: str, links: dict[str, str]) -> tuple[dict, str]:
    last = None
    for url in _candidates(crop_year, links):
        try:
            text = fetch(url, timeout=240, attempts=2).decode("utf-8-sig", errors="replace")
            return parse_crop_year(text), url
        except SourceError as e:
            last = e
    raise last or SourceError(f"no file found for crop year {crop_year}")


def run(previous: dict | None = None) -> dict:
    n = config()["cgc"]["history_crop_years"]
    today = utc_now().date()
    current = crop_year_of(today)
    y0 = int(current[:4])
    try:
        links, page_latest = discover(fetch(registry()[ID]["documentation_url"], timeout=120).decode("utf-8", "replace"))
    except SourceError:
        links, page_latest = {}, None  # the page is down: try the known file names
    cur, used = _get(current, links)
    years = {current: cur}
    files = {current: used}
    if not years[current]:
        # Early August: the new crop year may not have a file yet. Fall back one year.
        raise SourceError(f"no weeks published yet for {current}")
    prev = previous or {}
    prev_hist = prev.get("crop_years", {}) if prev.get("parser_version") == PARSER_VERSION else {}
    for k in range(1, n + 1):
        cy = f"{y0 - k}-{y0 - k + 1}"
        cached = prev_hist.get(cy)
        # Re-download the most recent completed year once more in case of late revisions.
        if cached and k > 1:
            years[cy] = cached
            continue
        try:
            years[cy], files[cy] = _get(cy, links)
        except SourceError:
            if cached:
                years[cy] = cached
            # A missing history year reduces the comparison sample; it is reported as n_years.
    latest_week = max(int(w) for w in years[current])
    obs_end = years[current][str(latest_week)]["week_end"]
    # If the Commission's page lists a newer week than its data file, the file is behind.
    behind = (date.fromisoformat(page_latest) - date.fromisoformat(obs_end)).days if page_latest and obs_end else 0
    return {
        "source_id": ID,
        "retrieved_at": iso(utc_now()),
        "observation_end": obs_end,
        "parser_version": PARSER_VERSION,
        "files": files,
        "page_latest_week_end": page_latest,
        "behind_publisher_days": max(behind, 0),
        "current_crop_year": current,
        "latest_week": latest_week,
        "crop_years": years,
    }
