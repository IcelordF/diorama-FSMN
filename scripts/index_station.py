"""Build the small SMN timetable from official provider GTFS distributions."""
import argparse
import csv
import io
import json
from pathlib import Path
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CONTACT = "Station Atlas; https://icelordf.github.io/diorama-FSMN/; https://github.com/IcelordF/diorama-FSMN/issues"
DAYS = "monday tuesday wednesday thursday friday saturday sunday".split()

def seconds(clock):
    h, m, s = map(int, clock.split(':'))
    return h * 3600 + m * 60 + s

def index(archive, station):
    def records(name):
        with archive.open(name + '.txt') as file:
            yield from csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig"))
    stops = {r['stop_id']: r for r in records('stops')}
    parent = stops[station]['parent_station']
    platforms = {k: r['platform_code'] for k, r in stops.items() if k in (station, parent) or r['parent_station'] == parent}
    ends, calls = {}, {}
    for r in records('stop_times'):
        trip, sid, seq = r['trip_id'], r['stop_id'], int(r['stop_sequence'])
        bounds = ends.setdefault(trip, [(seq,sid),(seq,sid)])
        if seq < bounds[0][0]: bounds[0] = (seq,sid)
        if seq > bounds[1][0]: bounds[1] = (seq,sid)
        if sid in platforms:
            calls.setdefault(trip, []).append((seq,sid,r))
    routes = {r['route_id']:r['route_short_name'] for r in records('routes')}
    rows, needed = [], set()
    for r in records('trips'):
        trip = r['trip_id']
        for seq, sid, call in calls.get(trip, []):
            first, last = ends[trip]
            service = r['service_id']
            needed.add(service)
            arr = seconds(call['arrival_time']) if seq != first[0] and call['drop_off_type'] != '1' else None
            dep = seconds(call['departure_time']) if seq != last[0] and call['pickup_type'] != '1' else None
            rows.append([trip,service,r['trip_short_name'],routes[r['route_id']],stops[first[1]]['stop_name'],stops[last[1]]['stop_name'],arr,dep,platforms[sid],seq])
    calendars = {s:['','','0000000',{}] for s in needed}
    if 'calendar.txt' in archive.namelist():
        for r in records('calendar'):
            if r['service_id'] in needed:
                calendars[r['service_id']][:3] = [r['start_date'],r['end_date'],''.join(r[d] for d in DAYS)]
    for r in records('calendar_dates'):
        if r['service_id'] in needed:
            calendars[r['service_id']][3][r['date']] = int(r['exception_type'])
    itineraries = {}
    for r in records('stop_times'):
        trip = r['trip_id']
        if trip in calls:
            itineraries.setdefault(trip, []).append([
                int(r['stop_sequence']), r['stop_id'], seconds(r['arrival_time']) if r['arrival_time'] else None,
                seconds(r['departure_time']) if r['departure_time'] else None])
    for route in itineraries.values():
        route.sort()
    names = {k:r["stop_name"] for k,r in stops.items() if not r["platform_code"]}
    return dict(platforms=platforms, calendars=calendars, calls=rows, names=names, routes=routes, itineraries=itineraries)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cached-prefix', help='Use <prefix><provider>_gtfs.zip already on disk')
    args = parser.parse_args()
    outputs = {}
    for provider, station in [('trenitalia','06421'),('italo','SMN')]:
        if args.cached_prefix:
            source = args.cached_prefix + provider + '_gtfs.zip'
        else:
            req = Request(f'https://proxy.busone.app/{provider}/gtfs.zip', headers={'X-BusOne-Use':'personal','X-BusOne-Client':CONTACT,'User-Agent':'StationAtlas/1.0 (+https://icelordf.github.io/diorama-FSMN/)'})
            with urlopen(req, timeout=90) as response:
                source = io.BytesIO(response.read())
        with ZipFile(source) as archive:
            outputs[provider] = index(archive, station)
        if not outputs[provider]['calls']:
            raise ValueError(f'No Firenze calls for {provider}')
        print(provider, len(outputs[provider]['calls']), 'calls')
    dest = ROOT / 'public/data/smn.json'
    tmp = dest.with_suffix('.tmp')
    tmp.write_text(json.dumps(outputs, ensure_ascii=False, separators=(',',':')))
    tmp.replace(dest)
