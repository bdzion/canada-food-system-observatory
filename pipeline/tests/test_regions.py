import io
from datetime import datetime, timezone

import pytest

from cfso.connectors.regions import exports, pack, statcan
from cfso.core import SourceError

NOW = datetime(2026, 12, 1, tzinfo=timezone.utc)
DATA = """REF_DATE,GEO,Type of crop,Harvest disposition,UOM,VALUE,SCALAR_FACTOR,STATUS,VECTOR
2025,Canada,"Wheat, all",Production (metric tonnes),Metric tonnes,20,thousands,,v1
2026,Canada,"Wheat, all",Production (metric tonnes),Metric tonnes,23.5,thousands,,v1
2026,Ontario,"Wheat, all",Production (metric tonnes),Metric tonnes,0,units,,v2
2026,Quebec,"Wheat, all",Production (metric tonnes),Metric tonnes,,units,x,v3
2027,Canada,"Wheat, all",Production (metric tonnes),Metric tonnes,50,units,,v1
"""


def test_metric_scale_zero_suppression_and_future_periods():
    data = statcan("CA-14", io.StringIO(DATA), NOW)
    by_year = data["groups"][0]["periods"]
    assert set(by_year) == {"2025", "2026"}
    assert by_year["2026"] == {"Canada": [23500, "v1", ""], "Ontario": [0, "v2", ""]}
    assert data["observation_end"] <= NOW.date().isoformat()


@pytest.mark.parametrize("bad", [DATA.replace("Metric tonnes", "Bushels"), DATA + DATA.splitlines()[2],
                                  DATA.replace("23.5", "NaN"), DATA.replace("thousands", "millions")])
def test_no_silent_schema_or_unit_changes(bad):
    with pytest.raises(SourceError):
        statcan("CA-14", io.StringIO(bad), NOW)


def test_export_net_weights_and_durum_kept_separate():
    data = exports(io.StringIO("""Year,Month,Grain,Destination,Ktonnes
2026,June,Wheat,Japan,1
2026,July,Wheat,Japan,2.0001
2026,July,Wheat,Japan,-0.1001
2026,July,Amber Durum,Japan,5
"""), NOW)
    assert data["groups"][0]["periods"]["2026-07"]["Japan"] == [1900]
    assert data["groups"][1]["periods"]["2026-07"]["Japan"] == [5000]
    with pytest.raises(SourceError):
        pack("CA-16", [{"label": "Wheat", "periods": {"2026-01": {}}}], NOW, data)


def test_failed_subtable_only_marks_the_corresponding_reading_late():
    from cfso.build import mark_lateness, table_status
    extract = {"table_ends": {"retail": "2026-10-01", "rail": "2026-09-01"},
               "group_errors": {"rail": "download failed"}}
    source = {"id": "CA-08", "provider": "Statistics Canada", "health": "error",
              "tables": table_status(extract, NOW.date())}
    indicators = [{"id": name, "source_ids": ["CA-08"], "headline": {"text": name}}
                  for name in ("rail_freight", "store_prices")]
    mark_lateness(indicators, [source], NOW.date())
    assert indicators[0]["headline"]["late"]
    assert not indicators[1]["headline"]["late"]
    assert source["tables"]["food_insecurity"]["health"] == "unavailable"
