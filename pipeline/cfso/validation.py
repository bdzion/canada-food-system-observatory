"""Reference-period replays of three indicator lines against later, distinct Canadian outcomes.

These are revised histories. A signal sees only its own prefix. The evaluation joins
the outcomes afterwards, never substituting a zero for an unavailable period.
"""
from datetime import date
from statistics import median

from . import panels, screening
from .core import config, reference_state


def shift(t, months):
    v = int(t[:4]) * 12 + int(t[5:7]) - 1 + months
    return f"{v // 12:04d}-{v % 12 + 1:02d}-01"


def values(series):
    return {p["t"][:10]: p["v"] for p in series.get("points", []) if p.get("v") is not None}


def shipments(extract):
    # A defined basket rather than an extrapolation to all grain exports.
    grains = ("Wheat", "Amber Durum", "Canola", "Barley")
    groups = {g["label"]: g["periods"] for g in extract.get("groups", [])}
    common = set.intersection(*(set(groups.get(k, {})) for k in grains))
    return {t + "-01": round(sum(cell[0] for k in grains for cell in groups[k][t].values()), 6)
            for t in common if all(groups[k][t] for k in grains)}


def comparison(outcome, t, years):
    past = [outcome.get(shift(t, -12*k)) for k in range(1, years + 1)]
    if outcome.get(t) is None or None in past:
        return None
    base = median(past)
    if base <= 0:
        return None
    return (base, 100 * (outcome[t] / base - 1))


def replay(key, indicator, signal, outcome, horizon, sources, today):
    down = key == "rail"
    annual_refs = 5 if down else 1
    span = 3 if key == "inputs" else 1
    cfg = config()
    past_count = cfg["baseline"]["years"]
    history, rows = [], []
    now = today.replace(day=1).isoformat()
    omitted = {"baseline": 0, "target": 0, "pending": 0}
    for at, value in sorted(signal.items()):
        if at >= now:
            continue
        history.append({"t": at, "v": value})
        # Quarter start to quarter start, one comparison per Canadian observation.
        if span == 3 and at[5:7] not in ("01", "04", "07", "10"):
            continue
        ref = [signal.get(shift(at, -12*y)) for y in range(1, past_count+1)]
        if None in ref:
            omitted["baseline"] += 1
            continue
        state = reference_state(value, ref, past_count)
        verdict, pace = screening.screen_series(indicator, history, "monthly", state)
        if pace.get("state") != "screened":
            omitted["baseline"] += 1
            continue
        t = shift(at, horizon)
        if shift(t, span) > now or t > max(outcome, default=""):
            omitted["pending"] += 1
            continue
        result = comparison(outcome, t, annual_refs)
        if result is None:
            omitted["target"] += 1
            continue
        base, change = result
        prior = comparison(outcome, shift(t, -12), annual_refs)
        rows.append({
            "at": at[:7], "target": t[:7], "reading": value, "low": min(ref), "high": max(ref),
            "score": screening.combined_pace(pace["components"], pace["thresholds"]["gamma"]),
            "basis": pace["basis"],
            "level": verdict["level_fired"] and state["direction"] == ("below" if down else "above"),
            "pace": verdict["pace_fired"] and pace["band"] == ("well_below" if down else "well_above"),
            "observed": outcome[t], "reference": base, "change": round(change, 8),
            "prior": round(prior[1], 8) if prior else None,
        })
    return {"key": key, "indicator": indicator, "sources": sources, "horizon": horizon,
            "down": down, "span": span, "rows": rows, "omitted": omitted,
            "lastSignal": max(signal, default="")[:7], "lastOutcome": max(outcome, default="")[:7]}


def build(extracts, today: date):
    indices = extracts.get("GL-04", {}).get("indices", {})
    cpi = extracts.get("CA-04", {}).get("cpi", {})
    groups = extracts.get("CA-08", {}).get("groups", {})
    farm = groups.get("farm_inputs", {}).get("series", {})
    rail = groups.get("rail", {}).get("series", {})
    keys = ["wheat", "grains", "canola"]
    months = panels._avg_line(rail, keys, "Grain and canola", "grain") if all(k in rail for k in keys) else {}
    volume = {at: round(v*3) for at, v in values(months).items()}
    spec = config()["screening"]
    return {
        "method": 1, "high": spec["pace"]["high"], "weight": spec["pace"]["gamma"],
        "years": config()["baseline"]["years"],
        "cases": [
            replay("food", "world_prices", values(indices.get("food", {})), values(cpi.get("food_stores", {})),
                   3, ["GL-04", "CA-04"], today),
            replay("inputs", "world_fertilizer", values(indices.get("fertilizers", {})),
                   values(farm.get("fertilizer", {})), 3, ["GL-04", "CA-08"], today),
            replay("rail", "rail_freight", volume, shipments(extracts.get("CA-16", {})),
                   4, ["CA-08", "CA-16"], today),
        ],
    }
