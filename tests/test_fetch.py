"""Exercise the snapshot pipeline with deterministic upstream responses."""
import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import fetch

NOW = datetime(2026, 12, 19, 10, tzinfo=timezone.utc)


def fake_get(url):
    if 'firms' in url:
        return (
            'latitude,longitude,acq_date,acq_time,confidence,frp\n'
            '1,17,2026-12-19,0900,nominal,12\n'
            '1.01,17,2026-12-19,0905,high,19\n'
            '4,17,2026-12-19,0800,low,55\n'
            '5,17,2026-12-18,0900,nominal,55\n'
        ).encode()
    query = parse_qs(urlparse(url).query)
    count = len(query['latitude'][0].split(','))
    if 'air-quality' in url:
        rows = [{'current': {'time': '2026-12-19T10:00', 'dust': 120, 'pm2_5': 22}}] * count
    elif 'flood-api' in url:
        dates = [(NOW.date() - timedelta(days=i)).isoformat() for i in range(365, -1, -1)]
        rows = [{'daily': {'time': dates, 'river_discharge': [12.5] * 365 + [21.5]}}] * count
        rows[0] = {'daily': {'time': dates, 'river_discharge': [0] * 366}}
    else:
        rows = [{'current': {'time': '2026-12-19T10:00', 'interval': 900, 'wind_speed_10m': 5,
                             'wind_direction_10m': 45, 'soil_moisture_9_to_27cm': 0.21, 'precipitation': 0.4}}] * count
    return json.dumps(rows if count > 1 else rows[0]).encode()


class Snapshots(unittest.TestCase):
    def test_live_and_failed_refresh(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            with patch.object(fetch, 'OUT', out), patch.object(fetch, 'utcnow', return_value=NOW):
                with patch.object(fetch, 'get', side_effect=fake_get):
                    fetch.main()
                snapshots = {path.name: fetch.read(path) for path in out.iterdir()}
                air, flow, fires = (snapshots[name] for name in ('air.json', 'flow.json', 'fires.json'))
                self.assertEqual(len(air['points']), len(fetch.land_grid()))
                self.assertEqual(air['points'][0][2:], [120, 22, -3.5, -3.5, 0.21, 1.6])
                self.assertEqual(len(flow['q']), len(fetch.read(fetch.DATA / 'geo.json')['gauges']))
                self.assertIsNone(flow['q'][0])
                self.assertEqual(flow['q'][1], [21.5, 12.5])
                self.assertFalse(fetch.flow_due())
                self.assertEqual(fires['fires'], [[1.01, 17.0, 19.0]])
                with patch.object(fetch, 'get', return_value=b'<html>upstream error</html>'):
                    fetch.main()
                self.assertEqual(snapshots, {path.name: fetch.read(path) for path in out.iterdir()})

    def test_wrong_location_count_is_rejected(self):
        with patch.object(fetch, 'get', return_value=b'[]'):
            with self.assertRaisesRegex(ValueError, 'expected 2'):
                list(fetch.open_meteo('https://example.com', [(1, 2), (3, 4)], 'current=dust', 50))


if __name__ == '__main__':
    unittest.main()
