from datetime import datetime, timezone

import pytest
from cfso.connectors import gdacs
from cfso.core import SourceError


def test_bounded_alert_search_and_response_limit(monkeypatch):
    monkeypatch.setattr(gdacs, "utc_now", lambda: datetime(2026, 12, 17, tzinfo=timezone.utc))
    calls = []

    def fake(url, params, **kw):
        calls.append(params)
        return {"features": [{}] * 100 if ";" in params["eventlist"] else []}

    monkeypatch.setattr(gdacs, "fetch_json", fake)
    assert gdacs.run()["events"] == []
    assert len(calls) == 1 + len(gdacs.config()["gdacs"]["event_types"])
    assert all(p["fromdate"] == "2026-10-03" and p["todate"] == "2026-12-17" for p in calls)
    monkeypatch.setattr(gdacs, "fetch_json", lambda *a, **kw: {"features": [{}] * 100})
    with pytest.raises(SourceError, match="limit"):
        gdacs.run()
