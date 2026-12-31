"""Treasury's monthly nominal par curve, in integer basis points. No subscriber data."""
from datetime import date, datetime, timedelta
from decimal import Decimal
import json
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

SOURCE = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml"
          "?data=daily_treasury_yield_curve&field_tdr_date_value_month=")
COLUMNS = {"two":2, "five":5, "ten":10, "thirty":30}
TZ = ZoneInfo("America/New_York")
OUT = Path(__file__).with_name("curve.json")

def parse(raw, month, now):
    if b"<!DOCTYPE" in raw or len(raw)>500000:
        raise ValueError("Unexpected Treasury document")
    root = ET.fromstring(raw)
    if root.findtext("{*}title") != "DailyTreasuryYieldCurveRateData":
        raise ValueError("Expected nominal Treasury par curve")
    rows = {}
    for entry in root.findall("{*}entry"):
        data = entry.find("{*}content/{*}properties")
        day = date.fromisoformat(data.findtext("{*}NEW_DATE").split("T")[0])
        updated = datetime.fromisoformat(entry.findtext("{*}updated").replace("Z","+00:00"))
        if day.strftime("%Y%m") != month or day > now.date() or updated>now or day.weekday()>4 or day in rows:
            raise ValueError("Invalid Treasury timestamp, month or duplicate row")
        row = {"date": day.isoformat()}
        for name,n in COLUMNS.items():
            value = data.findtext("{*}BC_"+str(n)+"YEAR")
            if not value:
                raise ValueError("Missing Treasury rate")
            bp = Decimal(value)*100
            if not bp.is_finite() or bp!=int(bp) or not -1000 <= bp <= 5000:
                raise ValueError("Invalid Treasury rate")
            row[name] = int(bp)
        rows[day] = row
    return [rows[d] for d in sorted(rows)]

def read_month(month, now):
    url = SOURCE+month
    req = Request(url,headers={"Accept":"application/xml","User-Agent":"SentFromMyAgent/1.0 (daily rates, sentfrommyagent.com)"})
    with urlopen(req,timeout=15) as response:
        if response.url!=url or response.status!=200:
            raise ValueError("Unexpected Treasury response")
        return parse(response.read(500001),month,now)

def refresh(path=OUT):
    now = datetime.now(TZ)
    rows = read_month(now.strftime("%Y%m"),now)
    if len(rows)<5:
        previous = now.date().replace(day=1)-timedelta(days=1)
        rows = read_month(previous.strftime("%Y%m"),now)+rows
    if len(rows)<5 or (now.date()-date.fromisoformat(rows[-1]["date"])).days>5:
        raise ValueError("Insufficient or stale Treasury data")
    if path.exists() and rows[-1]["date"] < json.loads(path.read_text())[-1]["date"]:
        raise ValueError("Refusing to roll back Treasury data")
    payload=json.dumps(rows[-5:],indent=2)+"\n"
    if not path.exists() or path.read_text()!=payload:
        tmp = path.with_suffix(".tmp")
        tmp.write_text(payload)
        tmp.replace(path)
    print("Treasury data through", rows[-1]["date"])

if __name__=="__main__":
    refresh()
