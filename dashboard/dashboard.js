'use strict';

const byId = (id) => document.getElementById(id);
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat('en', { signDisplay: 'exceptZero', maximumFractionDigits: 0 });
const canvas = byId('map');
const ctx = canvas.getContext('2d');
const station = byId('station');
const layers = {
  dust: { column: 2, units: 'Dust · µg/m³', low: [76, 77, 59], high: [247, 193, 112] },
  pm: { column: 3, units: 'PM2.5 · µg/m³', low: [77, 68, 83], high: [243, 163, 195] },
  rain: { column: 7, units: 'Rain · mm/h', low: [59, 82, 80], high: [140, 222, 230] }
};
const mapLabels = [
  ['Dakar', 14.7, -17.45, -1], ['Cairo', 30.04, 31.24, 1],
  ['Kinshasa', -4.33, 15.31, -1], ['Muqdisho', 2.05, 45.32, 1], ['Cape Town', -33.92, 18.42, -1]
];
const launchSnapshot = document.querySelector('meta[name="deployment-mode"]')?.content === 'snapshot';
let points, geo, projectedPoints, range, selected, layer = 'dust';

function addText(parent, tag, label) {
  const element = document.createElement(tag);
  element.textContent = label;
  parent.append(element);
  return element;
}

function renderStatus(id, feed, hours) {
  const status = snapshotStatus(feed, hours);
  const badge = byId(id);
  badge.textContent = launchSnapshot && status === 'Live' ? 'Snapshot' : status;
  badge.dataset.state = status;
}

async function load(name) {
  const response = await fetch('../data/' + name + '.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(name);
  return response.json();
}

function drawMap() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const padX = width < 450 ? 48 : 72;
  const scale = Math.min((width - padX) / 76, (height - 40) / 80);
  const x = (lon) => width / 2 + (lon - 17) * scale;
  const y = (lat) => height / 2 - (lat - 1) * scale;

  ctx.lineWidth = 1;
  ctx.strokeStyle = '#29322c';
  ctx.fillStyle = '#a0a999';
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  for (let latitude = -30; latitude <= 30; latitude += 10) {
    const position = y(latitude);
    ctx.beginPath();
    ctx.moveTo(x(-21), position);
    ctx.lineTo(x(55), position);
    ctx.stroke();
    if (latitude % 20 === 0 || width > 450) {
      ctx.textAlign = 'right';
      ctx.fillText(latitude === 0 ? '0°' : `${Math.abs(latitude)}°${latitude > 0 ? 'N' : 'S'}`, x(-21) - 4, position);
    }
  }
  for (let longitude = -20; longitude <= 50; longitude += 10) {
    const position = x(longitude);
    ctx.beginPath();
    ctx.moveTo(position, y(-37));
    ctx.lineTo(position, y(40));
    ctx.stroke();
    if (longitude % 20 === 0) {
      ctx.textAlign = 'center';
      ctx.fillText(longitude === 0 ? '0°' : `${Math.abs(longitude)}°${longitude > 0 ? 'E' : 'W'}`, position, y(-37) + 11);
    }
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.8;
  for (const ring of geo.land) {
    ctx.beginPath();
    ctx.moveTo(x(ring[0]), y(ring[1]));
    for (let i = 2; i < ring.length; i += 2) ctx.lineTo(x(ring[i]), y(ring[i + 1]));
    ctx.closePath();
    ctx.fillStyle = '#29362b65';
    ctx.fill();
    ctx.strokeStyle = '#536353';
    ctx.stroke();
  }
  for (const [weight, path] of geo.rivers) {
    ctx.beginPath();
    ctx.moveTo(x(path[0]), y(path[1]));
    for (let i = 2; i < path.length; i += 2) ctx.lineTo(x(path[i]), y(path[i + 1]));
    ctx.lineWidth = 0.45 + weight * 0.47;
    ctx.strokeStyle = weight >= 0.8 ? '#86a99b' : '#537467';
    ctx.stroke();
  }

  const { column, low, high } = layers[layer];
  projectedPoints = points.map(([lat, lon]) => [x(lon), y(lat)]);
  projectedPoints.forEach(([px, py], i) => {
    const intensity = Math.sqrt(Math.max(0, points[i][column]) / range);
    const color = low.map((from, j) => Math.round(from + intensity * (high[j] - from)));
    const radius = Math.min(1.65, scale * 0.29) + 4.8 * intensity;
    ctx.fillStyle = 'rgb(' + color.join(',') + ')';
    ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
  });

  ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillStyle = '#c1cbb9';
  ctx.strokeStyle = '#101510';
  ctx.lineWidth = 3;
  for (const [name, lat, lon, side] of mapLabels) {
    if (width < 450 && name === 'Dakar') continue;
    const labelX = x(lon) + side * 5;
    const labelY = y(lat) + 5;
    ctx.textAlign = side > 0 ? 'left' : 'right';
    ctx.fillRect(x(lon) - 1, y(lat) - 1, 2, 2);
    ctx.strokeText(name, labelX, labelY);
    ctx.fillText(name, labelX, labelY);
  }

  const [activeX, activeY] = projectedPoints[selected];
  ctx.strokeStyle = '#f8ebca';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(activeX - 9, activeY - 9, 18, 18);
}

function selectLayer(name) {
  layer = name;
  const { column, low, high, units } = layers[name];
  range = Math.max(1, Math.ceil(Math.max(...points.map((point) => point[column]))));
  byId('map-units').textContent = units;
  byId('map-max').textContent = number.format(range);
  byId('scale-colors').style.background = 'linear-gradient(90deg,rgb(' + low.join(',') + '),rgb(' + high.join(',') + '))';
  document.querySelectorAll('.layers button').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.layer === name);
  });
  document.querySelectorAll('#air-metrics [data-layer]').forEach((reading) => {
    reading.dataset.selected = String(reading.dataset.layer === name);
  });
  drawMap();
}

function showPoint(index) {
  selected = index;
  station.value = index;
  const [, , dust, pm, u, v, soil, rain] = points[index];
  const readings = [
    ['Dust', number.format(dust) + ' µg/m³', 'dust'],
    ['PM2.5', number.format(pm) + ' µg/m³', 'pm'],
    ['Wind speed', number.format(Math.hypot(u, v)) + ' m/s'],
    ['Soil moisture', number.format(soil * 100) + '%'],
    ['Rain rate', number.format(rain) + ' mm/h', 'rain'],
    ['Artwork tempo', number.format(Math.max(8, Math.min(18, 8 + (pm - 8) / 3))) + ' breaths/min']
  ];
  const reference = byId('air-metrics');
  reference.replaceChildren(...readings.map(([label, value, readingLayer]) => {
    const row = document.createElement('div');
    addText(row, 'dt', label);
    addText(row, 'dd', value);
    if (readingLayer) {
      row.dataset.layer = readingLayer;
      row.dataset.selected = String(readingLayer === layer);
    }
    return row;
  }));
  drawMap();
}

function renderAir(air) {
  points = air.points;
  renderStatus('air-status', air, 3);
  const options = points.map(([lat, lon], index) => {
    const coordinate = (value, positive, negative) => number.format(Math.abs(value)) + '°' + (value < 0 ? negative : positive);
    return new Option(coordinate(lat, 'N', 'S') + '  ' + coordinate(lon, 'E', 'W'), index);
  });
  station.replaceChildren(...options);
  const strongestDust = points.reduce((best, point, i) => point[2] > points[best][2] ? i : best, 0);
  byId('air-note').textContent = points.length + ' modeled grid points · ' + snapshotTime(air)
    + ' · CAMS and Open-Meteo';
  showPoint(strongestDust);
  selectLayer('dust');
  station.addEventListener('change', () => showPoint(Number(station.value)));
  canvas.addEventListener('click', (event) => {
    let nearest = -1;
    let best = 14;
    projectedPoints.forEach(([px, py], i) => {
      const distance = Math.hypot(event.offsetX - px, event.offsetY - py);
      if (distance < best) { best = distance; nearest = i; }
    });
    if (nearest >= 0) showPoint(nearest);
  });
  new ResizeObserver(drawMap).observe(canvas);
  document.querySelectorAll('.layers button').forEach((button) => {
    button.addEventListener('click', () => selectLayer(button.dataset.layer));
  });
}

function renderFlow(flow) {
  renderStatus('flow-status', flow, 48);
  const covered = geo.gauges.flatMap(([lat, lon, , name], i) => {
    const data = flow?.q[i];
    return data?.[1] > 0 ? [{ name, lat, lon, data }] : [];
  });
  const rivers = ['Nile', 'Niger', 'Congo', 'Zambezi', 'Orange'];
  const tbody = byId('flow-rows');
  rivers.forEach((river) => {
    const representative = covered.filter((point) => point.name === river).sort((a, b) => b.data[1] - a.data[1])[0];
    const row = document.createElement('tr');
    addText(row, 'th', river).scope = 'row';
    if (representative) {
      const [current, median] = representative.data;
      const change = (current / median - 1) * 100;
      addText(row, 'td', number.format(current));
      addText(row, 'td', number.format(median));
      addText(row, 'td', signed.format(change) + '%').className = change < 0 ? 'below' : 'above';
    } else {
      addText(row, 'td', 'Unavailable').colSpan = 3;
    }
    tbody.append(row);
  });
  byId('flow-note').textContent = flow
    ? (flow.date || snapshotTime(flow)) + ' · m³/s · ' + covered.length + ' of ' + geo.gauges.length
      + ' points with comparable flow. Each row shows the point with the highest median on that river.'
    : 'The river snapshot is unavailable.';
}

function renderFires(fires) {
  renderStatus('fire-status', fires, 18);
  byId('fire-total').textContent = fires ? number.format(fires.fires.length) : '—';
  byId('fire-note').textContent = fires?.window_end ? 'Window ended ' + snapshotTime({ time: fires.window_end })
    + ' · Data through ' + snapshotTime(fires) : (fires ? snapshotTime(fires) : 'The fire snapshot is unavailable.');
}

async function start() {
  const results = await Promise.allSettled(['geo', 'air', 'flow', 'fires'].map(load));
  const [geography, air, flow, fires] = results.map((item) => item.value);
  if (!geography || !air?.points.length) throw new Error('Missing map or air data');
  geo = geography;
  byId('observations').hidden = false;
  byId('load').hidden = true;
  renderAir(air);
  renderFlow(flow);
  renderFires(fires);
}

start().catch((error) => {
  byId('observations').hidden = true;
  byId('load').hidden = false;
  byId('load').textContent = 'The dashboard data could not be loaded. Try reloading this page.';
  console.error(error);
});
