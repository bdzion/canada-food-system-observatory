from datetime import date

from cfso.validation import build, comparison, replay, shift, shipments

NOW = date(2026, 12, 16)


def series(n):
    return {shift("2014-01-01", i): 100 + (i * i % 23) for i in range(n)}


def test_no_future_observations_enter_signal_or_revise_earlier_rows():
    def food(x, y):
        return replay("food", "world_prices", x, y, 3, [], NOW)["rows"]
    short = food(series(89), series(100))
    longer = food(series(100), series(110))
    assert short and short == longer[:len(short)]
    target = short[-1]["target"] + "-01"
    altered = food(series(89), {**series(100), target: 400})[-1]
    assert altered["change"] != short[-1]["change"]
    for k in ("reading", "score", "at", "level", "pace", "prior"):
        assert altered[k] == short[-1][k]


def test_missing_periods_and_unfinished_quarters_are_not_negatives():
    x = series(160)
    del x["2022-04-01"]
    rows = replay("inputs", "world_fertilizer", series(160), x, 3, [], NOW)["rows"]
    assert rows and max(r["target"] for r in rows) == "2026-07"
    assert all(r["target"] not in ("2022-04", "2023-04") for r in rows)
    assert len(rows) == len({r["target"] for r in rows})
    assert all(r["target"] > r["at"] for r in rows)
    assert all(not c["rows"] for c in build({}, NOW)["cases"])


def test_export_basket_requires_all_components_and_five_prior_same_months():
    groups = [{"label": k, "periods": {"2025-01": {"A": [100], "B": [-5]}}}
              for k in ("Wheat", "Amber Durum", "Canola", "Barley")]
    assert shipments({"groups": groups}) == {"2025-01-01": 380}
    assert shipments({"groups": groups[1:]}) == {}
    x = {str(year) + "-01-01": 100 for year in range(2019, 2024)}
    assert comparison(x, "2023-01-01", 5) is None
    x["2024-01-01"] = 50
    assert comparison(x, "2024-01-01", 5) == (100, -50)


def test_high_and_low_screens_remain_directional():
    x = series(90)
    x["2021-06-01"] = 800
    hi = replay("food", "world_prices", x, series(100), 3, [], NOW)["rows"][-1]
    low = replay("rail", "rail_freight", x, series(100), 4, [], NOW)["rows"][-1]
    assert hi["level"] and hi["pace"]
    assert not low["level"] and not low["pace"]


def test_released_score_reproduces_each_directional_decision_before_display_rounding():
    for key, ind in [("rail", "rail_freight"), ("food", "world_prices")]:
        x = replay(key, ind, series(140), series(160), 4, [], NOW)
        assert x["rows"]
        for r in x["rows"]:
            signed = -r["score"] if x["down"] else r["score"]
            assert r["pace"] == (signed >= 1.0)
