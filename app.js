/* Breathing Africa — Africa drawn only by its rivers, breathing with live dust, wind, wet ground, daylight and fire. */
(() => {
  'use strict';
  const BOX = { lon0: -19, lon1: 53, lat0: -36, lat1: 38 };
  const MOG = [2.05, 45.32], DELTA = [31.1, 31.0];
  const REGIONS = [["Morocco",32,-6,"Africa/Casablanca"],["Algeria",28,2,"Africa/Algiers"],["Tunisia",34,9,"Africa/Tunis"],["Libya",27,17,"Africa/Tripoli"],["Egypt",26,30,"Africa/Cairo"],["Mauritania",20,-10,"Africa/Nouakchott"],["Mali",17,-2,"Africa/Bamako"],["Niger",17,9,"Africa/Niamey"],["Chad",15,19,"Africa/Ndjamena"],["Sudan",15,30,"Africa/Khartoum"],["South Sudan",7,30,"Africa/Juba"],["Ethiopia",9,39,"Africa/Addis_Ababa"],["Eritrea",15.5,39,"Africa/Asmara"],["Somalia",5,46,"Africa/Mogadishu"],["Djibouti",11.6,42.6,"Africa/Djibouti"],["Kenya",0.5,38,"Africa/Nairobi"],["Uganda",1.5,32.5,"Africa/Kampala"],["Tanzania",-6,35,"Africa/Dar_es_Salaam"],["Rwanda",-2,30,"Africa/Kigali"],["Burundi",-3.4,30,"Africa/Bujumbura"],["Senegal",14.5,-14.5,"Africa/Dakar"],["Gambia",13.4,-15.5,"Africa/Banjul"],["Guinea-Bissau",12,-15,"Africa/Bissau"],["Guinea",10.5,-11,"Africa/Conakry"],["Sierra Leone",8.5,-11.8,"Africa/Freetown"],["Liberia",6.5,-9.5,"Africa/Monrovia"],["Côte d'Ivoire",7.5,-5.5,"Africa/Abidjan"],["Ghana",8,-1,"Africa/Accra"],["Togo",8.5,1,"Africa/Lome"],["Benin",9.5,2.3,"Africa/Porto-Novo"],["Burkina Faso",12.3,-1.5,"Africa/Ouagadougou"],["Nigeria",9,8,"Africa/Lagos"],["Cameroon",5.5,12.5,"Africa/Douala"],["the Central African Republic",6.5,20.5,"Africa/Bangui"],["Equatorial Guinea",1.6,10.5,"Africa/Malabo"],["Gabon",-0.7,11.7,"Africa/Libreville"],["Congo",-0.5,15,"Africa/Brazzaville"],["DR Congo",-3,23.5,"Africa/Kinshasa"],["Angola",-12,17.5,"Africa/Luanda"],["Zambia",-14,27.5,"Africa/Lusaka"],["Malawi",-13.5,34,"Africa/Blantyre"],["Mozambique",-17,35.5,"Africa/Maputo"],["Zimbabwe",-19,30,"Africa/Harare"],["Botswana",-22,24,"Africa/Gaborone"],["Namibia",-22,17.5,"Africa/Windhoek"],["South Africa",-29,25,"Africa/Johannesburg"],["Lesotho",-29.5,28.2,"Africa/Maseru"],["Eswatini",-26.5,31.5,"Africa/Mbabane"],["Madagascar",-19,46.7,"Indian/Antananarivo"],["Western Sahara",24.5,-13,"Africa/El_Aaiun"]];

  // ---- two palettes: #night (default) and #white ----
  const THEMES = {
    night: { bg: '#0A0908', river: '233,223,203', light: '#FFF1D6', dust: '#C9964F', fire: '#FF5A2E', city: '255,214,150',
      leaf: ['22,58,40', '44,100,64', '112,168,110'], ring: '150,200,150', sand: '214,182,128', bubble: '190,232,200', plume: ['127,176,150', '232,160,118'],
      shade: '0,0,0', shadeMax: 0.5, gold: '255,176,96', goldMax: 0.75, additive: true, text: '#E9DFCB', dim: '#8E8676', sub: '#B9B09E', line: '#3A352D' },
    white: { bg: '#FFFFFF', river: '58,92,112', light: '#0F2E44', dust: '#C98A4E', fire: '#E0553A', city: '196,122,44',
      leaf: ['200,220,176', '126,170,110', '52,112,72'], ring: '70,120,80', sand: '168,124,70', bubble: '96,150,120', plume: ['142,178,160', '240,168,136'],
      shade: '40,52,78', shadeMax: 0.42, gold: '232,146,62', goldMax: 0.6, additive: false, text: '#16202A', dim: '#5B6670', sub: '#38424C', line: '#D5DADF' }
  };
  let T = THEMES.night, themeKey = 'night';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const trail = document.createElement('canvas'), tctx = trail.getContext('2d');
  const leaf = document.createElement('canvas'), lctx = leaf.getContext('2d');
  const shadeCv = document.createElement('canvas'), sctx = shadeCv.getContext('2d');
  const lit = document.createElement('canvas'), litx = lit.getContext('2d'), goldCv = document.createElement('canvas'), duneCv = document.createElement('canvas'), dctx = duneCv.getContext('2d');
  const $now = document.getElementById('now'), $word = document.getElementById('word'), $tip = document.getElementById('tip');
  // checked facts, shown one at a time under the title (sources are linked in the ? panel)
  const FACTS = [
    'Half of the dust in Earth\u2019s air rises from the Sahara and the Sahel.',
    'About 70% of the land that burns on Earth each year burns in Africa.',
    'The Congo rainforest takes in about 600 million tonnes more CO\u2082 a year than it gives out, the strongest tropical carbon sink left.',
    'Saharan dust feeds the Amazon: about 22,000 tonnes of phosphorus cross the Atlantic every year.',
    'About half of the Sahara\u2019s dust lifts from one dry lakebed in Chad, the Bod\u00e9l\u00e9 Depression.'
  ];
  let factI = 0;
  function nextFact() {
    const $f = document.getElementById('fact'); if (!$f) return;
    $f.style.opacity = 0;
    setTimeout(() => { $f.textContent = FACTS[factI % FACTS.length]; factI++; $f.style.opacity = 1; }, reduce.matches ? 0 : 1200);
  }
  const $poem = document.getElementById('poem'), $snd = document.getElementById('snd'), $grain = document.getElementById('grain');
  const $panel = document.getElementById('panel'), $btn = document.getElementById('aboutBtn'), $stamp = document.getElementById('stamp');

  let W = 0, H = 0, DPR = 1, S = 1, OX = 0, OY = 0, K = 1, ready = false;
  let geo, air, fireFeed, embers = [], rivers = [], riverCum = [], riverTotal = 0, landRings = [];
  let plumeSprites = [], particles = [], grains = [], bubbles = [], wetSpots = [], wetCum = [], wetTotal = 0;
  let nearestGrid, dustCum = [], dustTotal = 0, period = 6, nightAt = () => 0, goldAt = () => 0, sunSide = () => 0, sunTimes = () => null, lastShade = 0;
  let hoverRiver = null, introStart = 0, audio = null;
  let flow, ripples = [], rainCum = [], rainTotal = 0, golden = [];
  const px = (lon, lat) => [OX + (lon - BOX.lon0) * S, OY + (BOX.lat1 - lat) * S];
  const unpx = (x, y) => [BOX.lon0 + (x - OX) / S, BOX.lat1 - (y - OY) / S];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => x * x * (3 - 2 * x);

  async function getJSON(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(url); return r.json(); }

  function setTheme(key) {
    themeKey = THEMES[key] ? key : 'night'; T = THEMES[themeKey];
    const r = document.documentElement.style;
    r.setProperty('--ink', T.bg); r.setProperty('--bone', T.text); r.setProperty('--dim', T.dim); r.setProperty('--sub', T.sub); r.setProperty('--line', T.line);
    document.querySelectorAll('.sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === themeKey));
    $grain.style.mixBlendMode = T.additive ? 'screen' : 'multiply'; $grain.style.opacity = T.additive ? '0.05' : '0.028';
    if (ready) { tctx.clearRect(0, 0, W, H); buildLeaves(); lastShade = 0; if (reduce.matches) requestAnimationFrame(frame); }
  }

  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 220; const g = c.getContext('2d'), img = g.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); $grain.style.backgroundImage = `url(${c.toDataURL()})`;
  }

  // ---- the breath you can hear: soft filtered noise that follows the breath (off until asked) ----
  function toggleSound() {
    if (!audio) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const ac = new A(), len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }  // brown-ish noise
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.value = 500;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
      const gain = ac.createGain(); gain.gain.value = 0;
      src.connect(bp).connect(lp).connect(gain).connect(ac.destination); src.start();
      audio = { ac, bp, gain, on: false };
    }
    audio.on = !audio.on;
    (audio.on ? audio.ac.resume() : audio.ac.suspend()).catch(() => {});
    $snd.setAttribute('aria-pressed', audio.on);
  }
  function soundFollow(b, db) {
    if (!audio || !audio.on) return;
    const t = audio.ac.currentTime;
    audio.gain.gain.setTargetAtTime(Math.min(0.22, 0.02 + Math.abs(db) * 0.16), t, 0.08);
    audio.bp.frequency.setTargetAtTime(db >= 0 ? 380 + 520 * b : 300 + 380 * b, t, 0.1);
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const c of [cv, trail, leaf, lit, duneCv]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); tctx.setTransform(DPR, 0, 0, DPR, 0, 0); lctx.setTransform(DPR, 0, 0, DPR, 0, 0); litx.setTransform(DPR, 0, 0, DPR, 0, 0); dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const phone = W < 640;
    const padX = phone ? 16 : 120, padTop = phone ? Math.min(150, H * 0.26) : Math.max(130, H * 0.17), padBot = phone ? Math.min(150, H * 0.23) : 40;
    S = Math.min((W - 2 * padX) / (BOX.lon1 - BOX.lon0), (H - padTop - padBot) / (BOX.lat1 - BOX.lat0));
    OX = (W - (BOX.lon1 - BOX.lon0) * S) / 2;
    OY = padTop + (H - padTop - padBot - (BOX.lat1 - BOX.lat0) * S) / 2;
    K = S / 14;
    buildRivers();
  }

  function buildRivers() {
    rivers = geo.rivers.map(([w, c], id) => {
      const pts = [], cum = [0], ll = []; let len = 0;
      for (let i = 0; i < c.length; i += 2) {
        const p = px(c[i], c[i + 1]); ll.push([c[i], c[i + 1]]);
        if (pts.length) { const q = pts[pts.length - 1]; len += Math.hypot(p[0] - q[0], p[1] - q[1]); cum.push(len); }
        pts.push(p);
      }
      const path = new Path2D(); pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
      const mid = ll[ll.length >> 1];
      return { id, w, pts, cum, len, path, ll, flow: 1, gold: 0, g: -1, rate: rateAt(mid[0], mid[1]), b: 0, db: 0, delay: 0.15 + (1 - Math.min(1, w / 1.5)) * 1.1 + ((id * 9301 + 49297) % 233280) / 233280 * 0.9 };
    }).sort((a, b) => a.w - b.w);
    if (flow) { const byId = new Map(rivers.map((r) => [r.id, r]));
      geo.gauges.forEach((g, k) => { const r = byId.get(g[2]), q = flow.q[k]; if (r && q && q[1] > 0) { r.g = k; r.flow = clamp(Math.pow(q[0] / q[1], 0.42), 0.55, 1.9); } }); }
    riverCum = []; riverTotal = 0;
    for (const r of rivers) { riverTotal += r.len * (0.4 + r.w) * r.flow; riverCum.push(riverTotal); }
    rivers.land = new Path2D();
    for (const c of geo.land) { for (let i = 0; i < c.length; i += 2) { const q = px(c[i], c[i + 1]); i ? rivers.land.lineTo(q[0], q[1]) : rivers.land.moveTo(q[0], q[1]); } rivers.land.closePath(); }
    rivers.lakes = geo.lakes.map((c) => { const p = new Path2D(); for (let i = 0; i < c.length; i += 2) { const q = px(c[i], c[i + 1]); i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]); } p.closePath(); return p; });
  }

  const pickWeighted = (cum, total) => { const x = Math.random() * total; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return lo; };
  function onLand(lon, lat) {
    let hit = false;
    for (const r of landRings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  // ---- air grid: nearest point on a 1° raster ----
  const rateOf = (pm) => clamp(8 + (pm - 8) / 3, 8, 18);
  let rateGrid = null;
  const rateAt = (lon, lat) => { const nx = BOX.lon1 - BOX.lon0, i = clamp(Math.floor(lon - BOX.lon0), 0, nx - 1), j = clamp(Math.floor(BOX.lat1 - lat), 0, BOX.lat1 - BOX.lat0 - 1); return rateGrid ? rateGrid[j * nx + i] : 10; };
  function buildGrid() {
    const pts = air.points, nx = BOX.lon1 - BOX.lon0, ny = BOX.lat1 - BOX.lat0;
    nearestGrid = new Int16Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const lat = BOX.lat1 - j - 0.5, lon = BOX.lon0 + i + 0.5; let best = 0, bd = 1e9;
      for (let k = 0; k < pts.length; k++) { const d = (pts[k][0] - lat) ** 2 + (pts[k][1] - lon) ** 2; if (d < bd) { bd = d; best = k; } }
      nearestGrid[j * nx + i] = best;
    }
    dustCum = []; dustTotal = 0;
    for (const p of pts) { dustTotal += Math.max(0, p[2] - 25) ** 1.4; dustCum.push(dustTotal); }
    rainCum = []; rainTotal = 0;
    for (const p of pts) { rainTotal += (p[7] || 0) > 0.1 ? p[7] : 0; rainCum.push(rainTotal); }
    const meanPM = pts.reduce((s, p) => s + p[3], 0) / pts.length;
    const rate = rateOf(meanPM);
    period = 60 / rate; air.rate = Math.round(rate);
    // every place breathes at its own pace: smoothed local PM2.5 on a 1° grid
    rateGrid = new Float32Array(nx * ny); let fast = null;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let pm = 0, n = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const ii = clamp(i + di, 0, nx - 1), jj = clamp(j + dj, 0, ny - 1); pm += pts[nearestGrid[jj * nx + ii]][3]; n++; }
      const r = rateOf(pm / n); rateGrid[j * nx + i] = r;
      if (!fast || r > fast[0]) fast = [r, BOX.lat1 - j - 0.5, BOX.lon0 + i + 0.5];
    }
    const worst = pts.reduce((m, p) => (p[3] > m[3] ? p : m), pts[0]);
    air.fastest = [Math.round(rateOf(worst[3])), worst[0], worst[1]];
  }
  function airAt(lon, lat) {
    const i = Math.floor(lon - BOX.lon0), j = Math.floor(BOX.lat1 - lat), nx = BOX.lon1 - BOX.lon0;
    if (i < 0 || j < 0 || i >= nx || j >= BOX.lat1 - BOX.lat0) return null;
    return air.points[nearestGrid[j * nx + i]];
  }
  // wet ground (soil moisture, m³/m³) → 0..1 "how alive"
  function wetAt(lon, lat) {
    const nx = BOX.lon1 - BOX.lon0, ny = BOX.lat1 - BOX.lat0, fx = lon - BOX.lon0 - 0.5, fy = BOX.lat1 - lat - 0.5;
    const i0 = clamp(Math.floor(fx), 0, nx - 1), j0 = clamp(Math.floor(fy), 0, ny - 1), i1 = Math.min(nx - 1, i0 + 1), j1 = Math.min(ny - 1, j0 + 1), tx = clamp(fx - i0, 0, 1), ty = clamp(fy - j0, 0, 1);
    const v = (i, j) => { const p = air.points[nearestGrid[j * nx + i]]; return p[6] ?? 0.1; };
    const sm = (v(i0, j0) * (1 - tx) + v(i1, j0) * tx) * (1 - ty) + (v(i0, j1) * (1 - tx) + v(i1, j1) * tx) * ty;
    return clamp((sm - 0.07) / 0.27, 0, 1);
  }

  // ---- the leaves: soft watercolour foliage wherever the ground is wet, drawn once ----
  function sprite(rgb) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.55, `rgba(${rgb},.55)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  let landMask = null, maskW = 0, duneGroups = [], ridges = [], ridgeSep = 4, sandDrift = [], dryCum = [], dryTotal = 0, drySpots = [];
  function buildMask() {
    const c = document.createElement('canvas'); maskW = Math.ceil(W); c.width = maskW; c.height = Math.ceil(H);
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fill(rivers.land, 'evenodd');
    landMask = g.getImageData(0, 0, c.width, c.height).data;
  }
  const landAt = (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < maskW && y < H && landMask[(y * maskW + x) * 4 + 3] > 0; };

  // ---- dunes: the dry lands drawn as sand ridges lying across today's wind ----
  function buildDunes() {
    const nx = BOX.lon1 - BOX.lon0, ny = BOX.lat1 - BOX.lat0, ang = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {  // smoothed wind direction on a 1° grid
      let u = 0, v = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const ii = clamp(i + di, 0, nx - 1), jj = clamp(j + dj, 0, ny - 1), p = air.points[nearestGrid[jj * nx + ii]]; u += p[4]; v += p[5];
      }
      if (Math.hypot(u, v) < 1) { u = -1; v = -0.6; }
      ang[j * nx + i] = Math.atan2(-v, u) + Math.PI / 2;  // ridge runs across the wind (screen y points down)
    }
    const field = (x, y) => {
      const [lon, lat] = unpx(x, y), i = clamp(Math.floor(lon - BOX.lon0), 0, nx - 1), j = clamp(Math.floor(BOX.lat1 - lat), 0, ny - 1);
      return ang[j * nx + i] + 0.5 * Math.sin(lon * 0.9 + lat * 0.3) + 0.32 * Math.cos(lat * 1.4 - lon * 0.5) + 0.18 * Math.sin(lon * 2.3 + lat * 1.9);
    };
    const dryAt = (x, y) => { if (!landAt(x, y)) return 0; const [lon, lat] = unpx(x, y); return clamp((0.52 - wetAt(lon, lat)) / 0.46, 0, 1); };
    const sep = Math.max(3.2, 5.2 * K), test = sep * 0.55, step = Math.max(1.2, 1.6 * K), cell = sep;
    const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell), grid = new Map();
    const free = (x, y, own) => {
      const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const b = grid.get((cj + dj) * gw + ci + di); if (!b) continue;
        for (const q of b) if (q[2] !== own && (q[0] - x) ** 2 + (q[1] - y) ** 2 < test * test) return false;
      }
      return true;
    };
    const add = (x, y, own) => { const k = Math.floor(y / cell) * gw + Math.floor(x / cell); let b = grid.get(k); if (!b) grid.set(k, b = []); b.push([x, y, own]); };
    const rnd = mulberry(11); let id = 0; ridges = [];
    for (let sy = sep / 2; sy < H; sy += sep * 1.3) for (let sx = sep / 2; sx < W; sx += sep * 1.3) {
      const x0 = sx + (rnd() - 0.5) * sep, y0 = sy + (rnd() - 0.5) * sep, d0 = dryAt(x0, y0);
      if (d0 < 0.15 || !free(x0, y0, -1)) continue;
      id++; const line = [[x0, y0, d0]]; add(x0, y0, id);
      for (const dir of [1, -1]) {
        let x = x0, y = y0;
        for (let n = 0, max = 18 + Math.floor(rnd() * 30); n < max; n++) {
          const a = field(x, y); x += Math.cos(a) * step * dir; y += Math.sin(a) * step * dir;
          const d = dryAt(x, y); if (d < 0.1 || !free(x, y, id)) break;
          add(x, y, id); dir > 0 ? line.push([x, y, d]) : line.unshift([x, y, d]);
        }
      }
      if (line.length < 4) continue;
      // keep each ridge as a path, so it can march downwind every frame
      const m = line[line.length >> 1], wa = field(m[0], m[1]) - Math.PI / 2, [mlon, mlat] = unpx(m[0], m[1]), aw = airAt(mlon, mlat) || [0, 0, 0, 0, -1, -0.6];
      const full = new Path2D(), core = new Path2D(), c0 = Math.floor(line.length * 0.25), c1 = Math.ceil(line.length * 0.75);
      line.forEach((p, k) => (k ? full.lineTo(p[0], p[1]) : full.moveTo(p[0], p[1])));
      for (let k = c0; k <= c1; k++) (k > c0 ? core.lineTo(line[k][0], line[k][1]) : core.moveTo(line[k][0], line[k][1]));
      const dry = line.reduce((s2, p) => s2 + p[2], 0) / line.length, ws = Math.hypot(aw[4], aw[5]);
      ridges.push({ full, core, dry, ux: Math.cos(wa), uy: Math.sin(wa), seed: rnd(), speed: 0.05 + 0.025 * Math.min(ws, 10), lon: mlon, lat: mlat, night: 0, gold: 0 });
    }
    ridgeSep = sep;
    // batch: ridges with the same phase, direction, speed and dryness move as one shape
    const groups = new Map();
    for (const r of ridges) {
      const sb = Math.floor(r.seed * 12), db = Math.round(((Math.atan2(r.uy, r.ux) + Math.PI) / (2 * Math.PI)) * 12) % 12, vb = r.speed < 0.12 ? 0 : r.speed < 0.2 ? 1 : 2, yb = r.dry < 0.55 ? 0 : 1;
      const rr = rateAt(r.lon, r.lat), rb = rr < 11 ? 0 : rr < 15 ? 1 : 2;
      const key = (((sb * 12 + db) * 3 + vb) * 2 + yb) * 3 + rb;
      let g = groups.get(key);
      if (!g) { const ang = (db / 12) * 2 * Math.PI - Math.PI; groups.set(key, g = { full: new Path2D(), core: new Path2D(), seed: (sb + 0.5) / 12, rate: [9, 13, 17][rb], speed: [0.08, 0.15, 0.24][vb], dry: yb ? 0.8 : 0.4, ux: Math.cos(ang), uy: Math.sin(ang) }); }
      g.full.addPath(r.full); g.core.addPath(r.core);
    }
    duneGroups = [...groups.values()];
    // a fine scatter of sand grains between the ridges, and the places sand can lift from
    lctx.fillStyle = `rgba(${T.sand},${T.additive ? 0.28 : 0.35})`; drySpots = []; dryCum = []; dryTotal = 0;
    for (let n = 0; n < 7000; n++) {
      const x = rnd() * W, y = rnd() * H, d = dryAt(x, y); if (d <= 0.2) continue;
      if (rnd() < d * 0.8) lctx.fillRect(x, y, 0.8, 0.8);
      drySpots.push([x, y]); dryTotal += d; dryCum.push(dryTotal);
    }
  }

  function buildLeaves() {
    lctx.clearRect(0, 0, W, H);
    if (!landMask) buildMask();
    buildDunes();
    const sp = T.leaf.map(sprite), rnd = mulberry(7); plumeSprites = T.plume.map(sprite);
    const blob = (s, x, y, r, a) => { lctx.globalAlpha = a; lctx.drawImage(s, x - r, y - r, 2 * r, 2 * r); };
    // 1. mass of the forests
    wetSpots = []; wetCum = []; wetTotal = 0;
    for (let n = 0; n < 9000; n++) {
      const lon = BOX.lon0 + rnd() * (BOX.lon1 - BOX.lon0), lat = BOX.lat0 + rnd() * (BOX.lat1 - BOX.lat0);
      const [x, y] = px(lon, lat); if (!landAt(x, y)) continue;
      const w = wetAt(lon, lat); if (w < 0.05) continue;
      if (rnd() < w ** 1.2) blob(sp[0], x, y, (10 + 22 * w) * K, 0.10 + 0.16 * w);
      if (rnd() < w ** 1.8) blob(sp[1], x, y, (5 + 12 * w) * K, 0.10 + 0.2 * w);
      if (rnd() < w ** 2.6 * 0.6) blob(sp[2], x, y, (3 + 6 * w) * K, 0.12 + 0.25 * w);
      wetSpots.push([x, y]); wetTotal += w ** 2; wetCum.push(wetTotal);
    }
    // 2. leaves gather along the rivers
    for (const r of rivers) {
      for (let i = 0; i < r.ll.length; i++) {
        const [lon, lat] = r.ll[i], w = wetAt(lon, lat); if (w < 0.08) continue;
        const [x, y] = r.pts[i];
        blob(sp[1], x + (rnd() - 0.5) * 8 * K, y + (rnd() - 0.5) * 8 * K, (4 + 10 * w + r.w * 6) * K, 0.08 + 0.16 * w);
      }
    }
    // 3. cells and rings, like plant tissue
    lctx.globalAlpha = 1;
    for (let n = 0; n < 2600; n++) {
      if (!wetSpots.length) break;
      const [x0, y0] = wetSpots[pickWeighted(wetCum, wetTotal)], x = x0 + (rnd() - 0.5) * 14 * K, y = y0 + (rnd() - 0.5) * 14 * K;
      lctx.fillStyle = `rgba(${T.leaf[2]},${0.25 + 0.4 * rnd()})`; lctx.beginPath(); lctx.arc(x, y, (0.5 + rnd() * 1.3) * K, 0, 7); lctx.fill();
      if (rnd() < 0.05) { lctx.strokeStyle = `rgba(${T.ring},${0.12 + 0.18 * rnd()})`; lctx.lineWidth = 0.6; lctx.beginPath(); lctx.arc(x, y, (4 + rnd() * 16) * K, 0, 7); lctx.stroke(); }
    }
    lctx.globalAlpha = 1;
    shadeLeaves();
  }
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---- real daylight: where the sun is right now ----
  function sunNow() {
    const d = new Date(), start = Date.UTC(d.getUTCFullYear(), 0, 0), doy = (d - start) / 864e5, R = Math.PI / 180;
    const decl = -23.44 * Math.cos((2 * Math.PI * (doy + 10)) / 365) * R;
    const B = 2 * Math.PI * (doy - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const utcH = d.getUTCHours() + d.getUTCMinutes() / 60, subLon = (12 - utcH - eot / 60) * 15;
    const cosz = (lon, lat) => { const f = lat * R; return Math.sin(f) * Math.sin(decl) + Math.cos(f) * Math.cos(decl) * Math.cos((lon - subLon) * R); };
    nightAt = (lon, lat) => smooth(clamp((0.06 - cosz(lon, lat)) / 0.2, 0, 1));
    goldAt = (lon, lat) => { const c = cosz(lon, lat); return c < -0.14 ? 0 : Math.exp(-(((c - 0.01) / 0.075) ** 2)); };
    sunSide = (lon) => (((lon - subLon + 540) % 360) - 180 > 0 ? 1 : -1);  // 1: evening side, -1: morning side
    sunTimes = (lon, lat) => {
      const f = lat * R, h = (Math.sin(-0.833 * R) - Math.sin(f) * Math.sin(decl)) / (Math.cos(f) * Math.cos(decl));
      if (h <= -1 || h >= 1) return null;
      const H0 = Math.acos(h) / R / 15, noon = 12 - lon / 15 - eot / 60, day0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      return [day0 + (noon - H0) * 36e5, day0 + (noon + H0) * 36e5];
    };
    for (const r of rivers) { const m = r.ll[r.ll.length >> 1]; r.gold = goldAt(m[0], m[1]); }
    for (const r of ridges) { r.night = nightAt(r.lon, r.lat); r.gold = goldAt(r.lon, r.lat); }
    golden = geo.cities.filter((c) => goldAt(c[1], c[0]) > 0.55).sort((x, y) => y[2] - x[2]).slice(0, 4);
    const gw = 120, gh = Math.max(40, Math.round(120 * H / W)); shadeCv.width = gw; shadeCv.height = gh;
    const img = sctx.createImageData(gw, gh), goldImg = sctx.createImageData(gw, gh), [r, g, b] = T.shade.split(',').map(Number), [gr, gg, gb] = T.gold.split(',').map(Number);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const [lon, lat] = unpx((i + 0.5) * W / gw, (j + 0.5) * H / gh), k = (j * gw + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = Math.round(255 * T.shadeMax * nightAt(lon, lat));
      const gk = (j * gw + i) * 4, ga = T.goldMax * goldAt(lon, lat); goldImg.data[gk] = gr; goldImg.data[gk + 1] = gg; goldImg.data[gk + 2] = gb; goldImg.data[gk + 3] = Math.round(255 * ga);
    }
    sctx.putImageData(img, 0, 0);
    goldCv.width = gw; goldCv.height = gh; goldCv.getContext('2d').putImageData(goldImg, 0, 0);
    shadeLeaves();
  }
  // night darkens the leaves only, so the page itself stays pure black or pure white
  function shadeLeaves() {
    litx.globalCompositeOperation = 'source-over'; litx.clearRect(0, 0, W, H); litx.drawImage(leaf, 0, 0, W, H);
    if (!shadeCv.width) return;
    litx.globalCompositeOperation = 'source-atop'; litx.imageSmoothingEnabled = true; litx.drawImage(shadeCv, 0, 0, W, H);
    if (goldCv.width) litx.drawImage(goldCv, 0, 0, W, H);
    litx.globalCompositeOperation = 'source-over';
  }

  // ---- particles ----
  function spawnParticle(p) { p.r = pickWeighted(riverCum, riverTotal); p.s = Math.random(); p.v = 0.6 + Math.random() * 0.9; p.a = 0.3 + Math.random() * 0.7; return p; }
  function riverPoint(r, s) {
    const d = s * r.len, cum = r.cum; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
    const i = Math.max(1, lo), t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = r.pts[i - 1], b = r.pts[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function spawnGrain(g) {
    if (!dustTotal) { g.life = 0; return g; }
    const p = air.points[pickWeighted(dustCum, dustTotal)];
    g.lat = p[0] + (Math.random() - 0.5) * 3.2; g.lon = p[1] + (Math.random() - 0.5) * 3.2;
    g.age = 0; g.life = 4 + Math.random() * 7; g.k = 0.6 + Math.random() * 0.8; return g;
  }
  // forests breathe out in daylight only: bubbles rise from wet ground where the sun is up
  function spawnBubble(o, t = 0) {
    o.life = 0;
    if (!wetSpots.length) return o;
    for (let tries = 0; tries < 6; tries++) {
      const [x, y] = wetSpots[pickWeighted(wetCum, wetTotal)], [lon, lat] = unpx(x, y);
      if (nightAt(lon, lat) > 0.5) continue;
      if (!reduce.matches && Math.random() > 0.12 + 1.2 * Math.max(0, -breathAt(t, rateAt(lon, lat))[1])) continue;
      o.x = x + (Math.random() - 0.5) * 10 * K; o.y = y; o.age = 0; o.life = 3 + Math.random() * 4; o.r = (1.2 + Math.random() * 3.2) * K; o.v = (6 + Math.random() * 10) * K; o.ph = Math.random() * 6;
      return o;
    }
    return o;
  }
  const regionOf = (lat, lon) => { let b = REGIONS[0], bd = 1e9; for (const r of REGIONS) { const d = (r[1] - lat) ** 2 + (r[2] - lon) ** 2; if (d < bd) { bd = d; b = r; } } return b; };
  const region = (lat, lon) => regionOf(lat, lon)[0];
  function spawnRipple(o) {
    const p = air.points[pickWeighted(rainCum, rainTotal)], [x, y] = px(p[1] + (Math.random() - 0.5) * 4.6, p[0] + (Math.random() - 0.5) * 4.6);
    o.x = x; o.y = y; o.age = 0; o.life = 1.4 + Math.random() * 1.2; o.r = (5 + Math.min(10, p[7] * 1.8) + Math.random() * 5) * K; return o;
  }
  const tzOf = (lat, lon) => { const r = regionOf(lat, lon); return r[0] === 'DR Congo' && lon > 23 ? 'Africa/Lubumbashi' : r[3]; };
  const clock = (ms, tz) => { try { return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: tz }); } catch (e) { return ''; } };
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  // ---- the breath: inhale 40% of the cycle, exhale 60% ----
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const shape = (p) => (p < 0.4 ? ease(p / 0.4) : 1 - ease((p - 0.4) / 0.6));
  const breath = (t) => shape((t / period) % 1);
  // local breath: value and speed of change for a place breathing `rate` times a minute
  const breathAt = (t, rate) => { const p = (t * rate / 60) % 1, e = 0.004; return [shape(p), (shape((p + e) % 1) - shape(p)) / e * rate / 60]; };
  let hoverRate = 0;

  let last = 0, t0 = performance.now(), prevB = 0, lastWord = '', avgDt = 1 / 60, lite = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    // a slow device gets a lighter breath: fewer particles, thinner dunes
    avgDt = avgDt * 0.97 + dt * 0.03;
    if (!lite && now - t0 > 6000 && avgDt > 1 / 28) { lite = true; particles.length >>= 1; grains.length >>= 1; sandDrift.length >>= 1; bubbles.length >>= 1; }
    const t = reduce.matches ? period * 0.35 : (now - t0) / 1000;
    const b = breath(t), db = reduce.matches ? 0 : (b - prevB) / (dt || 1 / 60); prevB = b;
    if (now - lastShade > 30000 || !lastShade) { sunNow(); if (ready) sentence(); lastShade = now; }
    draw(b, db, dt, t);
    const [hb, hdb] = hoverRate && !reduce.matches ? breathAt(t, hoverRate) : [b, db];
    soundFollow(hb, hdb);
    const word = hdb >= 0 ? 'inhale' : 'exhale';
    if (word !== lastWord) { $word.textContent = word; lastWord = word; }
    $word.style.opacity = (0.35 + 0.65 * Math.min(1, Math.abs(hdb) * 1.2)).toFixed(2);
    if (!reduce.matches) requestAnimationFrame(frame);
  }

  function draw(b, db, dt, t) {
    const ex = Math.max(0, -db), still = reduce.matches;
    const intro = still ? 99 : (performance.now() - introStart) / 1000, fade = smooth(clamp((intro - 1.6) / 2.2, 0, 1));
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = `rgba(0,0,0,${still ? 1 : 0.085})`; tctx.fillRect(0, 0, W, H);
    tctx.globalCompositeOperation = T.additive ? 'lighter' : 'source-over';

    ctx.globalAlpha = 1; ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);

    // leaves swell as the lungs fill
    const [cx, cy] = px(20, 2), s = 1 + 0.016 * b;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    ctx.globalAlpha = (0.82 + 0.18 * b) * fade; ctx.drawImage(lit, 0, 0, W, H);
    // dunes march downwind: each ridge rolls forward one spacing, fading in and out like a wave
    dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H); dctx.lineCap = 'round'; dctx.lineJoin = 'round';
    const dk = T.additive ? 0.5 : 0.58, lw = Math.max(0.5, 0.55 * K + 0.25), lwc = Math.max(0.7, 1.0 * K + 0.3);
    for (const g of duneGroups) {
      const f = still ? 0.5 : (t * g.speed + g.seed) % 1, off = (f - 0.5) * ridgeSep * 1.7, gb = still ? 0.6 : breathAt(t, g.rate)[0], a = g.dry * Math.sin(Math.PI * f) * dk * fade * (0.7 + 0.45 * gb);
      if (a < 0.02) continue;
      const dx = g.ux * off, dy = g.uy * off; dctx.translate(dx, dy);
      if (!lite) { dctx.strokeStyle = `rgba(${T.sand},${a * 0.45})`; dctx.lineWidth = lw; dctx.stroke(g.full); }
      dctx.strokeStyle = `rgba(${T.sand},${a})`; dctx.lineWidth = lwc; dctx.stroke(g.core);
      dctx.translate(-dx, -dy);
    }
    if (shadeCv.width) { dctx.globalCompositeOperation = 'source-atop'; dctx.imageSmoothingEnabled = true; dctx.drawImage(shadeCv, 0, 0, W, H); if (goldCv.width) dctx.drawImage(goldCv, 0, 0, W, H); }
    ctx.globalAlpha = 1; ctx.drawImage(duneCv, 0, 0, W, H);
    ctx.restore(); ctx.globalAlpha = 1;

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(${T.river},${0.03 + 0.1 * b})`;
    for (const r of rivers) { if (still) { r.b = 0.6; r.db = 0; } else [r.b, r.db] = breathAt(t, r.rate); }
    for (const r of rivers) if (r.w >= 0.4) { ctx.strokeStyle = `rgba(${T.river},${0.03 + 0.1 * r.b})`; ctx.lineWidth = (2 + r.w * 9) * K * r.flow * (0.8 + 0.5 * r.b); ctx.stroke(r.path); }
    const revealing = intro < 5;
    for (const r of rivers) {
      if (revealing) { const p = smooth(clamp((intro - r.delay) / 1.9, 0, 1)); if (p <= 0) continue; ctx.setLineDash([r.len, r.len]); ctx.lineDashOffset = r.len * (1 - p); }
      ctx.lineWidth = Math.max(0.5, (0.35 + r.w * 2.3) * K * r.flow * (0.88 + 0.22 * r.b));
      ctx.strokeStyle = `rgba(${T.river},${Math.min(1, 0.42 + r.w * 0.35 + 0.22 * r.b)})`;
      ctx.stroke(r.path);
      if (r.gold > 0.12) { ctx.strokeStyle = `rgba(${T.gold},${0.85 * r.gold})`; ctx.stroke(r.path); }
    }
    if (revealing) { ctx.setLineDash([]); ctx.lineDashOffset = 0; }
    if (hoverRiver) {  // the river under the pointer lights up
      ctx.strokeStyle = `rgba(${T.gold},.95)`; ctx.lineWidth = Math.max(1.6, (1.2 + hoverRiver.w * 3) * K * hoverRiver.flow); ctx.stroke(hoverRiver.path);
    }
    ctx.fillStyle = `rgba(${T.river},${0.05 + 0.05 * b})`; ctx.strokeStyle = `rgba(${T.river},${0.5 + 0.2 * b})`; ctx.lineWidth = Math.max(0.6, 0.9 * K);
    ctx.globalAlpha = fade; for (const l of rivers.lakes) { ctx.fill(l); ctx.stroke(l); } ctx.globalAlpha = 1;

    // breath light in the rivers: inland on the inhale, out to sea on the exhale
    for (const p of particles) {
      const r = rivers[p.r];
      p.s += ((-r.db * 38 * K * p.v) + (still ? 0 : 1.5 * K * p.v)) * Math.sqrt(r.flow) * dt / r.len;
      if (p.s < 0 || p.s > 1) { spawnParticle(p); continue; }
      const [x, y] = riverPoint(r, p.s);
      tctx.fillStyle = r.gold > 0.25 ? `rgb(${T.gold})` : T.light;
      tctx.globalAlpha = p.a * (0.18 + 0.8 * Math.min(1, Math.abs(r.db) * 1.1));
      const sz = (0.7 + r.w * 0.9) * K; tctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
    // sand streaming across the dunes with today's wind
    tctx.fillStyle = `rgb(${T.sand})`;
    for (const g of sandDrift) {
      if (!g.life || (g.age += dt) > g.life) { if (dryTotal) { const p = drySpots[pickWeighted(dryCum, dryTotal)]; g.x = p[0]; g.y = p[1]; g.age = 0; g.life = 1.2 + Math.random() * 2; } continue; }
      const [lon, lat] = unpx(g.x, g.y), a = airAt(lon, lat); if (!a) { g.life = 0; continue; }
      const lex = still ? 0 : Math.max(0, -breathAt(t, rateAt(lon, lat))[1]), sp = 1.6 * K * (1 + 0.6 * lex); g.x += a[4] * sp * dt; g.y -= a[5] * sp * dt;
      if (!landAt(g.x, g.y)) { g.life = 0; continue; }
      tctx.globalAlpha = 0.22 * Math.sin(Math.PI * g.age / g.life) * fade * (T.additive ? 1 : 1.4); tctx.fillRect(g.x, g.y, 0.9, 0.9);
    }
    // dust on today's wind
    tctx.fillStyle = T.dust;
    for (const g of grains) {
      if (g.life <= 0 || (g.age += dt) > g.life) { spawnGrain(g); continue; }
      const a = airAt(g.lon, g.lat);
      if (!a) { g.life = 0; continue; }
      const push = 0.11 * (1 + 0.8 * (still ? 0 : Math.max(0, -breathAt(t, rateAt(g.lon, g.lat))[1])));
      g.lon += a[4] * push * g.k * dt; g.lat += a[5] * push * g.k * dt;
      const [x, y] = px(g.lon, g.lat), life = 1 - g.age / g.life;
      tctx.globalAlpha = Math.min(0.42, Math.max(0, a[2] - 25) / 900) * life * Math.min(1, g.age * 2) * (T.additive ? 1 : 1.6);
      tctx.fillRect(x, y, 1.2, 1.2);
    }
    tctx.globalAlpha = 1;
    ctx.globalAlpha = fade; ctx.drawImage(trail, 0, 0, W, H); ctx.globalAlpha = 1;

    // bubbles: the forests breathing out
    ctx.lineWidth = 0.8;
    for (const o of bubbles) {
      if (!o.life || (o.age += dt) > o.life) { if (fade > 0.9 && Math.random() < (still ? 1 : 0.2)) spawnBubble(o, t); continue; }
      o.y -= o.v * dt; const x = o.x + Math.sin(o.ph + o.age * 1.6) * 3 * K, f = Math.sin(Math.PI * o.age / o.life);
      ctx.strokeStyle = `rgba(${T.bubble},${0.55 * f})`; ctx.fillStyle = `rgba(${T.bubble},${0.12 * f})`;
      ctx.beginPath(); ctx.arc(x, o.y, o.r * (0.8 + 0.4 * o.age / o.life), 0, 7); ctx.fill(); ctx.stroke();
    }

    // night falls where it really is night

    // rain falling right now: rings on the water
    ctx.lineWidth = 0.8;
    for (const o of ripples) {
      if (!o.life || (o.age += dt) > o.life) { if (rainTotal && fade > 0.9 && Math.random() < (still ? 1 : 0.12)) spawnRipple(o); continue; }
      const u = o.age / o.life;
      for (const k of [1, 0.55]) { ctx.strokeStyle = `rgba(${T.river},${0.7 * (1 - u) * k})`; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * u * k + 0.5, 0, 7); ctx.stroke(); }
    }

    // city lights, only in the dark
    for (const c of geo.cities) {
      const n = nightAt(c[1], c[0]) * fade; if (n < 0.25) continue;
      const [x, y] = c.p, tw = 0.75 + 0.25 * Math.sin(t * 1.3 + c[1]);
      ctx.fillStyle = `rgba(${T.city},${(T.additive ? 0.85 : 0.7) * n * tw})`;
      const cb = still ? 0.6 : breathAt(t, c.rate)[0];
      ctx.beginPath(); ctx.arc(x, y, (0.5 + Math.log10(c[2]) * 0.32) * K * (T.additive ? 1 : 0.9) * (0.8 + 0.4 * cb), 0, 7); ctx.fill();
      if (T.additive && c[2] > 1.5e6) { ctx.fillStyle = `rgba(${T.city},${0.08 * n})`; ctx.beginPath(); ctx.arc(x, y, 6 * K, 0, 7); ctx.fill(); }
    }

    // golden hour: the towns where the sun is rising or setting right now
    if (golden.length && fade > 0.5) {
      ctx.font = `italic ${Math.max(12, 15 * K)}px 'Instrument Serif', Georgia, serif`; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const placed = [];
      for (const c of golden) { const [x, y] = c.p, a = goldAt(c[1], c[0]); if (placed.some(([px2, py2]) => Math.abs(px2 - x) < 90 && Math.abs(py2 - y) < 18)) continue; placed.push([x, y]); ctx.fillStyle = `rgba(${T.gold},${0.95 * a})`; ctx.beginPath(); ctx.arc(x, y, 2 * K, 0, 7); ctx.fill(); ctx.strokeStyle = T.bg; ctx.globalAlpha = 0.85 * a; ctx.lineWidth = 3.5; ctx.strokeText(c[3], x + 7 * K, y); ctx.globalAlpha = 1; ctx.fillText(c[3], x + 7 * K, y); }
    }

    // fires
    if (embers.length) {
      ctx.fillStyle = T.fire;
      for (let gi = 0; gi < 8; gi++) {
        ctx.globalAlpha = (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * (2.1 + gi * 0.37) + gi * 1.7)) * (0.7 + 0.3 * b)) * fade;
        for (let i = gi; i < embers.length; i += 8) { const f = embers[i]; const sz = Math.min(3.2, 1 + f[2] / 60) * Math.max(0.8, K); ctx.fillRect(f[3] - sz / 2, f[4] - sz / 2, sz, sz); }
      }
      ctx.globalAlpha = 1;
    }

    // two breaths leave through the windpipe, the Nile delta, and rise like smoke
    const [dx, dy] = px(DELTA[1], DELTA[0]), top = -40, span = dy - top, strength = (0.35 + 0.65 * Math.min(1, ex * 1.4 + 0.25 * (1 - b))) * fade;
    for (let side = 0; side < 2; side++) {
      const lean = side ? 1 : -0.8, sp = plumeSprites[side];
      for (let k = 0; k < 16; k++) {  // haze
        const u = k / 15, y = dy - u * span, x = dx + lean * 110 * K * u * u + Math.sin(u * 3 - t * 0.5 + side * 2) * 14 * u * K, r = (8 + 80 * u) * K;
        ctx.globalAlpha = (0.05 + 0.05 * (1 - u)) * strength; ctx.drawImage(sp, x - r, y - r, 2 * r, 2 * r);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 44; i++) {  // threads
        const o = (i / 43 - 0.5) * 2, ph = i * 0.61 + side * 2.3, w = 0.6 + 0.4 * Math.sin(ph * 3);
        ctx.strokeStyle = `rgba(${T.plume[side]},${(0.05 + 0.09 * Math.abs(Math.sin(i * 1.7))) * strength})`;
        ctx.lineWidth = (0.5 + (i % 4) * 0.25) * Math.max(0.8, K); ctx.beginPath();
        for (let k = 0; k <= 40; k++) {
          const u = k / 40, y = dy - u * span, spread = (3 + 150 * Math.pow(u, 1.6)) * K * (0.9 + 0.25 * (1 - b));
          const x = dx + lean * 110 * K * u * u + o * spread * w + Math.sin(u * 6 - t * 0.9 + ph) * (2 + 24 * u) * K + Math.sin(u * 2.2 - t * 0.35 + ph * 1.3) * 12 * u * K;
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }

    // Muqdisho
    const [mx, my] = px(MOG[1], MOG[0]);
    ctx.strokeStyle = T.fire; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.arc(mx, my, 6 + 2 * b, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }

  function place() {
    // Keep the strongest ember where nearby detections share the same screen space.
    const firePixels = new Map();
    for (const [lat, lon, power] of fireFeed.fires) {
      if (!onLand(lon, lat)) continue;
      const [x, y] = px(lon, lat);
      const cell = `${Math.floor(x / 3)},${Math.floor(y / 3)}`;
      if (!firePixels.has(cell) || firePixels.get(cell)[2] < power) firePixels.set(cell, [lat, lon, power, x, y]);
    }
    embers = [...firePixels.values()];
    for (const c of geo.cities) { c.p = px(c[1], c[0]); c.rate = rateAt(c[1], c[0]); }
  }

  function sentence() {
    const pts = air.points; let top = pts[0];
    for (const p of pts) if (p[2] > top[2]) top = p;
    const feeds = [['Air', air, 3], ['Rivers', flow, 48], ['Fire', fireFeed, 18]];
    const statuses = feeds.map(([label, feed, hours]) => [label, snapshotStatus(feed, hours), snapshotTime(feed)]);
    const facts = [snapshotTime(air)];
    if (top[2] > 60) facts.push(`dust <b>${Math.round(top[2])}</b> µg/m³ over ${region(top[0], top[1])}`);
    if (fireFeed.fires.length) facts.push(`<b>${fireFeed.fires.length.toLocaleString()}</b> heat-detection cells`);
    facts.push(`<b>${air.rate}</b> breaths a minute`);
    for (const state of ['Sample', 'Delayed']) {
      const affected = statuses.filter(([, status]) => status === state).map(([label]) => label.toLowerCase());
      if (affected.length) facts.push(`${state} ${affected.join(', ')}`);
    }
    $now.innerHTML = facts.join(' · ');
    $stamp.textContent = statuses.map(([label, status, time]) => `${label} ${status.toLowerCase()} (${time})`).join(' · ');
    poem(top);
  }

  // a poem written by today's data, four lines and a refrain
  function poem(top) {
    const lines = [];
    const north = air.points.filter((p) => p[0] > 10), harm = north.length && north.reduce((s, p) => s + p[5], 0) / north.length < -1;
    if (top[2] > 120) lines.push(harm ? `Dust rides the Harmattan out of ${region(top[0], top[1])}.` : `Dust lifts over ${region(top[0], top[1])}.`);
    else lines.push('The Sahara holds its breath.');
    let big = null; for (const r of rivers) if (r.g >= 0 && r.w >= 0.6 && geo.gauges[r.g][3] && (!big || Math.abs(r.flow - 1) > Math.abs(big.flow - 1))) big = r;
    if (big) { const n = geo.gauges[big.g][3]; lines.push(big.flow > 1.08 ? `The ${n} swells with rain.` : big.flow < 0.92 ? `The ${n} runs thin.` : `The ${n} carries the rain to the sea.`); }
    if (golden.length) lines.push(`The sun ${sunSide(golden[0][1]) > 0 ? 'sets' : 'rises'} over ${golden[0][3]}.`);
    else lines.push(nightAt(MOG[1], MOG[0]) > 0.5 ? 'Night has reached Muqdisho.' : 'Morning light on the Horn.');
    const wet = air.points.filter((p) => (p[7] || 0) > 0.3).sort((x, y) => y[7] - x[7]);
    if (wet.length) lines.push(`Rain falls on ${region(wet[0][0], wet[0][1])}.`);
    else if (fireFeed.fires.length > 500) lines.push('Fire walks the dry grass.');
    const html = lines.map((l) => `<span>${l}</span>`).join('') + '<span class="dash">—</span><span>Africa breathes.</span><span>We breathe with it.</span>';
    if ($poem.dataset.text !== html) { $poem.dataset.text = html; $poem.innerHTML = html; }
  }

  function riverUnder(x, y) {
    let best = null, bd = 64;
    for (const r of rivers) { if (r.g < 0) continue; for (const p of r.pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = r; } } }
    return best;
  }
  let tipTimer;
  const onPoint = (e) => {
    if (!ready) return;
    const [lon, lat] = unpx(e.clientX, e.clientY), r = riverUnder(e.clientX, e.clientY); hoverRiver = r;
    hoverRate = airAt(lon, lat) && landAt(e.clientX, e.clientY) ? rateAt(lon, lat) : 0;
    clearTimeout(tipTimer); if (e.pointerType === 'touch') tipTimer = setTimeout(() => { $tip.style.opacity = 0; hoverRiver = null; }, 3200);
    let html = '';
    if (r) {
      const g = geo.gauges[r.g], q = flow.q[r.g], pc = Math.round((q[0] / q[1] - 1) * 100);
      html = `${g[3] || 'River'}${g[4] ? ' near ' + g[4] : ''} · ${q[0].toLocaleString()} m³/s · ${Math.abs(pc)}% ${pc >= 0 ? 'above' : 'below'} its usual flow`;
    } else if (Math.hypot(lon - MOG[1], lat - MOG[0]) < 1.6) {
      const st = sunTimes(MOG[1], MOG[0]), tz = 'Africa/Mogadishu';
      html = `Muqdisho · ${clock(Date.now(), tz)} · sunset ${st ? clock(st[1], tz) : ''} · no ground sensor yet`;
    } else {
      const a = airAt(lon, lat);
      if (a && Math.hypot(a[0] - lat, a[1] - lon) < 3.2) {
        const tz = tzOf(lat, lon), st = sunTimes(lon, lat), n = nightAt(lon, lat) > 0.5;
        const sun = st ? (n ? ` · sunrise ${clock(st[0] + (Date.now() > st[1] ? 864e5 : 0), tz)}` : ` · sunset ${clock(st[1], tz)}`) : '';
        html = `${region(a[0], a[1])} · ${clock(Date.now(), tz)}${sun} · dust ${Math.round(a[2])} µg/m³ · PM2.5 ${Math.round(a[3])} · breathes ${Math.round(rateAt(lon, lat))}/min${(a[7] || 0) > 0.1 ? ` · rain ${a[7]} mm/h` : ''}`;
      }
    }
    $tip.textContent = html; $tip.style.opacity = html ? 1 : 0;
    $tip.style.left = Math.max(8, Math.min(e.clientX + 14, W - $tip.offsetWidth - 12)) + 'px'; $tip.style.top = Math.max(8, Math.min(e.clientY + 14, H - $tip.offsetHeight - 8)) + 'px';
  };
  cv.addEventListener('pointermove', onPoint); cv.addEventListener('pointerdown', onPoint);
  cv.addEventListener('pointerleave', () => { $tip.style.opacity = 0; hoverRiver = null; hoverRate = 0; });
  $snd.addEventListener('click', toggleSound);
  const setPanel = (o) => { $panel.classList.toggle('open', o); $btn.setAttribute('aria-expanded', o); };
  $btn.addEventListener('click', (e) => { e.stopPropagation(); setPanel(!$panel.classList.contains('open')); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && $panel.classList.contains('open')) { setPanel(false); $btn.focus(); } });
  addEventListener('pointerdown', (e) => { if ($panel.classList.contains('open') && !$panel.contains(e.target) && e.target !== $btn) setPanel(false); });
  document.querySelectorAll('.sw').forEach((b) => b.addEventListener('click', () => { location.hash = b.dataset.t; }));
  addEventListener('hashchange', () => setTheme(location.hash.slice(1)));
  makeGrain(); setTheme(location.hash.slice(1));

  async function start() {
    [geo, air, fireFeed, flow] = await Promise.all([getJSON('data/geo.json'), getJSON('data/air.json'), getJSON('data/fires.json'), getJSON('data/flow.json')]);
    landRings = geo.land;
    layout(); buildGrid(); for (const r of rivers) { const m = r.ll[r.ll.length >> 1]; r.rate = rateAt(m[0], m[1]); } sunNow(); buildLeaves(); place(); sentence(); ready = true; introStart = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('on')));
    const phone = W < 640;
    particles = Array.from({ length: phone ? 700 : 1600 }, () => spawnParticle({}));
    grains = Array.from({ length: phone ? 1200 : 2600 }, () => { const g = spawnGrain({}); g.age = Math.random() * g.life; return g; });
    bubbles = Array.from({ length: phone ? 90 : 220 }, () => ({ life: 0 }));
    ripples = Array.from({ length: phone ? 50 : 120 }, () => ({ life: 0 }));
    sandDrift = Array.from({ length: phone ? 400 : 900 }, () => ({ life: 0 }));
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); landMask = null; buildLeaves(); place(); lastShade = 0; if (reduce.matches) requestAnimationFrame(frame); }, 150); });
    reduce.addEventListener('change', () => { t0 = performance.now(); requestAnimationFrame(frame); });
    if (reduce.matches) { for (let i = 0; i < 40; i++) draw(0.6, 0, 0.05, 0); frame(performance.now()); }
    else requestAnimationFrame(frame);
    nextFact(); setInterval(nextFact, 11000);
    window.__ready = true;
  }
  start().catch((e) => { $now.textContent = 'The data could not be loaded.'; console.error(e); });
})();
