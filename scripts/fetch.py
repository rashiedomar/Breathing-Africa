"""Fetch the atmospheric, river and fire snapshots for Breathing Africa."""
import csv
import io
import json
import math
import os
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from statistics import median

DATA = Path(__file__).resolve().parents[1] / 'data'
OUT = Path(os.environ.get('BREATH_OUT') or DATA)
GRID_STEP = 5
BBOX = (-20, -36, 55, 38)
FIRMS = 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/'
TIME_FORMAT = '%Y-%m-%dT%H:%MZ'


def get(url):
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'Breathing Africa data artwork'})
            with urllib.request.urlopen(request, timeout=45) as response:
                return response.read()
        except OSError as error:
            if getattr(error, 'code', None) in (400, 401, 403, 404) or attempt == 2:
                raise
            print(f'  retry {attempt + 1}: {error}', file=sys.stderr)
            time.sleep(5 * (attempt + 1))


def utcnow():
    return datetime.now(timezone.utc)


def stamp(value):
    return value.strftime(TIME_FORMAT)


def read(path):
    return json.loads(path.read_text())


def finite(value):
    return isinstance(value, (int, float)) and math.isfinite(value)


def inside(lon, lat, ring):
    hit = False
    previous_lon, previous_lat = ring[-1]
    for x, y in ring:
        if (y > lat) != (previous_lat > lat) and lon < (previous_lon - x) * (lat - y) / (previous_lat - y) + x:
            hit = not hit
        previous_lon, previous_lat = x, y
    return hit


def land_grid():
    rings = [list(zip(r[0::2], r[1::2])) for r in read(DATA / 'geo.json')['land']]
    return [(lat, lon) for lat in range(35, -36, -GRID_STEP) for lon in range(-17, 52, GRID_STEP)
            if any(inside(lon, lat, ring) for ring in rings)]


def open_meteo(base, points, query, size):
    for offset in range(0, len(points), size):
        chunk = points[offset:offset + size]
        latitudes = ','.join(str(point[0]) for point in chunk)
        longitudes = ','.join(str(point[1]) for point in chunk)
        url = f'{base}?latitude={latitudes}&longitude={longitudes}&timezone=GMT&{query}'
        result = json.loads(get(url))
        result = result if isinstance(result, list) else [result]
        if len(result) != len(chunk):
            raise ValueError(f'expected {len(chunk)} Open-Meteo locations, received {len(result)}')
        yield from result


def fetch_air():
    points = land_grid()
    aq = open_meteo('https://air-quality-api.open-meteo.com/v1/air-quality', points, 'current=dust,pm2_5', 50)
    weather = open_meteo('https://api.open-meteo.com/v1/forecast', points,
                         'current=wind_speed_10m,wind_direction_10m,soil_moisture_9_to_27cm,precipitation&wind_speed_unit=ms', 50)
    rows, times = [], []
    for (lat, lon), air, wx in zip(points, aq, weather, strict=True):
        air, wx = air['current'], wx['current']
        dust, pm = air['dust'], air['pm2_5']
        speed, direction, soil, rain = (wx[k] for k in ('wind_speed_10m', 'wind_direction_10m', 'soil_moisture_9_to_27cm', 'precipitation'))
        if not all(map(finite, (dust, pm, speed, direction, soil, rain))):
            continue
        u = -speed * math.sin(math.radians(direction))
        v = -speed * math.cos(math.radians(direction))
        rain_per_hour = rain * 3600 / wx['interval']
        rows.append([lat, lon, round(dust), round(pm, 1), round(u, 1), round(v, 1), round(soil, 3), round(rain_per_hour, 1)])
        times.extend(datetime.fromisoformat(item['time']).replace(tzinfo=timezone.utc) for item in (air, wx))
    if len(rows) < len(points) * 0.9:
        raise ValueError(f'only {len(rows)} of {len(points)} locations have complete atmospheric data')
    return {'sample': False, 'time': stamp(min(times)), 'points': rows}


def fetch_fires():
    now = utcnow()
    cutoff = now - timedelta(hours=24)
    hotspots = {}
    newest = {}
    west, south, east, north = BBOX
    for satellite, prefix in (('noaa-20', 'J1'), ('noaa-21', 'J2')):
        for region in ('Northern_and_Central_Africa', 'Southern_Africa'):
            url = f'{FIRMS}{satellite}-viirs-c2/csv/{prefix}_VIIRS_C2_{region}_24h.csv'
            table = csv.DictReader(io.StringIO(get(url).decode('utf-8-sig')))
            if not {'latitude', 'longitude', 'acq_date', 'acq_time', 'confidence', 'frp'}.issubset(table.fieldnames or ()):
                raise ValueError(f'invalid FIRMS CSV for {satellite}, {region}')
            for row in table:
                date = datetime.fromisoformat(row['acq_date']).replace(tzinfo=timezone.utc)
                hhmm = int(row['acq_time'])
                acquired = date.replace(hour=hhmm // 100, minute=hhmm % 100)
                if acquired > now:
                    continue
                newest[satellite] = max(newest.get(satellite, acquired), acquired)
                if acquired < cutoff or row['confidence'].lower().startswith('l'):
                    continue
                lat, lon = float(row['latitude']), float(row['longitude'])
                if not (south <= lat <= north and west <= lon <= east):
                    continue
                power = float(row['frp'] or 0)
                cell = (round(lat * 20), round(lon * 20))  # ~0.05° cells
                if cell not in hotspots or power > hotspots[cell][2]:
                    hotspots[cell] = [round(lat, 3), round(lon, 3), round(power, 1)]
        if satellite not in newest or now - newest[satellite] > timedelta(hours=24):
            raise ValueError(f'{satellite} has no recent FIRMS acquisitions')
    return {'sample': False, 'time': stamp(min(newest.values())), 'window_end': stamp(now),
            'fires': list(hotspots.values())}


def fetch_flow():
    gauges = read(DATA / 'geo.json')['gauges']
    end = utcnow().date()
    start = end - timedelta(days=365)
    results = open_meteo('https://flood-api.open-meteo.com/v1/flood', gauges,
                         f'daily=river_discharge&start_date={start}&end_date={end}', 20)
    rows = []
    for result in results:
        daily = result['daily']
        values = dict(zip(daily['time'], daily['river_discharge'], strict=True))
        current = values.pop(end.isoformat(), None)
        history = [value for value in values.values() if finite(value) and value >= 0]
        baseline = median(history) if len(history) >= 330 else 0
        rows.append([round(current, 2), round(baseline, 2)] if finite(current) and current >= 0 and baseline >= 0.01 else None)
    if sum(row is not None for row in rows) < len(gauges) * 0.1:
        raise ValueError('too few river points with today’s flow and a nonzero baseline')
    return {'sample': False, 'time': stamp(utcnow()), 'date': end.isoformat(), 'q': rows}


def flow_due():
    try:
        current = read(OUT / 'flow.json')
        return current['sample'] or current['date'] != utcnow().date().isoformat()
    except (OSError, ValueError, KeyError):
        return True


def save(name, value):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(value, separators=(',', ':'), allow_nan=False))
    temp.replace(path)
    print(f'{name}: refreshed through {value["time"]}')


def main():
    for name, fetch in (('air.json', fetch_air), ('flow.json', fetch_flow), ('fires.json', fetch_fires)):
        if name == 'flow.json' and not flow_due():
            print('flow.json: today’s model date is already available')
            continue
        try:
            save(name, fetch())
        except Exception as error:
            print(f'::warning::{name} could not refresh ({error}); retaining the previous snapshot')
    if not any((OUT / name).is_file() for name in ('air.json', 'flow.json', 'fires.json')):
        raise SystemExit('No live snapshots are available.')


if __name__ == '__main__':
    main()
