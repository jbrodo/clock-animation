/* Modello 3D del movimento. Unità ≈ mm, asse +z verso il quadrante.
   Tutte le rotazioni derivano da un solo tempo: vedi Watch.update(). */
{
const T = THREE, PI = Math.PI, TAU = PI * 2, { sin, cos, atan2, hypot, sqrt } = Math;
const v2 = (r, a) => new T.Vector2(r * cos(a), r * sin(a));

/* ---------- posizioni degli assi: distanza = modulo × (denti + denti) / 2 ---------- */
const M = { barrel: .15, center: .115, third: .105, fourth: .09 };
const at = (r, deg) => ({ x: r * cos(deg * PI / 180), y: r * sin(deg * PI / 180) });
const C = {
  center: { x: 0, y: 0 }, barrel: at(M.barrel * 46, 49),
  third: { x: 3.66, y: -3.65 }, fourth: { x: 0, y: -6.2 },
  balance: { x: -8.2, y: -.8 }, minute: at(3, 60),
};
{ const a = 165 * PI / 180, d = M.fourth * 45.5; C.escape = { x: d * cos(a), y: C.fourth.y + d * sin(a) }; }
const RE = 2.2, DP = RE / cos(PI / 6);                       // raggio ruota di scappamento, distanza dell'àncora
const LINE = atan2(C.balance.y - C.escape.y, C.balance.x - C.escape.x);
C.pallet = { x: C.escape.x + DP * cos(LINE), y: C.escape.y + DP * sin(LINE) };
const DB = hypot(C.balance.x - C.pallet.x, C.balance.y - C.pallet.y), RP = .7, SWING = .095;

/* ---------- materiali ---------- */
const canvasTex = (w, h, draw, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t;
};
const stripes = canvasTex(256, 256, (g, w, h) => {            // Côtes de Genève
  for (let i = 0; i < 2; i++) { const l = g.createLinearGradient(i * 128, 0, i * 128 + 128, 0); l.addColorStop(0, '#fff'); l.addColorStop(.9, '#a4a9b8'); l.addColorStop(1, '#878da0'); g.fillStyle = l; g.fillRect(i * 128, 0, 128, h); }
  g.globalAlpha = .08; for (let y = 0; y < h; y += 2) { g.fillStyle = Math.random() > .5 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); }
}, 1 / 4.4); stripes.rotation = .5;
const perlage = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#c3c8d4'; g.fillRect(0, 0, w, w);
  for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) { const X = x * 32, Y = y * 32, r = g.createConicGradient(1, X, Y);[0, .25, .5, .75, 1].forEach((s, i) => r.addColorStop(s, i % 2 ? '#a9afbf' : '#eceff8')); g.fillStyle = r; g.beginPath(); g.arc(X, Y, 21, 0, 7); g.fill(); }
}, 1 / 4.2);
const std = (color, roughness, metalness = 1, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
const mat = {
  brass: std('#dc9c38', .28), gold: std('#f0c878', .2), steel: std('#e4e8f2', .2), dark: std('#8d94a6', .35),
  bridge: std('#c9cedb', .3, 1, { map: stripes }), plate: std('#a9b0c2', .4, 1, { map: perlage }),
  blue: std('#2a48e8', .2), ruby: std('#ff1746', .12, .1, { emissive: '#8a0022', emissiveIntensity: .7 }),
  strap: std('#9c1235', .75, 0), black: std('#12163c', .5, 0),
  glass: new T.MeshStandardMaterial({ color: '#dfe6ff', roughness: .03, metalness: .2, transparent: true, opacity: .13, depthWrite: false }),
};

/* ---------- geometrie ---------- */
const mesh = (g, m, z = 0) => { const o = new T.Mesh(g, m); o.position.z = z; o.castShadow = m !== mat.glass; o.receiveShadow = m !== mat.glass; return o; };
const cyl = (r, h, m, z = 0, r2 = r, n = 48) => { const g = new T.CylinderGeometry(r2, r, h, n); g.rotateX(PI / 2); return mesh(g, m, z); };
const ext = (shape, h, m, z = 0, b = .04, cs = 10) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.01, h - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: cs }); g.translate(0, 0, -(h - 2 * b) / 2); return mesh(g, m, z); };
const hole = (x, y, r) => { const p = new T.Path(); p.absarc(x, y, r, 0, TAU, true); return p; };
const ringShape = (r, ri) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, TAU); s.holes.push(hole(0, 0, ri)); return s; };
const lathe = (pts, m) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 96); g.rotateX(PI / 2); const o = mesh(g, m); m.side = T.DoubleSide; return o; };

function gearShape(z, m, { spokes = 0, hub = 0, rim = 0 } = {}) {
  const R = z * m / 2, q = TAU / z, s = new T.Shape(), pts = [];
  for (let i = 0; i < z; i++) for (const [k, r] of [[-.5, -1.2], [-.29, -1.2], [-.23, 0], [-.1, .85], [.1, .85], [.23, 0], [.29, -1.2]]) pts.push(v2(R + r * m, (i + k) * q));
  s.setFromPoints(pts);
  if (spokes) for (let i = 0; i < spokes; i++) {              // razze
    const a0 = i / spokes * TAU, a1 = (i + 1) / spokes * TAU, w = hub * .32, ro = R - rim, h = new T.Path();
    const o0 = a0 + w / ro, o1 = a1 - w / ro, i0 = a0 + w / hub, i1 = a1 - w / hub;
    h.absarc(0, 0, ro, o0, o1, false); h.absarc(0, 0, hub, i1, i0, true); h.closePath(); s.holes.push(h);
  }
  return s;
}
/* fase di un pignone perché i suoi denti cadano nei vuoti della ruota motrice */
const meshPhase = (a, za, pa, b, zb) => { const f = atan2(b.y - a.y, b.x - a.x), k = (f - pa) * za / TAU; return f + PI - (.5 - k) * TAU / zb; };

const screw = (x, y, z, r = .55, m = mat.blue) => {
  const g = new T.Group(); g.add(cyl(r, .3, m, 0, r * .92, 24)); const s = mesh(new T.BoxGeometry(r * 1.7, r * .22, .04), mat.black, -.15); s.rotation.z = x * 7 + y; g.add(s);
  g.position.set(x, y, z); return g;
};
const jewel = (c, z, r = .62) => {
  const g = new T.Group(); g.add(ext(ringShape(r + .24, r), .16, mat.gold, 0, .03, 24)); g.add(ext(ringShape(r, .17), .2, mat.ruby, 0, .06, 24)); g.add(cyl(.15, .3, mat.steel, 0, .1, 16));
  g.position.set(c.x, c.y, z); return g;
};

/* nastro (mainspring e spirale): fascia + due bordi, aggiornabile */
class Ribbon {
  constructor(n, h, w, m) {
    this.n = n; this.h = h; this.w = w; const g = this.g = new T.BufferGeometry();
    this.p = new Float32Array(n * 18); this.q = new Float32Array(n * 18); const ix = [];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 6; k += 2) { const a = i * 6 + k, b = a + 6; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(this.q, 3));
    this.mesh = mesh(g, m.clone()); this.mesh.material.side = T.DoubleSide; this.mesh.frustumCulled = false;
  }
  set(f) {
    const { p, q, n, h, w } = this;
    for (let i = 0, o = 0; i < n; i++) {
      const [r, a] = f(i / (n - 1)), c = cos(a), s = sin(a), A = r - w / 2, B = r + w / 2;
      for (const [R, z, nr, nz] of [[A, -h / 2, 0, -1], [B, -h / 2, 0, -1], [B, h / 2, 0, 1], [A, h / 2, 0, 1], [r, -h / 2, 1, 0], [r, h / 2, 1, 0]]) { p[o] = R * c; p[o + 1] = R * s; p[o + 2] = z; q[o] = nr * c; q[o + 1] = nr * s; q[o + 2] = nz; o += 3; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/* ---------- costruzione ---------- */
class Watch {
  constructor() {
    this.root = new T.Group(); this.parts = {}; this.spin = {}; this.charge = -1;
    this.build();
  }
  part(key, name, boom, dir, desc, anchor, ...kids) {
    const g = new T.Group(); g.add(...kids); g.userData.key = key; this.root.add(g);
    return this.parts[key] = { key, g, name, boom, dir: dir * PI / 180, desc, anchor: new T.Vector3(...anchor) };
  }
  arbor(key, c, ...kids) { const g = new T.Group(); g.position.set(c.x, c.y, 0); g.add(...kids); this.spin[key] = g; return g; }

  build() {
    const gear = (z, m, h, mt, zz, o, ph = 0) => { const g = ext(gearShape(z, m, o), h, mt, zz, .03, 8); g.rotation.z = ph; return g; };

    /* cassa */
    this.part('strap', 'Cinturino', 0, 90, 'Tiene l’orologio al polso.', [0, 20, 0], ...[1, -1].map(s => {
      const g = new T.BoxGeometry(15, 34, 1.7, 14, 40, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 17, x = p.getX(i), u = y / 34; p.setXYZ(i, x * (1 - .2 * u), s * (15.6 + y * (1 - .25 * u * u)), p.getZ(i) * (1 - .25 * Math.abs(x / 7.5) ** 6) - 3 - 13 * u * u); }
      if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; }
      g.computeVertexNormals(); return mesh(g, mat.strap);
    }));
    const lug = new T.Shape(); lug.moveTo(-1.3, 0); lug.lineTo(1.3, 0); lug.lineTo(1.1, 6.6); lug.quadraticCurveTo(0, 7.6, -1.1, 6.6); lug.closePath();
    const lugs = []; for (const sx of [1, -1]) for (const sy of [1, -1]) { const l = ext(lug, 3, mat.steel, -3.2, .3); l.position.x = sx * 9.2; l.position.y = sy * 12.6; if (sy < 0) l.rotation.z = PI; l.rotation.x = -sy * .22; lugs.push(l); }
    this.part('caseRing', 'Cassa', -54, 180, 'Protegge il movimento da urti, polvere e umidità.', [15.6, 0, -3],
      lathe([[14.5, -7], [15.6, -7], [16.5, -5.6], [16.6, -1], [15.9, 1.4], [14.5, 1.6], [14.5, -7]], mat.steel), ...lugs);
    this.part('back', 'Fondello', -64, 180, 'Chiude la cassa. Qui è di vetro, per lasciar vedere il movimento.', [13, 0, -7.4],
      lathe([[12.2, -7.9], [14.6, -7.6], [15.4, -7], [12.2, -7], [12.2, -7.9]], mat.steel.clone()), cyl(12.3, .3, mat.glass, -7.5));
    this.part('crystal', 'Vetro e lunetta', 45, 90, 'Il vetro, spesso zaffiro sintetico, copre il quadrante. La lunetta lo tiene fermo.', [14.8, 0, 3],
      lathe([[14.1, 1.6], [16.1, 1.5], [16, 2.4], [14.9, 3.7], [14.1, 3.8], [14.1, 1.6]], mat.steel.clone()),
      lathe([[0, 4.6], [6, 4.5], [11, 4.15], [14.1, 3.7]], mat.glass));

    /* lancette, quadrante */
    const hand = (l, w, tail) => { const s = new T.Shape(); s.moveTo(-w * .5, -tail); s.lineTo(w * .5, -tail); s.lineTo(w, l * .72); s.lineTo(0, l); s.lineTo(-w, l * .72); s.closePath(); return s; };
    const hh = this.spin.hour = new T.Group(), mh = this.spin.min = new T.Group(), sh = this.arbor('sec', C.fourth, ext(hand(3, .12, 1), .14, mat.ruby, 2.15, .03), cyl(.35, .3, mat.ruby, 2.2, .3, 24));
    hh.add(ext(hand(7.6, .62, 1.4), .22, mat.blue, 2.5, .07), cyl(.95, .3, mat.blue, 2.5)); mh.add(ext(hand(12, .46, 1.8), .2, mat.blue, 2.95, .06), cyl(.75, .35, mat.blue, 2.95), cyl(.4, .5, mat.gold, 3.1, .3));
    this.part('hands', 'Lancette', 38, 0, 'Ore, minuti e piccoli secondi a ore 6. La lancetta dei secondi sta sull’asse della quarta ruota.', [0, 0, 2.7], hh, mh, sh);

    const dialT = canvasTex(1536, 1536, (g, w) => {
      const c = w / 2, u = w / 28.4, sun = g.createConicGradient(.6, c, c), N = 24;
      for (let i = 0; i <= N; i++) sun.addColorStop(i / N, i % 6 === 0 ? '#ffffff' : i % 6 === 3 ? '#b4bdd6' : '#dfe4f2');
      g.fillStyle = sun; g.fillRect(0, 0, w, w); g.translate(c, c); g.fillStyle = '#17207c'; g.strokeStyle = '#17207c';
      for (let i = 0; i < 300; i++) { const b = i % 25 === 0, m = i % 5 === 0; g.save(); g.rotate(i / 300 * TAU); g.fillRect(-(b ? 3 : m ? 2 : 1), -13.5 * u, b ? 6 : m ? 4 : 2, (m ? .75 : .4) * u); g.restore(); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${.85 * u}px "Instrument Sans",sans-serif`;
      for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; g.fillText(i * 5, sin(a) * 12.1 * u, -cos(a) * 12.1 * u); }
      const y = 6.2 * u; g.lineWidth = 2; g.fillStyle = '#c3cbe2'; g.beginPath(); g.arc(0, y, 3.9 * u, 0, 7); g.fill(); g.stroke();
      for (let r = .3; r < 3.8; r += .22) { g.globalAlpha = .16; g.beginPath(); g.arc(0, y, r * u, 0, 7); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#17207c';
      for (let i = 0; i < 60; i++) { g.save(); g.translate(0, y); g.rotate(i / 60 * TAU); g.fillRect(-1.5, -3.75 * u, 3, (i % 5 ? .3 : .6) * u); g.restore(); }
      g.font = `600 ${.8 * u}px "Instrument Sans",sans-serif`;[[60, 0], [15, 1], [30, 2], [45, 3]].forEach(([n, k]) => g.fillText(n, sin(k * PI / 2) * 2.5 * u, y - cos(k * PI / 2) * 2.5 * u));
    });
    const face = mesh(new T.CircleGeometry(14.2, 128), std('#e6e9f2', .42, .35, { map: dialT }), 1.93), idx = [];
    for (let i = 1; i <= 12; i++) { if (i === 6) continue; const a = PI / 2 - i / 12 * TAU, k = i === 12 ? 2 : 1; for (let j = 0; j < k; j++) { const b = mesh(new T.BoxGeometry(2.4, .5, .35), mat.blue, 2.1), o = k === 2 ? (j - .5) * .85 : 0; b.position.x = 9.9 * cos(a) + o; b.position.y = 9.9 * sin(a); b.rotation.z = a; idx.push(b); } }
    this.part('dial', 'Quadrante', 31, 0, 'Porta la scala delle ore. È l’unica parte che di solito si vede.', [13.6, 0, 1.8], ext(ringShape(14.2, .8), .3, mat.dark, 1.75, .02, 64), face, ...idx);

    /* minuteria: 12→36, 10→40 */
    const c1 = this.arbor('cannon', C.center, gear(12, .125, .7, mat.steel, .5), cyl(.42, 2.6, mat.steel, 1.4));
    const p1 = meshPhase(C.center, 12, 0, C.minute, 36), mw = this.arbor('minuteW', C.minute, gear(36, .125, .22, mat.brass, .45, { spokes: 4, hub: .7, rim: .55 }, p1), gear(10, .12, .7, mat.steel, .95), cyl(.2, 1.6, mat.steel, .6));
    const hw = this.arbor('hourW', C.center, gear(40, .12, .25, mat.gold, 1.05, { spokes: 0 }, meshPhase(C.minute, 10, 0, C.center, 40)), cyl(.62, 1.4, mat.gold, 1.7));
    this.part('motion', 'Minuteria', 22, 0, 'Quattro ruote che fanno girare la lancetta delle ore 12 volte più lenta di quella dei minuti.', [2, 1.6, .9], c1, mw, hw);

    /* platina */
    const pl = new T.Shape(); pl.absarc(0, 0, 14.2, 0, TAU);
    pl.holes.push(hole(C.balance.x, C.balance.y, 1.5), hole(C.barrel.x, C.barrel.y, 1.3), hole(10.6, -5.2, 1), hole(-6.5, 9.6, 1), hole(0, 11.8, .7), hole(6.5, -10.4, .9));
    this.part('plate', 'Platina', 12, 180, 'La base del movimento: ha le sedi per gli assi di tutte le ruote.', [13.6, 0, -.5], ext(pl, .9, mat.plate, -.45, .12, 64),
      ...['third', 'fourth', 'escape', 'pallet', 'balance'].map(k => jewel(C[k], -.95, .5)));

    /* bariletto con molla */
    const drum = new T.Group(), open = ringShape(5.72, 5.45);
    drum.add(gear(80, .15, .5, mat.brass, -2.95, { spokes: 1, hub: 5.4, rim: .6 }), cyl(5.7, .25, mat.brass, -1.5, 5.7, 96), ext(open, 1.9, mat.brass, -2.4, .04, 64));
    drum.children[0].geometry.dispose(); { const s = gearShape(80, .15); s.holes.push(hole(0, 0, 5.4)); drum.children[0].geometry = ext(s, .5, mat.brass, 0, .03, 32).geometry; }
    this.mainspring = new Ribbon(900, 1.4, .09, mat.steel); this.mainspring.mesh.position.z = -2.45; drum.add(this.mainspring.mesh);
    const arb = new T.Group(); arb.add(cyl(.85, 3.4, mat.steel, -3), cyl(.45, 4.6, mat.steel, -4)); const hook = mesh(new T.BoxGeometry(.35, .35, 1.2), mat.ruby, -2.6); hook.position.x = .85; arb.add(hook); this.spin.barArbor = arb;
    this.part('barrel', 'Bariletto e molla', 2, 50, 'Contiene la molla di carica. I suoi 80 denti spingono il primo pignone; un giro dura 6 ore e 40.', [C.barrel.x + 3, C.barrel.y + 4, -2.5], this.arbor('barrel', C.barrel, drum, arb));
    const lid = new T.Group(); lid.position.set(C.barrel.x, C.barrel.y, 0); const lidS = ringShape(5.4, 1); lid.add(ext(lidS, .16, mat.gold, -3.3, .03, 64)); this.spin.lid = lid;
    this.part('lid', 'Coperchio', -3, 50, 'Chiude il bariletto e tiene la molla in sede.', [C.barrel.x + 3, C.barrel.y + 3, -3.3], lid);

    /* treno */
    const ph = { c: meshPhase(C.barrel, 80, 0, C.center, 12), t: meshPhase(C.center, 80, 0, C.third, 10), f: meshPhase(C.third, 75, 0, C.fourth, 10), e: meshPhase(C.fourth, 84, 0, C.escape, 7) };
    const sp = (hub, rim) => ({ spokes: 5, hub, rim });
    this.part('center', 'Ruota di centro', -7, -60, '80 denti. Fa un giro all’ora e porta la lancetta dei minuti.', [-2, 3.8, -3.9], this.arbor('center', C.center,
      gear(80, M.center, .26, mat.brass, -3.9, sp(1, .7)), gear(12, M.barrel, 1.1, mat.steel, -2.95, {}, ph.c), cyl(.35, 5.4, mat.steel, -2.8)));
    this.part('third', 'Terza ruota', -9, -40, '75 denti. Un giro ogni 7 minuti e mezzo: collega il centro ai secondi.', [C.third.x + 2.6, C.third.y - 2.4, -4.6], this.arbor('third', C.third,
      gear(75, M.third, .22, mat.brass, -4.55, sp(.85, .6)), gear(10, M.center, .55, mat.steel, -3.9, {}, ph.t), cyl(.2, 4.4, mat.steel, -3)));
    this.part('fourth', 'Ruota dei secondi', -5, -90, '84 denti. Un giro al minuto: il suo asse porta la lancetta dei secondi.', [C.fourth.x + 1.6, C.fourth.y - 3.2, -2.6], this.arbor('fourth', C.fourth,
      gear(84, M.fourth, .2, mat.brass, -2.7, sp(.8, .5)), gear(10, M.third, .55, mat.steel, -4.55, {}, ph.f), cyl(.18, 6.6, mat.steel, -1.8)));

    /* ruota di scappamento: 15 denti */
    const es = new T.Shape(), ep = [];
    for (let i = 0; i < 15; i++) { const b = i * 24 * PI / 180, d = PI / 180; for (const [r, a] of [[.7, -5], [.72, 0], [.84, 1.6], [.955, 5], [1, .2], [.95, -.8], [.82, -3.4], [.71, -8]].reverse()) ep.push(v2(r * RE, b + a * d)); }
    es.setFromPoints(ep); const er = RE * .55; for (let i = 0; i < 4; i++) { const a = i * PI / 2, h = new T.Path(); h.absarc(0, 0, er, a + .14, a + PI / 2 - .14, false); h.absarc(0, 0, .5, a + PI / 2 - .4, a + .4, true); h.closePath(); es.holes.push(h); }
    const ew = ext(es, .24, mat.steel, -1.9, .025, 8); ew.rotation.z = this.escPhase = LINE + (-33.9 - 5) * PI / 180;
    this.part('escape', 'Ruota di scappamento', -10, -120, '15 denti. Avanza di 12 gradi a ogni tic, sei volte al secondo.', [C.escape.x + 1.2, C.escape.y - 1.6, -1.9], this.arbor('escape', C.escape, ew, gear(7, M.fourth, .6, mat.steel, -2.7, {}, ph.e), cyl(.14, 4.4, mat.steel, -3)));

    /* àncora: x locale verso il bilanciere */
    const f = new T.Shape(); [[-.2, 1.62], [.18, 1.5], [.42, .5], [.75, .2], [2.3, .13], [2.55, .34], [3, .3], [3.02, .17], [2.62, .15], [2.62, -.15], [3.02, -.17], [3, -.3], [2.55, -.34], [2.3, -.13], [.75, -.2], [.42, -.5], [.18, -1.5], [-.2, -1.62], [-.34, -1.3], [-.1, -.6], [-.3, 0], [-.1, .6], [-.34, 1.3]].reverse().forEach((p, i) => i ? f.lineTo(...p) : f.moveTo(...p)); f.closePath();
    const stones = [1, -1].map(s => { const b = mesh(new T.BoxGeometry(.86, .3, .34), mat.ruby, -1.9), a = s * PI / 6; b.position.x = -.2887 * RE + .43 * cos(a); b.position.y = s * .5 * RE + .43 * sin(a); b.rotation.z = a; return b; });
    this.part('pallet', 'Àncora', -13, 200, 'Con due rubini ferma e libera la ruota di scappamento, e passa la spinta al bilanciere.', [C.pallet.x - .4, C.pallet.y - .6, -1.9], this.arbor('pallet', C.pallet, ext(f, .26, mat.dark, -1.9, .03), ...stones, cyl(.16, 2.6, mat.steel, -2), cyl(.32, .4, mat.gold, -1.9)));

    /* bilanciere */
    const pin = cyl(.13, .7, mat.ruby, -1.85, .13, 20); pin.position.x = RP;
    this.part('roller', 'Disco d’impulso', -16, 190, 'Il suo perno di rubino entra nella forcella dell’àncora: la libera e ne riceve la spinta.', [C.balance.x - .5, C.balance.y - .5, -1.5], this.arbor('roller', C.balance, ext(ringShape(.98, .12), .22, mat.gold, -1.42, .04, 32), pin));
    const bal = this.arbor('balance', C.balance, ext(ringShape(4.15, 3.6), .5, mat.gold, -3.05, .07, 64), cyl(.16, 4.2, mat.steel, -2.9), cyl(.55, .4, mat.gold, -3.05));
    for (let i = 0; i < 3; i++) { const b = mesh(new T.BoxGeometry(3.5, .42, .3), mat.gold, -3.05); b.position.x = 1.95 * cos(i * TAU / 3); b.position.y = 1.95 * sin(i * TAU / 3); b.rotation.z = i * TAU / 3; bal.add(b); }
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, c = mesh(new T.CylinderGeometry(.17, .2, .32, 14), mat.blue, -3.05); c.position.x = 4.28 * cos(a); c.position.y = 4.28 * sin(a); c.rotation.z = a - PI / 2; bal.add(c); }
    this.part('balance', 'Bilanciere', -19, 180, 'Il regolatore: oscilla sempre con lo stesso ritmo, tre andate e ritorno al secondo.', [C.balance.x - 2.6, C.balance.y + 2.8, -3], bal);
    this.hair = new Ribbon(420, .34, .055, mat.blue); this.hair.mesh.position.set(C.balance.x, C.balance.y, -3.85);
    this.part('hair', 'Spirale', -23, 180, 'Una molla sottilissima che riporta il bilanciere al centro. La sua lunghezza decide se l’orologio corre o ritarda.', [C.balance.x + .5, C.balance.y - 1.8, -3.85], this.hair.mesh);

    /* ponti */
    const sector = (a0, a1, ap) => { const s = new T.Shape(), R = 13.6; a0 *= PI / 180; a1 *= PI / 180; s.absarc(0, 0, R, a0, a1, false); s.lineTo(ap[0], ap[1]); s.closePath(); return s; };
    const bb = sector(-6, 112, [-.4, 1.9]); bb.holes.push(hole(C.barrel.x, C.barrel.y, 1));
    this.part('barBridge', 'Ponte del bariletto', -27, 60, 'Tiene fermo dall’alto il bariletto. È decorato a Côtes de Genève.', [11, 6, -5.6], ext(bb, .9, mat.bridge, -5.6, .14, 48), screw(11.8, .5, -6.1), screw(-2.6, 11.4, -6.1), screw(11.2, 6.2, -6.1));
    const tb = new T.Shape(); [[13.3, -2.4], [12, -6.4], [7.5, -11.3], [2, -13.4], [-3.5, -12.9], [-7, -9.8], [-6.2, -5.6], [-3.4, -4], [-2.6, -4.6], [-1.6, -4], [-1.5, .4], [-.4, 1.3], [1, 1]].reverse().forEach((p, i) => i ? tb.lineTo(...p) : tb.moveTo(...p)); tb.closePath();
    this.part('trainBridge', 'Ponte del treno', -30, -60, 'Tiene in piano le ruote del treno. I rubini riducono l’attrito dei perni.', [8, -9, -5.6], ext(tb, .9, mat.bridge, -5.6, .14, 24),
      ...['center', 'third', 'fourth', 'escape'].map(k => jewel(C[k], -6.1, k === 'center' ? .75 : .55)), screw(10.8, -4.6, -6.1), screw(5.6, -10.8, -6.1), screw(-4.4, -10.6, -6.1));
    const ck = new T.Shape(), { x: bx, y: by } = C.balance; ck.moveTo(bx + .3, by - 1.1); ck.absarc(bx, by, 1.15, -PI / 2.2, PI / 2.2, false); ck.lineTo(-11, 1.4); ck.lineTo(-12.2, 4.2); ck.lineTo(-13.3, 1.8); ck.lineTo(-13.35, -2.6); ck.lineTo(-12.4, -5); ck.lineTo(-11, -2.8); ck.closePath();
    this.part('cock', 'Ponte del bilanciere', -33, 180, 'Sostiene il bilanciere da un solo lato. Sopra c’è la racchetta, che regola la marcia.', [-12, 1, -5], ext(ck, .8, mat.bridge, -4.9, .12, 24), jewel(C.balance, -5.4, .6), screw(-12.4, -.4, -5.35, .5));

    /* carica */
    const rw = this.arbor('ratchet', C.barrel, gear(44, .15, .3, mat.steel, -6.35), screw(0, 0, -6.6, .8));
    const cc = at(1, 49), cx = { x: C.barrel.x + 5.02 * cos(-.62), y: C.barrel.y + 5.02 * sin(-.62) }, cwz = 23;
    const cw = this.arbor('crownW', cx, gear(cwz, .15, .3, mat.steel, -6.35, {}, meshPhase(C.barrel, 44, 0, cx, cwz)), screw(0, 0, -6.6, .6));
    this.part('ratchet', 'Ruote di carica', -36, 40, 'La corona le fa girare per avvolgere la molla. Un cricchetto impedisce che tornino indietro.', [C.barrel.x + 2, C.barrel.y + 2, -6.4], rw, cw);
    const cr = new T.Group(); { const g = new T.ExtrudeGeometry(gearShape(36, .125), { depth: 2.4, bevelEnabled: true, bevelSize: .12, bevelThickness: .2, bevelSegments: 2 }); g.translate(0, 0, 17.2); g.rotateY(PI / 2); cr.add(mesh(g, mat.steel)); const s = new T.CylinderGeometry(.4, .4, 7, 20); s.rotateZ(PI / 2); s.translate(14, 0, 0); cr.add(mesh(s, mat.steel)); }
    cr.position.z = -2.6; this.spin.crown = cr; this.part('crown', 'Corona', -54, 0, 'Si gira per caricare la molla; tirandola si regola l’ora.', [18.6, 0, -2.6], cr);
  }

  setCharge(c) {                                               // c: 0…1
    if (Math.abs(c - this.charge) < .0005) return; this.charge = c;
    const K = 13.5, R2 = 5.36 ** 2, L = 250; let a = 0, last = 0;
    this.mainspring.set(s => {
      const w = sqrt(.92 ** 2 + K * s), u = sqrt(R2 - K * (1 - s)), k = T.MathUtils.smoothstep(s, c - .035, c + .035), r = w + (u - w) * k;
      a += (s - last) * L / r; last = s; return [r, a];
    });
    this.windTurns = c * 6; this.springEnd = a;
    this.spin.ratchet.rotation.z = this.windTurns * TAU; this.spin.crownW.rotation.z = -this.windTurns * TAU * 44 / 23; this.spin.crown.rotation.x = this.windTurns * TAU * 1.7;
  }

  /* t = secondi dalla mezzanotte, amp = ampiezza del bilanciere (rad), setMin = correzione manuale in minuti */
  update(t, amp, setMin) {
    const s = this.spin, F = 3, ph = TAU * F * t, th = amp * sin(ph);
    const n = Math.round(t * 2 * F), up = n % 2 === 0 ? 1 : -1, lim = Math.asin(Math.min(1, DB * sin(SWING) / RP)) - SWING;
    const lever = Math.abs(th) > lim ? -Math.sign(th) * SWING : T.MathUtils.clamp(-atan2(RP * sin(th), DB - RP * cos(th)), -SWING, SWING);
    const p = Math.abs(th) > lim ? ((t * 2 * F > n) ? 1 : 0) : T.MathUtils.clamp((-lever * up / SWING + 1) / 2, 0, 1);
    const k = T.MathUtils.smoothstep(p, .28, .95), beats = n - 1 + k, E = beats * 12 * PI / 180;
    s.escape.rotation.z = E % TAU; const f = -E / 12, th3 = E / 90, ce = -E / 720;
    s.fourth.rotation.z = f % TAU; s.sec.rotation.z = f % TAU; s.third.rotation.z = th3; s.center.rotation.z = ce; s.barrel.rotation.z = s.lid.rotation.z = -ce * 12 / 80;
    const ca = ce - setMin / 60 * TAU; s.cannon.rotation.z = s.min.rotation.z = ca; s.minuteW.rotation.z = -ca / 3; s.hourW.rotation.z = s.hour.rotation.z = ca / 12;
    s.pallet.rotation.z = LINE + lever;
    s.balance.rotation.z = th; s.roller.rotation.z = LINE + PI + th;
    if (this.parts.hair.g.visible) { const br = th * .012; this.hair.set(u => [.45 + 1.75 * u + br * -sin(PI * u) * 1.6, u * 11 * TAU + th * (1 - u)]); }
    return { th, n, phase: p <= .02 || p >= .98 ? 0 : p < .28 ? 1 : 2, E };
  }
}
window.Watch = Watch; Watch.mat = mat;
}
