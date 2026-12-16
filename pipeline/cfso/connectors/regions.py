"""Comparable slices of four official tables. Never substitute an earlier
period for a missing region or treat a suppressed value as zero."""
from __future__ import annotations

import calendar
import csv
import io
import math
import zipfile
from collections import defaultdict
from datetime import date
from decimal import Decimal

from ..core import SourceError, fetch, iso, registry, utc_now

SOURCES = ("CA-13", "CA-14", "CA-15", "CA-16")
PLACES = ("Canada", "British Columbia", "Alberta", "Saskatchewan", "Manitoba", "Ontario",
          "Quebec", "New Brunswick", "Nova Scotia", "Prince Edward Island",
          "Newfoundland and Labrador", "Whitehorse, Yukon", "Yellowknife, Northwest Territories")
RETAIL = ("Eggs, 1 dozen", "Milk, 1 litre", "Butter, 454 grams", "Ground beef, per kilogram",
          "Chicken breasts, per kilogram", "Apples, per kilogram", "Bananas, per kilogram",
          "Canola oil, 3 litres", "Dried lentils, 900 grams", "Brown rice, 900 grams",
          "Dry or fresh pasta, 500 grams", "Cabbage, per kilogram", "Carrots, 1.36 kilograms",
          "Canned tuna, 170 grams", "Broccoli, unit", "Frozen peas, 750 grams")
CROPS = ("Wheat, all", "Canola (rapeseed)", "Corn for grain", "Soybeans", "Barley", "Oats",
         "Peas, dry", "Lentils", "Chick peas", "Rye, all")
MEASURES = {"Production (metric tonnes)": ("Production", "Metric tonnes", "tonnes"),
            "Average yield (kilograms per hectare)": ("Yield", "Kilograms per hectare", "kg/ha"),
            "Harvested area (hectares)": ("Harvested area", "Hectares", "ha")}
GRAINS = ("Wheat", "Amber Durum", "Canola", "Barley", "Corn", "Soybeans", "Oat", "Peas",
          "Lentil", "Chick Peas", "Flaxseed")
DIM = {"CA-13": "Commodity groups", "CA-14": "Type of crop", "CA-15": "Products"}


def required(rows, names):
    if not set(names).issubset(rows.fieldnames or ()):
        raise SourceError(f"unexpected columns {rows.fieldnames}, expected {names}")


def pack(sid, groups, stamp, previous):
    if not groups:
        raise SourceError("empty comparison table")
    latest = max(t for group in groups for t in group["periods"])
    year, month = int(latest[:4]), int(latest[5:]) if len(latest) == 7 else 12
    # Annual values are estimates for the crop year. Before year-end, do
    # not represent December as a date that has already been observed.
    end = min(stamp.date(), date(year, month, calendar.monthrange(year, month)[1]))
    old = {g["label"]: max(g["periods"]) for g in (previous or {}).get("groups", [])}
    current = {g["label"]: max(g["periods"]) for g in groups}
    if any(current.get(k, "") < v for k, v in old.items()):
        raise SourceError("a series disappeared or moved backwards, preserving last release")
    return {"source_id": sid, "retrieved_at": iso(stamp), "observation_end": end.isoformat(),
            "groups": groups}


def statcan(sid, stream, stamp, previous=None):
    rows = csv.DictReader(stream)
    dim = DIM[sid]
    annual = sid == "CA-14"
    required(rows, ["REF_DATE", "GEO", dim, "UOM", "VALUE", "SCALAR_FACTOR", "STATUS", "VECTOR"]
             + (["Harvest disposition"] if annual else []))
    units, groups = {}, {}
    start = str(stamp.year - (12 if annual else 4))
    stop = stamp.strftime("%Y" if annual else "%Y-%m")
    for r in rows:
        t, place = r["REF_DATE"], r["GEO"]
        if t < start or t > stop or place not in PLACES or not r["VALUE"] or r["STATUS"] in ("F", "x", "..", "..."):
            continue
        if len(t) != len(stop) or (not annual and (t[4] != "-" or not 1 <= int(t[5:]) <= 12)):
            raise SourceError("invalid reference period")
        key = r[dim].strip()
        if annual:
            spec = MEASURES.get(r["Harvest disposition"])
            if not spec or key not in CROPS:
                continue
            measure, expected, unit = spec
            key = key + " · " + measure
        elif sid == "CA-15":
            if key not in RETAIL:
                continue
            expected, unit = "Dollars", "CAD"
        else:
            key = key.split(" [")[0]
            expected, unit = "Index, 2007=100", "2007 = 100"
        if r["UOM"] != expected or r["SCALAR_FACTOR"] not in ("units", "thousands"):
            raise SourceError(f"unrecognised scale for {key}")
        v = float(r["VALUE"]) * (1000 if r["SCALAR_FACTOR"] == "thousands" else 1)
        if not math.isfinite(v) or v < 0:
            raise SourceError(f"invalid value for {key}")
        units[key] = unit
        period = groups.setdefault(key, {}).setdefault(t, {})
        if place in period:
            raise SourceError(f"duplicate {key} {place} {t}")
        period[place] = [v, r["VECTOR"], r["STATUS"]]
    preferred = {"CA-13": "Total index", "CA-14": "Wheat, all · Production", "CA-15": RETAIL[0]}[sid]
    default = groups.get(preferred)
    if not default or len(default) < 2 or "Canada" not in default[max(default)]:
        raise SourceError(f"missing national series for {preferred}")
    order = sorted(groups, key=lambda k: (k != preferred, k))
    return pack(sid, [{"label": k, "unit": units[k], "periods": groups[k]} for k in order], stamp, previous)


def exports(stream, stamp, previous=None):
    rows = csv.DictReader(stream)
    required(rows, ["Year", "Month", "Grain", "Destination", "Ktonnes"])
    net = defaultdict(lambda: defaultdict(lambda: defaultdict(Decimal)))
    for r in rows:
        if r["Year"] < str(stamp.year - 2) or r["Grain"] not in GRAINS:
            continue
        month = list(calendar.month_name).index(r["Month"].strip())
        t = f'{int(r["Year"]):04d}-{month:02d}'
        if month == 0 or t > stamp.strftime("%Y-%m"):
            raise SourceError("invalid shipment month")
        value = Decimal(r["Ktonnes"])
        if not value.is_finite():
            raise SourceError("invalid shipment weight")
        # Retain signed adjustments and any unspecified destinations.
        net[r["Grain"]][t][r["Destination"].strip() or "Unspecified"] += value
    if len(net.get("Wheat", {})) < 2:
        raise SourceError("incomplete grain export file")
    result = []
    for grain in GRAINS:
        if grain in net:
            periods = {t: {name: [float(v * 1000)] for name, v in places.items()}
                       for t, places in net[grain].items()}
            result.append({"label": grain, "unit": "tonnes", "periods": periods})
    return pack("CA-16", result, stamp, previous)


class Table:
    def __init__(self, sid):
        self.sid = sid

    def run(self, previous=None):
        endpoint = registry()[self.sid]["endpoint"]
        raw = fetch(endpoint, attempts=3, timeout=90)
        stamp = utc_now()
        if self.sid == "CA-16":
            try:
                decoded = raw.decode("utf-8-sig")
            except UnicodeDecodeError:
                decoded = raw.decode("cp1252")
            return exports(io.StringIO(decoded), stamp, previous)
        name = endpoint.rsplit("/", 1)[-1].split("-")[0] + ".csv"
        with zipfile.ZipFile(io.BytesIO(raw)) as z, z.open(name) as f:
            return statcan(self.sid, io.TextIOWrapper(f, encoding="utf-8-sig"), stamp, previous)
