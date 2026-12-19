'use strict';

const byId = (id) => document.getElementById(id);
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat('en', { signDisplay: 'exceptZero', maximumFractionDigits: 0 });
const canvas = byId('map');
const ctx = canvas.getContext('2d');
const station = byId('station');
const layers = {
  dust: { column: 2, units: 'Dust · µg/m³', low: [127, 135, 88], high: [255, 195, 112] },
  pm: { column: 3, units: 'PM2.5 · µg/m³', low: [147, 108, 111], high: [250, 170, 159] },
  rain: { column: 7, units: 'Rain · mm/h', low: [85, 130, 117], high: [155, 229, 214] }
};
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
  badge.textContent = status;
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
  const scale = Math.min((width - 22) / 72, (height - 18) / 74);
  const x = (lon) => width / 2 + (lon - 17) * scale;
  const y = (lat) => height / 2 - (lat - 1) * scale;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const ring of geo.land) {
    ctx.beginPath();
    ctx.moveTo(x(ring[0]), y(ring[1]));
    for (let i = 2; i < ring.length; i += 2) ctx.lineTo(x(ring[i]), y(ring[i + 1]));
    ctx.closePath();
    ctx.fillStyle = '#203b31';
    ctx.fill();
    ctx.strokeStyle = '#425a4a';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  for (const [weight, path] of geo.rivers) {
    ctx.beginPath();
    ctx.moveTo(x(path[0]), y(path[1]));
    for (let i = 2; i < path.length; i += 2) ctx.lineTo(x(path[i]), y(path[i + 1]));
    ctx.lineWidth = 0.35 + weight * 0.22;
    ctx.strokeStyle = weight >= 0.8 ? '#7caa93' : '#537e6b';
    ctx.stroke();
  }

  const { column, low, high } = layers[layer];
  projectedPoints = points.map(([lat, lon]) => [x(lon), y(lat)]);
  projectedPoints.forEach(([px, py], i) => {
    const normalized = Math.sqrt(points[i][column] / range);
    const color = low.map((starting, j) => Math.round(starting + normalized * (high[j] - starting)));
    ctx.fillStyle = 'rgb(' + color.join(',') + ')';
    ctx.beginPath();
    ctx.arc(px, py, 2 + Math.min(1, scale / 6) * (1 + 4 * normalized), 0, 2 * Math.PI);
    ctx.fill();
  });

  const [activeX, activeY] = projectedPoints[selected];
  ctx.beginPath();
  ctx.arc(activeX, activeY, 9, 0, 2 * Math.PI);
  ctx.strokeStyle = '#f4f2dc';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function selectLayer(name) {
  layer = name;
  const { column, low, high, units } = layers[name];
  range = Math.max(1, Math.ceil(Math.max(...points.map((point) => point[column]))));
  byId('map-units').textContent = units;
  byId('map-max').textContent = number.format(range);
  byId('scale-colors').style.background = 'linear-gradient(90deg,rgb(' + low.join(',') + '),rgb(' + high.join(',') + '))';
  document.querySelectorAll('[data-layer]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.layer === name);
  });
  drawMap();
}

function showPoint(index) {
  selected = index;
  station.value = index;
  const [, , dust, pm, u, v, soil, rain] = points[index];
  const readings = [
    ['Dust', number.format(dust) + ' µg/m³'],
    ['PM2.5', number.format(pm) + ' µg/m³'],
    ['Wind speed', number.format(Math.hypot(u, v)) + ' m/s'],
    ['Soil moisture', number.format(soil * 100) + '%'],
    ['Rain rate', number.format(rain) + ' mm/h'],
    ['Artwork tempo', number.format(Math.max(8, Math.min(18, 8 + (pm - 8) / 3))) + ' breaths/min']
  ];
  const reference = byId('air-metrics');
  reference.replaceChildren(...readings.map(([label, value]) => {
    const row = document.createElement('div');
    addText(row, 'dt', label);
    addText(row, 'dd', value);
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
    + (air.sample ? ' · Sample rain values are shown as hourly rates.' : ' · Rain is expressed as an hourly rate.');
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
  document.querySelectorAll('[data-layer]').forEach((button) => {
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
