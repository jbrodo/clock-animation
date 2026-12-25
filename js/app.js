/* Scena, capitoli legati allo scroll (GSAP + Lenis), testo e tracciati (anime.js), comandi. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D = PI / 180;
const nf = (n, d = 0) => n.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const secs = $$('main section'), panels = $$('.panel');
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/* ---------- navigazione: la minuteria ferroviaria ---------- */
const NAV = ['Orologio', 'Esploso', 'Energia', 'Treno', 'Scappamento', 'Bilanciere', 'Minuteria', 'Officina'];
$('#track').innerHTML = secs.map((s, i) => `<a href="#${s.id}" aria-label="${NAV[i]}"><span>${NAV[i]}</span></a>`).join('');
const links = $$('#track a');
let lenis = null;
if (!calm) { lenis = new Lenis({ lerp: .11 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const s = $(a.getAttribute('href')); if (!s) return;
  e.preventDefault(); const y = s.offsetTop; lenis ? lenis.scrollTo(y, { duration: 1.8 }) : scrollTo(0, y);
});

/* ---------- titoli che si compongono lettera per lettera ---------- */
const titles = $$('h1,h2').map(h => {
  const txt = h.textContent; h.setAttribute('aria-label', txt);
  h.innerHTML = txt.split(' ').map(w => `<b aria-hidden="true">${[...w].map(c => `<i>${c}</i>`).join('')}</b>`).join(' '); return h;
});
const reveal = i => {
  if (calm) return; const ch = titles[i].querySelectorAll('i');
  anime.animate(ch, { translateY: ['.55em', 0], rotate: [() => (Math.random() - .5) * 50, 0], scale: [.6, 1], opacity: [.15, 1], duration: 900, delay: anime.stagger(16), ease: 'outElastic(1,.75)' });
  const n = panels[i].querySelector('[data-n]');
  if (n) { const o = { v: 0 }; anime.animate(o, { v: +n.dataset.n, duration: 1300, ease: 'outExpo', onUpdate: () => n.textContent = nf(Math.round(o.v)) }); }
};
if (!calm && matchMedia('(hover:hover)').matches) { const c = $('.cta');                    // bottone magnetico
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); gsap.to(c, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .3 }); });
  c.addEventListener('pointerleave', () => gsap.to(c, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.4)' })); }

/* ---------- stato comune ---------- */
const now = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
const st = { t: now(), speed: 1, run: calm ? 0 : 1, playing: !calm, charge: 32, setMin: 0, amp: 0, chapter: 0, boom: 0, vx: .42, vy: -.5, intro: 1 };
let resync = null;
const press = (box, b) => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
const setSpeed = v => { st.speed = v; for (const id of ['#slow', '#speeds']) press($(id), $(id).querySelector(`[data-s="${String(v).replace(/^0/, '')}"]`)); };
$$('[data-s]').forEach(b => b.onclick = () => { setSpeed(+b.dataset.s); play(true); });
const play = v => { st.playing = v; const b = $('#play'); b.textContent = v ? 'Pausa' : 'Avvia'; b.setAttribute('aria-pressed', v); };
$('#play').onclick = () => play(!st.playing); play(st.playing);
const ampOf = h => h <= 0 ? 0 : 165 + 125 * (1 - Math.exp(-h / 9)) + h * .4;                  // gradi, andamento indicativo
const toNow = () => { if (resync) resync.kill(); const o = { k: 0 }, a = st.t, m = st.setMin; if (Math.abs(a - now()) < .5 && !m) return; const wrap = m > 360 ? 720 : 0;
  resync = gsap.to(o, { k: 1, duration: calm ? 0 : 1.6, ease: 'power3.inOut', onUpdate: () => { st.t = a + (now() - a) * o.k; st.setMin = m + (wrap - m) * o.k; }, onComplete: () => { st.setMin = 0; resync = null; syncTime(); } }); };

/* carica */
const chart = $('#ampChart'), drawChart = () => {
  const w = chart.clientWidth, h = chart.clientHeight; if (!w) return; const X = v => v / 40 * w, Y = v => h - 18 - v / 330 * (h - 26); let d = '';
  for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${X(i / 2 || .01).toFixed(1)} ${Y(ampOf(i / 2)).toFixed(1)}`;
  const c = st.charge, a = ampOf(c);
  chart.innerHTML = `<path d="${d}L${w} ${h - 18}L0 ${h - 18}Z" fill="#ffffff1c"/><path d="${d}" fill="none" stroke="#f2cd84" stroke-width="2.5"/><line x1="${X(c)}" x2="${X(c)}" y1="${Y(a)}" y2="${h - 18}" stroke="#fff" stroke-dasharray="3 4"/><circle cx="${X(c)}" cy="${Y(a)}" r="7" fill="#ff3f6c" stroke="#fff" stroke-width="2"/><text x="0" y="${h - 2}">Scarica</text><text x="${w}" y="${h - 2}" text-anchor="end">40 ore</text>`;
  $('#chargeOut').textContent = `${nf(c, c % 1 ? 1 : 0)} ore`;
  $('#ampNote').textContent = c <= 0 ? 'Molla scarica: il bilanciere non riceve più spinta e l’orologio si ferma.' : `Il bilanciere oscilla di circa ${Math.round(a)}° per lato (valore indicativo).`;
};
$('#charge').oninput = e => { st.charge = +e.target.value; drawChart(); };
const roC = new ResizeObserver(drawChart); roC.observe(chart);
/* ora */
const syncTime = () => { const m = Math.round(st.setMin); $('#setTime').value = m; $('#timeOut').textContent = m < 60 ? `${m} min` : `+${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
$('#setTime').oninput = e => { if (resync) { resync.kill(); resync = null; } st.setMin = +e.target.value; syncTime(); };
/* anelli del treno */
const RINGS = [['Bariletto', '6 h 40', 'barrel'], ['Centro', '60 min', 'center'], ['Terza', '7,5 min', 'third'], ['Secondi', '60 s', 'fourth'], ['Scapp.', '5 s', 'escape']];
$('#rings').innerHTML = RINGS.map(r => `<li><svg viewBox="-32 -32 64 64" aria-hidden="true"><circle r="28" fill="#ffffff14" stroke="#f2cd84" stroke-width="5" stroke-dasharray="2.4 1.998"/><g><path d="M0 4V-21" stroke="#ff3f6c" stroke-width="4" stroke-linecap="round"/><circle r="5" fill="#fff"/></g></svg><b>${r[1]}</b>${r[0]}</li>`).join('');
const ringG = $$('#rings g'), phLi = $$('#phases li');

/* suono */
let ac = null, noise = null;
$('#sound').onclick = e => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Spegni il ticchettio' : 'Attiva il ticchettio';
  if (on) try { ac = ac || new AudioContext(); ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * .03, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9); } } catch { ac = null; }
};
const tick = n => { if (!ac || $('#sound').getAttribute('aria-pressed') !== 'true') return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = n % 2 ? 3400 : 4300; f.Q.value = 3; g.gain.value = .8; s.connect(f).connect(g).connect(ac.destination); s.start(); };

/* ---------- 3D ---------- */
let R; try { R = new THREE.WebGLRenderer({ canvas: $('#scene'), alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { }
if (!R) $('#load').textContent = 'Questo browser non riesce a mostrare il modello 3D: serve WebGL. I testi restano leggibili.';
else {
const V3 = THREE.Vector3, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 1000);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
{ // studio fotografico: riflettori morbidi che il metallo può riflettere
  const e = new THREE.Scene(), box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new THREE.Color('#222c78');
  box(-6, 8, 4, 7, 4, '#ffffff', 3.6); box(8, 2, 5, 2.5, 9, '#ffe6bd', 5); box(0, -8, 4, 10, 2.5, '#6f86ff', 3); box(-9, -1, 1, 1.5, 9, '#ffffff', 5); box(3.5, 5, 9.5, 5, 1.2, '#ffffff', 3); box(0, 9, -6, 12, 3, '#9db0ff', 3); box(-5, 3, 11, 11, 13, '#fff3df', .82); box(-12, 1, 2, 9, 12, '#e6ebff', 1.8); box(-9, 1, -7, 9, 11, '#fff1da', 1.5); box(6, -4, 11, 9, 12, '#8f9be0', .75);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(e, .025).texture;
}
const key = new THREE.DirectionalLight('#fff4e0', 1.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .05; key.shadow.radius = 4; scene.add(key, key.target);
const spot = new THREE.PointLight('#ffd9e2', 0, 0, 1.2); scene.add(spot);                       // luce che segue il puntatore
const W = new Watch(); scene.add(W.root); const P = W.parts, keys = Object.keys(P);

/* ---------- regia: ogni capitolo è uno stato, lo scroll interpola ---------- */
const MOV = ['plate', 'barrel', 'lid', 'center', 'third', 'fourth', 'escape', 'pallet', 'roller', 'balance', 'hair'];
const S = {}; let tl = null, land = true, vw = 1, vh = 1;
const shots = () => {
  const L = land, reg = L ? { cx: .68, cy: .5, w: .56, h: .82 } : { cx: .48, cy: .31, w: .9, h: .5 }, back = PI, all = keys;
  const b = L ? 0 : PI / 2;                                                                      // su schermo verticale il movimento ruota
  return [
    { ...reg, rx: -.42, ry: L ? -.5 : -.42, rz: .06, f: [1, 0, 0], sw: L ? 40 : 38, sh: 40, show: all, z: 0 },
    L ? { cx: .49, cy: .39, w: .88, h: .5, rx: .16, ry: -1.08, rz: 0, f: [0, 0, -8], sw: 112, sh: 40, show: all.filter(k => k !== 'strap'), z: 1 }
      : { cx: .47, cy: .4, w: .62, h: .72, rx: -1.14, ry: 0, rz: 0, f: [0, 0, -9], sw: 34, sh: 118, show: all.filter(k => k !== 'strap'), z: 1 },
    { ...reg, rx: -.27, ry: back - .2, rz: 0, f: [4.2, 4.6, -3], sw: 15.5, sh: 14.5, show: ['plate', 'barrel'], z: 0 },
    { ...reg, rx: -.25, ry: back - .2, rz: b * .0, f: [-.6, 0, -3], sw: 26, sh: 25, show: MOV, z: 0 },
    { ...reg, rx: -.14, ry: back, rz: b, f: [-6, -3.1, -2], sw: L ? 9.5 : 8.8, sh: 7.6, show: ['plate', 'escape', 'pallet', 'roller'], z: 0 },
    { ...reg, rx: -.29, ry: back - .22, rz: b, f: [-7.6, -1.6, -3], sw: L ? 14 : 13, sh: 12.5, show: ['plate', 'escape', 'pallet', 'roller', 'balance', 'hair'], z: 0 },
    { ...reg, rx: -.5, ry: -.35, rz: 0, f: [0, 0, 1.5], sw: 24, sh: 24, show: ['plate', 'motion', 'hands'], z: 0 },
    { ...reg, cy: L ? .5 : .25, h: L ? .86 : .4, rx: 0, ry: 0, rz: 0, f: [0, 0, 0], sw: 40, sh: 40, show: all, z: 0, lab: 1 },
  ];
};
const flat = s => { const o = { cx: s.cx, cy: s.cy, w: s.w, h: s.h, rx: s.rx, ry: s.ry, rz: s.rz, fx: s.f[0], fy: s.f[1], fz: s.f[2], sw: Math.log(s.sw), sh: Math.log(s.sh), lab: s.lab || 0 }; keys.forEach(k => { o['z_' + k] = s.z; o['h_' + k] = s.show.includes(k) ? 0 : 1; }); return o; };
const direct = () => {
  if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
  const f = shots().map(flat); Object.assign(S, f[0]); tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: '#main', start: 'top top', end: 'bottom bottom', scrub: calm ? true : .7 } });
  const len = 1 / 1.7;                                                                            // lo stacco dura uno schermo su 1,7
  for (let i = 1; i < f.length; i++) {
    const at = i - len, view = {}, a = f[i - 1], b = f[i]; for (const k in b) if (!/^[zh]_/.test(k)) view[k] = b[k];
    tl.fromTo(S, Object.fromEntries(Object.keys(view).map(k => [k, a[k]])), { ...view, duration: len, immediateRender: false }, at);
    keys.forEach((k, j) => { const lag = Math.abs(j / keys.length - .5) * len * .35;               // i pezzi partono in sequenza
      for (const q of ['z_', 'h_']) if (a[q + k] !== b[q + k]) tl.fromTo(S, { [q + k]: a[q + k] }, { [q + k]: b[q + k], duration: len * .62, immediateRender: false }, at + lag + (q === 'h_' && !b[q + k] ? len * .2 : 0)); });
  }
};

/* ---------- etichette con filo ---------- */
const LABELS = [[], ['crystal', 'hands', 'dial', 'motion', 'plate', 'barrel', 'center', 'escape', 'balance', 'trainBridge', 'ratchet', 'caseRing', 'back'], ['barrel'], ['barrel', 'center', 'third', 'fourth', 'escape', 'balance'], ['escape', 'pallet', 'roller'], ['balance', 'hair', 'pallet'], ['hands', 'motion'], []];
const tags = {}, tagBox = $('#tags'), wires = $('#wires'); wires.innerHTML = keys.map(() => '<g opacity="0"><path/><circle r="3"/></g>').join('');
keys.forEach((k, i) => { const s = document.createElement('span'); s.textContent = P[k].name; tagBox.append(s); tags[k] = { s, g: wires.children[i], o: 0, x: 0, y: 0, w: 0, side: 0 }; });
let picked = null; const tmp = new V3();
const label = dt => {
  const ch = st.chapter, list = ch === 7 ? (picked ? [picked] : []) : LABELS[ch], hold = settled(), row = land && ch === 1, act = [];
  for (const k of keys) { const T = tags[k], on = list.includes(k) && hold && P[k].g.visible; T.o += ((on ? 1 : 0) - T.o) * Math.min(1, dt * 7);
    if (T.o < .01) { if (T.vis) { T.s.style.opacity = 0; T.g.setAttribute('opacity', 0); T.vis = 0; } T.side = 0; continue; }
    T.vis = 1; T.w = T.w || T.s.offsetWidth; tmp.copy(P[k].anchor); P[k].g.localToWorld(tmp).project(cam); T.ax = (tmp.x + 1) / 2 * vw; T.ay = (1 - tmp.y) / 2 * vh; T.k = k; act.push(T); }
  const mid = S.cx * vw, half = ch === 1 ? vw : Math.min(S.w * vw / 2, vw / 2);
  if (row) { act.sort((a, b) => a.ax - b.ax).forEach((T, i) => { T.tx = clamp(T.ax - T.w / 2, 8, vw - T.w - 50); T.ty = i % 2 ? vh * .39 + Math.min(vh * .29, vw * .2) + (i % 4 === 1 ? 0 : 26) : i % 4 ? 54 : 80; T.lx = T.tx + T.w / 2; T.ly = T.ty + (i % 2 ? -4 : 19); }); }
  else {
    act.sort((a, b) => a.ay - b.ay).forEach((T, i) => { if (!T.side) T.side = ch === 1 ? (i % 2 ? 1 : -1) : T.ax > mid ? 1 : -1; });
    for (const sd of [-1, 1]) { const c = act.filter(T => T.side === sd); let y = 58;
      c.forEach(T => { T.tx = sd < 0 ? Math.max(10, mid - half + 4) + (ch === 1 ? 6 : 0) : Math.min(vw - T.w - 38, mid + half - T.w); T.ty = Math.max(y, T.ay - 34 * (ch !== 1)); y = T.ty + 24; T.lx = sd < 0 ? T.tx + T.w + 5 : T.tx - 5; T.ly = T.ty + 8; }); }
  }
  for (const T of act) { T.s.style.opacity = T.o; T.s.style.transform = `translate(${T.tx.toFixed(1)}px,${T.ty.toFixed(1)}px)`; T.g.setAttribute('opacity', T.o); T.g.firstChild.setAttribute('d', `M${T.lx} ${T.ly}L${T.lx + (T.ax - T.lx) * T.o} ${T.ly + (T.ay - T.ly) * T.o}`); T.g.lastChild.setAttribute('cx', T.ax); T.g.lastChild.setAttribute('cy', T.ay); }
};
const settled = () => { const p = tl.time() - st.chapter; return Math.abs(p) < .06 || (p > 0 && p < .42); };

/* ---------- trascinamento e scelta dei pezzi ---------- */
const drag = { x: 0, y: 0, vx: 0, on: false, moved: 0 }, main = $('#main'), ptr = { x: 0, y: 0, k: 0 };
main.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.panel') && !(e.target.classList.contains('panel') && !land)) return; drag.on = true; drag.moved = 0; drag.px = e.clientX; drag.py = e.clientY; main.classList.add('drag'); });
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.k = 1; if (!drag.on) return; const dx = e.clientX - drag.px, dy = e.clientY - drag.py; drag.px = e.clientX; drag.py = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x += dx * .009; drag.vx = dx * .009; if (e.pointerType === 'mouse') drag.y = clamp(drag.y + dy * .007, -1, 1); });
const up = e => { if (!drag.on) return; drag.on = false; main.classList.remove('drag'); if (e.type === 'pointerup' && drag.moved < 8 && st.chapter === 7) { const h = hit(e.clientX, e.clientY); if (h) pick(h); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
const ray = new THREE.Raycaster(), hit = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / vw * 2 - 1, 1 - y / vh * 2), cam); const h = ray.intersectObject(W.root, true).find(h => h.object.material !== Watch.mat.glass && h.object.visible); if (!h) return null; let o = h.object; while (o && !o.userData.key) o = o.parent; return o && o.userData.key; };
$('#parts').innerHTML = keys.filter(k => k !== 'strap').map(k => `<button data-p="${k}" aria-pressed="false">${P[k].name}</button>`).join('');
const pop = {}; keys.forEach(k => pop[k] = { v: 0 });
const pick = k => {
  picked = k; const box = $('#parts'); $('#partInfo').textContent = `${P[k].name}. ${P[k].desc}`; box.querySelectorAll('button').forEach(b => { const on = b.dataset.p === k; b.setAttribute('aria-pressed', on); if (on) box.scrollTo({ left: b.offsetLeft - box.offsetLeft - 40, behavior: calm ? 'auto' : 'smooth' }); });
  if (st.boom < 45 && !/hands|dial|crystal|crown|caseRing|back/.test(k)) { boomTo(100); if (curV === 'front') view('side'); }
  if (!calm) { gsap.killTweensOf(pop[k]); gsap.fromTo(pop[k], { v: 0 }, { v: 1, duration: .28, yoyo: true, repeat: 1, ease: 'power2.out' }); }
};
$('#parts').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.p); };
const boomUI = () => { $('#boom').value = st.boom; $('#boomOut').textContent = Math.round(st.boom) + '%'; };
const boomTo = v => gsap.to(st, { boom: v, duration: calm ? 0 : 1.6, ease: 'power3.inOut', onUpdate: boomUI });
$('#boom').oninput = e => { gsap.killTweensOf(st, 'boom'); const was = st.boom; st.boom = +e.target.value; boomUI(); if (was < 12 && st.boom >= 12 && curV === 'front') view('side'); };
const VIEWS = { front: [-.3, -.35], side: [-.12, -1.2], back: [-.27, PI - .3] }, TALL = [-1.14, 0]; let curV = 'front';
const view = (v, d = 1.4) => { curV = v; const q = v === 'side' && !land ? TALL : VIEWS[v]; press($('#views'), $(`[data-v=${v}]`)); gsap.to(drag, { x: 0, y: 0, duration: calm ? 0 : d }); gsap.to(st, { vx: q[0], vy: q[1], duration: calm ? 0 : d, ease: 'power3.inOut' }); };
$('#views').onclick = e => { const b = e.target.closest('button'); if (b) view(b.dataset.v); }; view('front', 0);

/* ---------- cambio capitolo ---------- */
const enter = i => {
  if (i === st.chapter) return; st.chapter = i; links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); reveal(i); $('#scrim').classList.toggle('on', i === 2 || i === 4 || i === 5);
  gsap.to(drag, { x: 0, y: 0, duration: calm ? 0 : .9 }); picked = null;
  setSpeed(i === 4 ? .02 : i === 5 ? .1 : 1); if (i <= 1 || i === 7) toNow();
};
links[0].setAttribute('aria-current', 'true');

/* onda del bilanciere */
const wave = $('#wave'), wx = wave.getContext('2d'); let hist = [];
const drawWave = (ph) => { const w = wave.clientWidth, h = wave.clientHeight, d = Math.min(2, devicePixelRatio); if (wave.width !== Math.round(w * d)) { wave.width = w * d; wave.height = h * d; } wx.setTransform(d, 0, 0, d, 0, 0); wx.clearRect(0, 0, w, h); const m = h / 2, x0 = w * .72, k = m - 9;
  wx.strokeStyle = '#ffffff38'; wx.lineWidth = 1; wx.beginPath(); wx.moveTo(0, m); wx.lineTo(w, m); wx.stroke(); const A = st.amp / 5.4;
  for (const [a, b, c, dash] of [[0, x0, '#f2cd84', []], [x0, w, '#ffffff70', [3, 5]]]) { wx.beginPath(); wx.setLineDash(dash); wx.strokeStyle = c; wx.lineWidth = 2.5; for (let x = a; x <= b; x += 2) wx.lineTo(x, m - Math.sin(ph + (x - x0) / 34) * A * k); wx.stroke(); }
  wx.setLineDash([]); wx.fillStyle = '#ff3f6c'; wx.strokeStyle = '#fff'; wx.lineWidth = 2; wx.beginPath(); wx.arc(x0, m - Math.sin(ph) * A * k, 7, 0, 7); wx.fill(); wx.stroke(); };

/* ---------- ciclo ---------- */
let dpr = Math.min(devicePixelRatio || 1, 2), slowN = 0, last = 0, lastN = 0;
const size = () => { vw = innerWidth; vh = innerHeight; const l = vw / vh > 1.15; R.setPixelRatio(dpr); R.setSize(vw, vh, false); wires.setAttribute('viewBox', `0 0 ${vw} ${vh}`); for (const k in tags) tags[k].w = 0; cam.aspect = vw / vh; if (l !== land || !tl) { land = l; direct(); ScrollTrigger.refresh(); } };
const Rv = new THREE.Matrix4(), F = new V3(), E3 = new THREE.Euler();
const place = () => {
  const L = S.lab, B = st.boom / 100 * L, I = st.intro;
  for (const k of keys) { const p = P[k], h = S['h_' + k], z = Math.max(S['z_' + k], B, I) * p.boom + pop[k].v * 3 * (p.boom < 0 ? -1 : 1), hh = k === 'strap' ? Math.max(h, clamp(B * 4, 0, 1), I) : h, g = p.g; g.visible = hh < .985; const d = hh * hh * 46;
    g.position.set(Math.cos(p.dir) * d + (k === 'crown' ? Math.max(S.z_crown, B, I) * 7 : 0), Math.sin(p.dir) * d * (k === 'strap' ? 0 : 1), z + (p.boom < 0 ? -1 : 1) * hh * 5); g.scale.setScalar(1 - hh * .5); }
  const sway = calm ? 0 : Math.sin(performance.now() / 2600) * .045;
  E3.set(S.rx * (1 - L) + st.vx * L + drag.y, S.ry * (1 - L) + st.vy * L + drag.x + sway - I * 1.1, S.rz); W.root.quaternion.setFromEuler(E3);
  const grow = B * 1.95 + I * .5; F.set(S.fx, S.fy, S.fz - 9 * B).applyQuaternion(W.root.quaternion); W.root.position.copy(F).negate();
  const sw = Math.exp(S.sw) * (1 + grow * Math.abs(Math.sin(E3.y)) + I * .3), sh = Math.exp(S.sh) * (1 + grow * Math.abs(Math.sin(E3.x))), ppu = Math.min(S.w * vw / sw, S.h * vh / sh), dist = vh / (2 * Math.tan(cam.fov * D / 2) * ppu);
  cam.position.set(0, 0, dist); cam.near = Math.max(1, dist - 90); cam.far = dist + 120; cam.setViewOffset(vw, vh, (.5 - S.cx) * vw, (.5 - S.cy) * vh, vw, vh);
  const q = clamp(Math.max(sw, sh) * .62, 12, 62), c = key.shadow.camera; key.position.set(-28, 46, 70); if (Math.abs(c.right - q) > q * .03) { c.left = c.bottom = -q; c.right = c.top = q; c.near = 5; c.far = 170; c.updateProjectionMatrix(); }
  spot.position.set((ptr.x / vw - S.cx) * vw / ppu, (S.cy - ptr.y / vh) * vh / ppu, sw * .35); spot.intensity = ptr.k * sw * 3.2;
};
const frame = (time, force) => {
  const dt = Math.min(.05, time - last || .016); last = time; if (document.hidden && !force) return;
  const go = st.playing && st.charge > 0 ? 1 : 0; st.run += (go - st.run) * Math.min(1, dt * 5); if (Math.abs(go - st.run) < .002) st.run = go;
  if (!resync) st.t += dt * st.speed * st.run;
  st.amp += (ampOf(st.charge) * D - st.amp) * Math.min(1, dt * 3);
  enter(clamp(Math.floor(tl.time() + .3), 0, 7)); if (!drag.on && Math.abs(drag.vx) > .0004) { drag.x += drag.vx; drag.vx *= .93; }
  place(); W.setCharge(st.charge / 40); const r = W.update(st.t, st.amp, st.setMin);
  if (r.n !== lastN) { lastN = r.n; if (st.speed <= 1 && st.run > .5) tick(r.n); }
  const ch = st.chapter; if (ch === 3) RINGS.forEach((q, i) => ringG[i].setAttribute('transform', `rotate(${(W.spin[q[2]].rotation.z / D) % 360})`));
  if (ch === 4) phLi.forEach((l, i) => l.classList.toggle('on', i === r.phase)); if (ch === 5) { drawWave(TAU * 3 * st.t % TAU); $('#ang').textContent = Math.round(r.th / D) + '°'; }
  label(dt); R.render(scene, cam);
};
addEventListener('resize', size); size(); $('#load').remove();
gsap.set('#scene', { opacity: 1 });
if (calm) st.intro = 0; else { gsap.from('#scene', { opacity: 0, duration: .7 }); gsap.to(st, { intro: 0, duration: 2.6, ease: 'expo.inOut', delay: .15 }); reveal(0); }
const loop = t => { const a = performance.now(); frame(t); if (st.intro === 0) { slowN = (performance.now() - a > 24 || gsap.ticker.deltaRatio() > 2.2) ? slowN + 1 : Math.max(0, slowN - .5); if (slowN > 40 && dpr > 1) { dpr = Math.max(1, dpr * .75); slowN = 0; size(); } } };
gsap.ticker.add(loop);
document.fonts?.ready.then(() => { for (const k in tags) tags[k].w = 0; });
window.__watch = { st, S, W, frame, stop: () => gsap.ticker.remove(loop), get tl() { return tl; }, hit, pick, view };
if (location.hash && $(location.hash)) scrollTo(0, $(location.hash).offsetTop);
}
setSpeed(1); syncTime();
}
