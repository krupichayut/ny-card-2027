// ลำดับเรื่องของการ์ด: กล่อง > จุดพลุ > กล้อง > กองรูป > ของขวัญ 3 กล่อง > จดหมาย > ฉากจบ
(async () => {
const C = window.CARD, $ = id => document.getElementById(id);
const { tween, wait, E, look, view, scene, puff } = Stage, P = Props, V = P.V;
const state = { scene: 'gift', reply: '' };
const wide = () => view.w > 7;

/* ---------- ข้อความและปุ่ม ---------- */
function title(text, sub = '') {
  const h = $('title'); h.replaceChildren();
  P.words(text).forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.animationDelay = i * .055 + 's'; h.append(s); });
  hint(sub);
}
function hint(t) { const s = $('sub'); if (s.textContent === t) return; s.textContent = t; s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); }
function cta(label, fn) { const b = $('cta'); b.hidden = !label; if (label) { b.textContent = label; b.onclick = fn; } }

/* ---------- สลับฉาก ---------- */
const scenes = {};
let cur = null, epoch = 0, group = null, stopTick = null;
const alive = e => e === epoch;
function go(name) {
  const old = group, e = ++epoch;
  stopTick && stopTick(); cur && cur.exit && cur.exit();
  if (old) tween(.55, k => { old.position.y = -9 * k; old.rotation.z = -.12 * k; }, E.in).then(() => { scene.remove(old); P.dispose(old); });
  cta(null); $('nav').hidden = $('letter').hidden = true; $('count').textContent = '';
  document.body.dataset.scene = state.scene = name;
  group = new Stage.T.Group(); scene.add(group);
  cur = scenes[name]; cur.enter(e, group);
  stopTick = Stage.tick((dt, t) => cur.tick && cur.tick(dt, t));
}
const focus = (dof, dim = 0, sec = .9) => { const a = look.dof, b = look.dim; tween(sec, k => { look.dof = a + (dof - a) * k; look.dim = b + (dim - b) * k; }); };
const zoom = (z, sec = 1, ease = E.io) => { const a = look.zoom; return tween(sec, k => look.zoom = a + (z - a) * k, ease); };
function drop(o, y, delay = 0) { const y0 = y + 7; o.position.y = y0; return tween(.95, k => { o.position.y = y0 + (y - y0) * k; }, k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; }, delay); }
function squash(o, s = 1, amt = .14) { return tween(.5, k => { const q = Math.sin(k * 14) * amt * (1 - k); o.scale.set(s * (1 + q), s * (1 - q), s * (1 + q)); }, E.lin); }

/* ---------- เล่นพลุอิสระ: แตะ = จุดพลุ, ลาก = ไฟเย็น ---------- */
// จับแบบพลุจากถุงที่สับแล้ว จะได้ไม่ออกแบบเดิมซ้ำติดกัน
const rnd = (a, b) => a + Math.random() * (b - a);
let bag = [], lastKind = '';
function draw() {
  if (!bag.length) { bag = ['heart', 'flower', 'gold', 'palm', 'ring'].sort(() => Math.random() - .5); if (bag[bag.length - 1] === lastKind) bag.reverse(); }
  return lastKind = bag.pop();
}
// โชว์พลุอัตโนมัติ: สุ่มทั้งแบบ ขนาด ตำแหน่ง จำนวน และจังหวะ
const show = {
  t: 0, n: 0, x: .5,
  start(t = .6) { this.t = t; this.n = 0; },
  tick(dt, { lo = .53, hi = .75, s = 1, name = true } = {}) {
    if (play.d) return;
    if ((this.t -= dt) > 0) return;
    const { W, H } = Stage.size(), R = (x, y, k, delay = 0, z = 1) => Stage.rocket({ x: W * x, y: H * y, kind: k, delay, s: s * z, text: C.to });
    const m = Math.random(), slow = Stage.calm ? 2 : 1; this.n++;
    if (name && this.n % 7 === 4) { R(.5, .66, 'text', 0, .95); this.t = 3.4 * slow; return; }
    if (m < .4) { let x; do x = rnd(.16, .84); while (Math.abs(x - this.x) < .2); this.x = x; R(x, rnd(lo, hi), draw(), 0, rnd(.8, 1.4)); this.t = rnd(.7, 1.5) * slow; }
    else if (m < .62) { const k = draw(), y = rnd(lo, hi), d = rnd(.18, .3); R(.5 - d, y, k); R(.5 + d, y, k, .12); this.t = rnd(1.3, 2.1) * slow; }
    else if (m < .84) { for (let i = 0; i < 3; i++) R(rnd(.14 + i * .25, .34 + i * .25), rnd(lo, hi), draw(), rnd(0, .8), rnd(.7, 1.15)); this.t = rnd(1.8, 2.6) * slow; }
    else { const k = draw(), d = Math.random() < .5 ? 1 : -1; for (let i = 0; i < 5; i++) R(.5 + d * (i - 2) * .18, lo + (hi - lo) * (.35 + .55 * Math.sin(i / 4 * Math.PI)), k, i * .17, .72); this.t = rnd(2.4, 3.2) * slow; }
  }
};
const play = {
  on: false, d: null,
  down(x, y) { this.d = { x, y, lx: x, ly: y, t: 0, moved: false }; },
  move(x, y) { const d = this.d; if (!d) return; if (Math.hypot(x - d.x, y - d.y) > 16) d.moved = true; d.lx = x; d.ly = y; },
  up() {
    const d = this.d; this.d = null; if (!d || d.moved) return;
    const { W, H } = Stage.size();
    Stage.rocket({ x: d.x, y: Math.max(H - d.y, H * .46), kind: draw(), text: C.to, s: 1 + Math.min(d.t, 1.2) * .6 });
  },
  tick(dt) { const d = this.d; if (!d) return; d.t += dt; const { H } = Stage.size(); Stage.sparkle(d.lx, H - d.ly, d.moved ? 8 : 1 + d.t * 6 | 0); }
};

/* ---------- 1 กล่องของขวัญ ---------- */
const papers = [P.wrapPaper('#a81f33', '#f6c36b', 'flower'), P.wrapPaper('#0f6b66', '#f4d9a0', 'stripe'), P.wrapPaper('#f3e2c2', '#d8963a', 'dot')];
const ribbons = [0xf2b355, 0xe8862a, 0xb81f33];
async function openGift(g, e) {
  const u = g.userData, base = g.scale.x;
  Sound.knock(); await squash(g, base, .1); if (!alive(e)) return;
  // ริบบิ้นคลายแล้วฝาเด้ง
  Sound.pop(); Sound.bells([72, 76, 79, 84, 88]);
  look.shake = .12;
  const p = g.localToWorld(V(0, 1.6, 0));
  puff(p, 170, { speed: 4.2, up: 3.4, life: 1.6, size: .2, spread: 1 }); conf.userData.pop(p, 1);
  tween(1.15, k => { u.lid.position.set(1.9 * k, 1.52 + 7.4 * k - 6.2 * k * k, .8 * k); u.lid.rotation.set(-2.2 * k, k, -3.4 * k); }, E.lin);
  tween(.5, k => { u.beam.material.opacity = k * .95; u.light.intensity = k * 5; }, E.out);
  await wait(.75);
}
const conf = P.confetti(); scene.add(conf); Stage.tick(dt => conf.userData.step(dt));

scenes.gift = {
  enter(e, g) {
    title(C.to + ' ' + C.from + 'มีอะไรจะให้ดู', 'แตะที่กล่อง แล้วเปิดเสียงด้วยนะ');
    focus(.62); look.zoom = 1; this.busy = false;
    const o = this.o = P.gift(papers[0], ribbons[0]); o.scale.setScalar(1.22); o.rotation.y = .55; o.position.y = P.DECK; g.add(o);
    this.halo = P.glow(0xffa64d, 7, .16); this.halo.position.set(0, -1.2, -1.6); g.add(this.halo);
    if (this.seen) drop(o, P.DECK); this.seen = true;
  },
  tick(dt, t) {
    if (this.busy) return;
    this.o.rotation.y = .55 + Math.sin(t * .5) * .16 + look.sx * .3;
    const w = t % 3.4; this.o.rotation.z = w < .7 ? Math.sin(w * 27) * .035 * (1 - w / .7) : 0;
    if (Math.random() < dt * 7) puff(V((Math.random() - .5) * 3, P.DECK + Math.random() * 2.6, 1), 1, { speed: .2, up: .3, life: 2, size: .1, grav: -.1 });
  },
  async primary() {
    if (this.busy) return; this.busy = true; const e = epoch;
    Sound.start(C.music); $('mute').hidden = false; hint('');
    this.o.rotation.z = 0; await openGift(this.o, e); if (!alive(e)) return;
    focus(.2, 0, .8); await zoom(1.5, .8, E.in); if (!alive(e)) return;
    look.zoom = 1; go('fire');
  },
  down(x, y) { if (Stage.hit(x, y, [this.o])) this.primary(); }
};

/* ---------- 2 จุดพลุด้วยมือตัวเอง ---------- */
scenes.fire = {
  async enter(e, g) {
    title('จุดพลุด้วยกันนะ', 'จับก้านไม้ขีด แล้วลากไฟไปแตะปลายชนวน');
    focus(.05); this.lit = 0; this.free = false; this.drag = false; this.auto = false;
    const mk = i => { const m = papers[i].clone(); ['map', 'metalnessMap'].forEach(k => { m[k] = papers[i][k].clone(); m[k].needsUpdate = true; m[k].repeat.set(2, 1.1); }); m.roughnessMap = m.metalnessMap; return m; };
    this.tubes = [[-1.42, 1.15, 0], [-.12, 1.6, 2], [1.12, 1.15, 1]].map(([x, h, p], i) => { const t = P.tube(mk(p), h); t.position.set(x, 0, .1); drop(t, P.DECK, i * .13).then(() => alive(e) && Sound.knock()); g.add(t); return t; });
    const m = this.m = P.match(); this.rest = V(Math.min(view.w * .5 * (1 - 2.6 / view.dist) - .4, 2.6), -view.h / 2 + .95, 2.6); m.position.copy(this.rest).add(V(0, -4, 0)); m.rotation.z = .16; g.add(m); this.to = this.rest.clone();
    await wait(.7); if (alive(e)) Sound.match();
  },
  tick(dt, t) {
    if (this.free) { show.tick(dt); return play.tick(dt); }
    const m = this.m; if (!m) return;
    const v = this.to.clone().sub(m.position), k = Math.min(1, dt * (this.drag ? 16 : 5)); m.position.addScaledVector(v, k);
    m.rotation.z += ((this.drag || this.auto ? .22 : .16) - Math.max(-.5, Math.min(.5, v.x * .5)) - m.rotation.z) * Math.min(1, dt * 9);
    const f = m.userData; f.flame.material.uniforms.lean.value += (-v.x * 1.1 - m.rotation.z * .5 - f.flame.material.uniforms.lean.value) * Math.min(1, dt * 7);
    f.flame.rotation.z = -m.rotation.z * .6; f.light.intensity = 2.2 + Math.sin(t * 23) * .25 + Math.random() * .3; f.halo.material.opacity = .42 + Math.random() * .07;
    const tip = Stage.px(f.tip());
    this.tubes.forEach(u => {
      const d = u.userData;
      if (d.p === undefined) {
        d.hint.material.opacity = .35 + .35 * Math.sin(t * 4 + u.position.x);
        const a = Stage.px(d.tip(0));
        if ((this.drag || (this.auto && u === this.target)) && Math.hypot(a.x - tip.x, a.y - tip.y) < 40) this.ignite(u);
      } else if (d.p < 1) puff(d.tip(d.p), 4, { speed: 1.7, up: .6, life: .35, size: .11, color: Math.random() < .5 ? Stage.COL.cream : Stage.COL.gold });
    });
  },
  async ignite(u) {
    const e = epoch, d = u.userData, n = ++this.lit, last = n === 3, sec = last ? 3 : 1.25;
    d.p = 0; d.hint.material.opacity = 0; d.ember.material.opacity = 1; d.light.intensity = 2.4; Sound.match(); Sound.fuse(sec);
    hint(last ? '' : n === 1 ? 'ติดแล้ว เหลืออีก 2 กระบอก' : 'กระบอกสุดท้าย เตรียมนับถอยหลัง');
    if (last) { this.auto = this.drag = false; this.to = this.rest.clone().add(V(1, -5, 0)); this.count(e); }
    await tween(sec, k => { d.p = k; d.burn(k); d.ember.scale.setScalar(.75 + Math.random() * .4); }, E.lin);
    if (!alive(e)) return;
    d.p = 1; d.ember.material.opacity = d.light.intensity = 0;
    const top = u.localToWorld(V(0, d.h, 0)), s = Stage.px(top), { W, H } = Stage.size();
    puff(top, 60, { speed: 1.7, up: 5, life: .6, size: .17 }); look.shake = .1;
    tween(.45, k => { u.scale.y = 1 - Math.sin(k * Math.PI) * .13; }, E.out);
    const from = { x0: s.x, y0: H - s.y };
    if (!last) { Stage.rocket({ ...from, x: W * (n === 1 ? .36 : .66), y: H * .74, kind: n === 1 ? 'heart' : 'gold', s: 1.15 }); return; }
    this.finale(e, from);
  },
  async count(e) {
    for (let i = 3; i > 0; i--) { if (!alive(e)) return; const c = $('count'); c.textContent = i; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); Sound.tick(3 - i); await wait(1); }
    if (alive(e)) $('count').textContent = '';
  },
  async finale(e, from) {
    const { W, H } = Stage.size(), R = (x, y, k, delay, s = 1, text) => Stage.rocket({ x: W * x, y: H * y, kind: k, delay, s, text });
    title('', '');
    Stage.rocket({ ...from, x: W * .5, y: H * .73, kind: 'text', text: String(C.year), s: 1.05 });
    R(.2, .84, 'flower', 1.5); R(.8, .82, 'ring', 1.75); R(.5, .62, 'gold', 2.5, 1.25); R(.25, .68, 'palm', 3.1); R(.76, .7, 'heart', 3.4, 1.1); R(.5, .82, 'flower', 4, 1.35); R(.16, .8, 'gold', 4.3); R(.86, .8, 'gold', 4.4);
    this.tubes.forEach((u, i) => tween(.9, k => { u.position.y = P.DECK - 4 * k; }, E.in, 1.6 + i * .1));
    await wait(3.2); if (!alive(e)) return;
    Sound.bells([72, 76, 79, 84, 88, 91]); title('Happy New Year ' + C.year, 'ถึง ' + C.to + ' จาก ' + C.from);
    await wait(2.6); if (!alive(e)) return;
    this.free = true; show.start(); hint('พลุขึ้นแบบสุ่มไปเรื่อย ๆ แตะฟ้าเพิ่มเองได้ กดค้างให้ลูกใหญ่ขึ้น'); cta('ดูรูปของเรา', () => go('camera'));
  },
  async primary() { const u = this.tubes.find(u => u.userData.p === undefined); if (this.free) { const { W, H } = Stage.size(); Stage.rocket({ x: W * (.2 + Math.random() * .6), y: H * (.6 + Math.random() * .25), kind: draw(), text: C.to }); } else if (u) this.reach(u); },
  // แตะที่กระบอก ไม้ขีดจะวิ่งไปจุดให้
  async reach(u) { if (this.auto) return; const e = epoch; this.auto = true; this.target = u; const s = Stage.px(u.userData.tip(0)), tip = Stage.at(s.x, s.y, 2.6), a = .22; this.to = V(tip.x + Math.sin(a) * 1.8, tip.y - Math.cos(a) * 1.8, 2.6); for (let i = 0; i < 30 && u.userData.p === undefined; i++) { await wait(.05); if (!alive(e)) return; } if (u.userData.p === undefined) this.ignite(u); await wait(.25); if (alive(e) && this.lit < 3) { this.auto = false; this.to = this.rest.clone(); } },
  down(x, y) { if (this.free) return play.down(x, y); if (this.lit >= 3) return; this.sx = x; this.sy = y; this.moved = false; this.held = true; },
  move(x, y) {
    if (this.free) return play.move(x, y); if (!this.held || this.lit >= 3) return;
    if (Math.hypot(x - this.sx, y - this.sy) > 8) { this.moved = this.drag = true; this.auto = false; }
    if (this.drag) { const p = Stage.at(x, y, 2.6); this.to.set(p.x + .1, p.y - .75, 2.6); }
  },
  up(x, y) {
    if (this.free) return play.up(); this.held = false; if (this.lit >= 3) return;
    if (this.moved) { this.drag = false; this.to = this.rest.clone(); return; }
    const near = this.tubes.filter(u => u.userData.p === undefined).map(u => { const a = Stage.px(u.userData.tip(0)), b = Stage.px(u.localToWorld(V(0, .6, .3))); return [Math.min(Math.hypot(a.x - x, a.y - y), Math.hypot(b.x - x, b.y - y)), u]; }).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < 75) this.reach(near[1]);
  },
  exit() { play.d = null; }
};

/* ---------- 3 กล้องพิมพ์รูป ---------- */
function hang(g, n, big) {
  const half = Math.max(view.w / 2 + .3, 2), yEnd = view.h / 2 - (wide() ? 1.35 : 1.62), z = -1, L = P.garland(half, yEnd, big ? .5 : .32, z); g.add(L);
  const span = Math.min(view.w, 9.4), slot = span * .94 / n, s = Math.min(big || .64, slot / 1.36);
  const xs = Array.from({ length: n }, (_, i) => { if (wide() && !big) { const l = Math.ceil(n / 2), left = i < l, k = left ? i : i - l, m = left ? l : n - l, a = -span * .46, b = -2.1; const x = m === 1 ? (a + b) / 2 : a + (b - a) * k / (m - 1); return left ? x : -x; } return (i - (n - 1) / 2) * slot; });
  return { L, s, spot: i => V(xs[i], L.userData.y(xs[i]) - .79 * s, z + .06) };
}
const sway = (list, t) => list.forEach((o, i) => { const a = Math.sin(t * 1.3 + i * 1.9) * .05; o.rotation.z = a + (o.userData.kick || 0) * Math.sin(t * 9); o.userData.kick = (o.userData.kick || 0) * .97; o.rotation.y = Math.sin(t * .8 + i) * .14; });
scenes.camera = {
  enter(e, g) {
    if (!photos.length) return go('book');
    title('กล้องเก็บความทรงจำ', 'กดปุ่มแดงเพื่อพิมพ์รูป'); focus(.6);
    this.i = 0; this.busy = true; this.hung = []; this.now = null;
    this.line = hang(g, photos.length);
    const c = this.c = P.camera(); this.k = wide() ? 1.12 : 1.18; c.scale.setScalar(this.k); this.y = wide() ? -.35 : .3; g.add(c);
    c.rotation.y = -2.4; tween(1.2, k => { c.position.y = 7 + (this.y - 7) * k; c.rotation.y = -2.4 * (1 - k); }, E.back).then(() => { this.busy = false; });
  },
  tick(dt, t) {
    const c = this.c; if (!c) return;
    if (!this.busy) { c.position.y = this.y + Math.sin(t * 1.4) * .05; c.rotation.y = Math.sin(t * .6) * .1 + look.sx * .25; c.rotation.x = -look.sy * .1; }
    sway(this.hung, t); this.line.L.userData.bulbs.forEach((b, i) => b.material.opacity = .45 + .2 * Math.sin(t * 2 + i * 1.7));
    if (this.now && this.show) { this.now.rotation.y = Math.sin(t * .9) * .12 + look.sx * .4; this.now.rotation.z = -.04 + Math.sin(t * .7) * .02; }
  },
  async store(e) {
    const o = this.now, i = this.i - 1; if (!o) return; this.now = null; this.show = false; Sound.paper();
    const a = o.position.clone(), b = this.line.spot(i), s0 = o.scale.x, r = o.rotation.y; o.userData.veil.opacity = 0;
    await tween(.8, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * .5; o.scale.setScalar(s0 + (this.line.s - s0) * k); o.rotation.y = r * (1 - k); }, E.io);
    if (!alive(e)) return; o.userData.clip.visible = true; o.userData.kick = .16; this.hung.push(o); Sound.bells([84 + i % 3 * 3]);
  },
  async primary() {
    if (this.busy) return; const e = epoch; this.busy = true;
    if (this.now) { const st = this.store(e); if (this.i >= photos.length) { await st; return; } await wait(.55); if (!alive(e)) return; }
    if (this.i >= photos.length) return;
    const c = this.c, u = c.userData, i = this.i++; hint('');
    c.rotation.set(0, 0, 0);
    tween(.28, k => { u.btn.position.z = .57 - Math.sin(k * Math.PI) * .07; }, E.lin); await wait(.12);
    Sound.shutter(); look.shake = .05;
    if (!Stage.calm) { tween(.55, k => { u.flash.material.opacity = 1 - k; u.flash.scale.setScalar(6 + k * 7); u.bulb.material.emissiveIntensity = 4 * (1 - k) + .12; }, E.out); $('flash').animate([{ opacity: .75 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); }
    tween(.4, k => { c.position.z = -Math.sin(k * Math.PI) * .25; c.rotation.x = -Math.sin(k * Math.PI) * .07; }, E.out);
    await wait(.4); if (!alive(e)) return;
    const o = this.now = P.photo(photos[i].img, photos[i].caption); o.scale.setScalar(this.k * .98); group.add(o);
    const y0 = c.position.y - .1 * this.k, y1 = c.position.y - 1.72 * this.k, z = .5 * this.k;
    // ฟันเฟืองดันรูปออกเป็นจังหวะ
    await tween(1.15, k => { o.position.set(0, y0 + (y1 - y0) * k, z); c.rotation.z = Math.sin(k * 60) * .004; }, k => k + Math.sin(k * 25) * .014);
    if (!alive(e)) return; Sound.paper();
    const S = Math.min(view.w * .62 / 1.3, view.h * .5 / 1.58);
    tween(2.3, k => { o.userData.veil.opacity = 1 - k; }, E.io, .25);
    await tween(.8, k => { o.position.set(0, y1 + (-.35 - y1) * k, z + (2.6 - z) * k); o.scale.setScalar(this.k * .98 + (S * .84 - this.k * .98) * k); o.rotation.x = -Math.sin(k * Math.PI) * .5; }, E.io);
    if (!alive(e)) return; this.show = true; this.busy = false;
    const done = this.i >= photos.length; hint(done ? 'แตะเพื่อแขวนรูปใบสุดท้าย' : 'แตะเพื่อแขวนรูป แล้วพิมพ์ใบต่อไป');
    if (done) cta('ดูกองรูปของเรา', async () => { cta(null); hint(''); if (this.now) { this.busy = true; await this.store(e); await wait(.5); } if (alive(e)) go('book'); });
  },
  down() { this.primary(); }
};

/* ---------- 4 กองรูปความทรงจำ: ปัดออกทีละใบ แตะเพื่อพลิก ---------- */
scenes.book = {
  enter(e, g) {
    if (!months.length) return go('pick');
    title('ปี ' + (C.year - 1) + ' ของเรา', 'ปัดรูปออกเพื่อดูใบต่อไป แตะเพื่อพลิก'); focus(.72, .08);
    this.p = 0; this.busy = true; this.d = null;
    const n = months.length, s = this.s = Math.min(view.w * .8 / P.SW, view.h * .52 / P.SH);
    this.list = months.map((m, i) => {
      const o = P.snap(m.faces); o.scale.setScalar(s); g.add(o);
      const tilt = i ? (i % 2 ? 1 : -1) * (.05 + (i % 3) * .025) : -.02;
      o.userData = { home: V(i ? (i % 2 ? .07 : -.07) * s : 0, .05 - i * .04 * s, (n - i) * .06), tilt, turned: false, out: 0 };
      o.rotation.z = tilt; o.position.copy(o.userData.home); o.position.y += view.h;
      return o;
    });
    Promise.all(this.list.map((o, i) => tween(.8, k => { o.position.y = o.userData.home.y + view.h * (1 - k); }, E.back, (n - 1 - i) * .13))).then(() => { if (alive(e)) { this.busy = false; Sound.paper(); } });
    $('nav').hidden = false; this.sync();
  },
  sync() { $('pageno').textContent = this.p + 1 + ' / ' + months.length; $('prev').disabled = !this.p; $('next').disabled = this.p >= months.length - 1; if (this.p === months.length - 1) cta('ไปเลือกของขวัญ', () => go('pick')); },
  tick(dt, t) {
    if (this.busy || this.d || !this.list) return;
    const o = this.list[this.p], u = o.userData;
    o.rotation.y = (u.turned ? Math.PI : 0) + Math.sin(t * .9) * .06 + look.sx * .1; o.rotation.x = -look.sy * .05;
    o.position.z += (u.home.z + .35 * this.s - o.position.z) * Math.min(1, dt * 8);
  },
  // พาใบหนึ่งจากตรงที่อยู่ไปยังจุดหมาย
  async slide(o, to, rz, sec, ease = E.io) {
    const a = o.position.clone(), r = o.rotation.z, ry = o.rotation.y, ty = o.userData.turned ? Math.PI : 0;
    await tween(sec, k => { o.position.lerpVectors(a, to, k); o.rotation.z = r + (rz - r) * k; o.rotation.y = ry + (ty - ry) * k; o.rotation.x *= 1 - k; }, ease);
  },
  async next(dx = -1, dy = .1) {
    if (this.busy) return; const o = this.list[this.p], u = o.userData;
    this.busy = true;
    if (this.p >= months.length - 1) { await this.slide(o, u.home, u.tilt, .45, E.back); this.busy = false; return; }
    u.out = Math.sign(dx) || -1; Sound.paper(); this.p++; this.sync();
    const l = Math.hypot(dx, dy) || 1, far = view.w / 2 + P.SW * this.s + 1;
    await this.slide(o, V(u.out * far, u.home.y + dy / l * far * .5, u.home.z + .5), -u.out * .7, .55, E.out);
    o.visible = false; this.busy = false;
  },
  async prev() {
    if (this.busy || !this.p) return; this.busy = true; Sound.paper();
    const now = this.list[this.p]; now.userData.turned = false; now.rotation.set(0, 0, now.userData.tilt); now.position.copy(now.userData.home);
    const o = this.list[--this.p], u = o.userData; this.sync(); o.visible = true; u.turned = false;
    await this.slide(o, u.home, u.tilt, .55, E.out); this.busy = false;
  },
  async flip() {
    if (this.busy) return; this.busy = true; Sound.paper();
    const o = this.list[this.p], u = o.userData, a = o.rotation.y; u.turned = !u.turned; const b = u.turned ? Math.PI : 0;
    await tween(.7, k => { o.rotation.y = a + (b - a) * k; o.position.z = u.home.z + (.35 + Math.sin(k * Math.PI) * 1.4) * this.s; }, E.io);
    this.busy = false;
  },
  turn(d) { d > 0 ? this.next() : this.prev(); },
  primary() { this.list[this.p].userData.turned ? this.next() : this.flip(); },
  down(x, y) { if (!this.busy) this.d = { x, y, moved: false }; },
  move(x, y) {
    const d = this.d; if (!d) return; const dx = x - d.x, dy = y - d.y; if (Math.hypot(dx, dy) > 10) d.moved = true; if (!d.moved) return;
    const o = this.list[this.p], u = o.userData, k = view.w / Stage.size().W;
    o.position.set(u.home.x + dx * k, u.home.y - dy * k, u.home.z + .5 * this.s); o.rotation.z = u.tilt - dx * k * .14;
  },
  up(x, y) {
    const d = this.d; this.d = null; if (!d) return;
    const dx = x - d.x, dy = y - d.y;
    if (!d.moved) return this.flip();
    if (Math.hypot(dx, dy) > 60) return this.next(dx, -dy);
    const o = this.list[this.p], u = o.userData; this.busy = true; this.slide(o, u.home, u.tilt, .35, E.back).then(() => { this.busy = false; });
  },
  exit() { this.d = null; }
};

/* ---------- 5 ของขวัญ: ได้ครบทุกกล่อง เปิดทีละกล่อง ---------- */
scenes.pick = {
  enter(e, g) {
    if (!C.coupons.length) return go('post');
    const all = C.coupons.slice(0, 3), n = all.length;
    title('ของขวัญ ' + n + ' กล่อง', 'ไม่ต้องเลือก ให้หมดเลย แตะเปิดทีละกล่อง'); focus(.62);
    this.sel = null; this.tk = null; this.got = []; this.showing = false; this.busy = true;
    const s = this.s = wide() ? .95 : .55;
    this.left = all.map((c, i) => { const o = P.gift(papers[i], ribbons[i]); o.scale.setScalar(s); o.position.set(this.slot(i, n), 0, .2); o.rotation.y = .35 + i * .2; o.userData.c = c; o.userData.i = i; g.add(o); drop(o, P.DECK, i * .14).then(() => { if (alive(e)) Sound.knock(); }); return o; });
    wait(1.2).then(() => this.busy = false);
  },
  slot(i, n) { return (i - (n - 1) / 2) * (wide() ? 2.6 : view.w / 3.12); },
  tick(dt, t) {
    if (this.showing) return this.got.forEach((tk, i) => { tk.rotation.y = Math.sin(t * .9 + i * .8) * .16 + look.sx * .6; tk.rotation.x = -look.sy * .2; });
    if (this.tk) { this.tk.rotation.y = Math.sin(t * .9) * .3 + look.sx * .9; this.tk.rotation.x = Math.sin(t * .7) * .09 - look.sy * .35; return; }
    if (!this.sel && !this.busy) this.left.forEach(o => { const i = o.userData.i, w = (t + i * .9) % 2.7; o.position.y = P.DECK + (w < .5 ? Math.max(0, Math.sin(w * 6.283)) * .16 : 0); o.rotation.y = .35 + i * .2 + Math.sin(t * .5 + i) * .1; });
  },
  async choose(o) {
    if (this.busy || this.sel) return; this.busy = true; this.sel = o; this.taps = 3; const e = epoch; title('กล่องนี้ก่อน', ''); Sound.bells([76, 83]);
    this.left.filter(x => x !== o).forEach(x => { const a = x.position.clone(), to = (a.x < o.position.x ? -1 : 1) * (view.w / 2 + 3); tween(.7, k => { x.position.x = a.x + (to - a.x) * k; x.rotation.y += .05; }, E.in); });
    const a = o.position.clone(), S = wide() ? 1.2 : 1.28; await tween(.8, k => { o.position.set(a.x * (1 - k), P.DECK + Math.sin(k * Math.PI) * .7, a.z + .3 * k); o.scale.setScalar(this.s + (S - this.s) * k); o.rotation.y = .5 + (1 - k) * 2; }, E.io);
    if (!alive(e)) return; this.S = S; this.busy = false; hint('แตะกล่อง 3 ครั้งเพื่อแกะ');
  },
  async knock() {
    if (this.busy) return; const e = epoch, o = this.sel, u = o.userData; this.busy = true; this.taps--;
    if (this.taps > 0) {
      Sound.knock(); Sound.tick(3 - this.taps); hint('อีก ' + this.taps + ' ครั้ง'); puff(o.localToWorld(V(0, 1.5, 0)), 40, { speed: 2.4, up: 1.4, life: .8 });
      const L = (3 - this.taps) * .1; tween(.3, k => { u.lid.position.y = 1.52 + L * k; u.beam.material.opacity = L * 1.6; u.light.intensity = L * 7; }, E.back);
      await squash(o, this.S, .13); this.busy = false; return;
    }
    hint(''); await openGift(o, e); if (!alive(e)) return;
    const c = u.c, tk = P.ticket(C.to, c.title, c.detail), S = wide() ? 1.2 : view.w * .84 / 3.9; group.add(tk);
    this.left = this.left.filter(x => x !== o); this.got.push(tk); this.tS = S;
    title('ได้ของขวัญแล้ว', ''); Sound.bells([72, 79, 84, 88, 91]);
    tween(1, k => { o.position.y = P.DECK - 10 * k; }, E.in, .5);
    const y0 = P.DECK + 1.2, y1 = wide() ? .1 : .3;
    await tween(1.7, k => { tk.position.set(0, y0 + (y1 - y0) * k, .4 + 1 * k); tk.scale.setScalar(Math.max(.05, S * k)); tk.rotation.y = (1 - k) * 12.566; }, E.out);
    if (!alive(e)) return; this.tk = tk; hint('ขยับนิ้วดูฟอยล์ทองวิบวับได้');
    if (this.left.length) cta('เปิดกล่องต่อไป (เหลือ ' + this.left.length + ')', () => this.again());
    else if (this.got.length > 1) cta('ดูของขวัญทั้งหมด', () => this.all());
    else cta('มีจดหมายอีกฉบับ', () => go('post'));
  },
  // เก็บคูปองใบที่ได้ แล้วเรียกกล่องที่เหลือกลับมา
  async again() {
    const e = epoch, tk = this.tk; cta(null); hint(''); this.tk = null; this.busy = true; Sound.paper();
    const y = tk.position.y; await tween(.55, k => { tk.position.y = y + view.h * k; }, E.in); if (!alive(e)) return; tk.visible = false;
    this.sel = null; title('เปิดกล่องต่อไป', 'แตะกล่องที่เหลือ');
    const n = this.left.length;
    await Promise.all(this.left.map((o, i) => { const a = o.position.clone(), to = this.slot(i, n); return tween(.7, k => { o.position.set(a.x + (to - a.x) * k, P.DECK, .2); }, E.out); }));
    if (alive(e)) this.busy = false;
  },
  async all() {
    const e = epoch; cta(null); this.tk = null; title('ของตัวทั้งหมดเลย', ''); Sound.bells([72, 76, 79, 84, 88, 91]);
    const n = this.got.length, gap = view.h * .56 / n, S = Math.min(this.tS * .9, gap / 2.45);
    await Promise.all(this.got.map((tk, i) => {
      const a = tk.position.clone(), b = V(0, ((n - 1) / 2 - i) * gap + .05, .6), s0 = tk.scale.x; if (!tk.visible) { a.set(0, view.h, .6); tk.visible = true; }
      return tween(.9, k => { tk.position.lerpVectors(a, b, k); tk.scale.setScalar(s0 + (S - s0) * k); tk.rotation.y = 0; }, E.back, i * .18);
    }));
    if (!alive(e)) return; this.showing = true; puff(V(0, 0, 1.4), 150, { speed: 4, up: 2.6, life: 1.5, size: .18, spread: 1 }); cta('มีจดหมายอีกฉบับ', () => go('post'));
  },
  primary() { if (this.tk || this.showing || !this.left) return; this.sel ? this.knock() : this.left[0] && this.choose(this.left[0]); },
  down(x, y) { if (this.tk || this.showing) return; if (this.sel) return this.knock(); let o = Stage.hit(x, y, this.left); while (o && !this.left.includes(o)) o = o.parent; if (o) this.choose(o); }
};

/* ---------- 6 จดหมาย ---------- */
scenes.post = {
  enter(e, g) {
    title('จดหมายถึง' + C.to, 'แตะตราครั่งเพื่อเปิด'); focus(.66, .05); this.busy = true; this.open = false;
    const o = this.o = P.envelope(C.to); this.S = Math.min(1.35, view.w * .9 / 3.7); o.scale.setScalar(this.S); g.add(o); o.rotation.set(.5, 0, -.4);
    tween(1.2, k => { o.position.set(5 * (1 - k), 5 * (1 - k) - .25, 0); o.rotation.set(.5 * (1 - k), 1.5 * (1 - k), -.4 * (1 - k) - .03); }, E.back).then(() => { this.busy = false; });
    Sound.paper();
  },
  tick(dt, t) { if (this.open || this.busy) return; const o = this.o; o.position.y = -.25 + Math.sin(t * 1.2) * .06; o.rotation.y = Math.sin(t * .7) * .1 + look.sx * .35; o.rotation.x = -look.sy * .15; },
  async primary() {
    if (this.busy || this.open) return; const e = epoch, o = this.o, u = o.userData; this.open = true; hint('');
    Sound.knock(); puff(u.seal.getWorldPosition(V(0, 0, 0)), 40, { speed: 1.8, up: .6, life: .7, color: Stage.COL.coral });
    await tween(.3, k => u.seal.scale.setScalar(1 - Math.sin(k * Math.PI) * .12)); if (!alive(e)) return; Sound.paper();
    tween(.6, k => { o.position.y = -.25 - 1.1 * k; o.rotation.set(0, 0, -.03 * (1 - k)); });
    await tween(.85, k => { u.flap.rotation.x = -Math.PI * .985 * k; if (k > .55) { u.flap.position.z = -.045; u.seal.visible = false; } }, E.io); if (!alive(e)) return; Sound.paper();
    await tween(.95, k => { u.letter.position.y = 2.35 * k; }, E.io); if (!alive(e)) return;
    u.letter.position.z = .1; focus(.95, .3, .8);
    await tween(.7, k => { u.letter.position.set(0, 2.35 - 1.2 * k, .1 + 3 * k); u.letter.scale.setScalar(1 + .12 * k); }, E.io); if (!alive(e)) return;
    showLetter(); tween(.4, k => { o.position.y = -1.35 - 7 * k; }, E.in);
  },
  down() { this.primary(); }
};
$('lTo').textContent = 'ถึง ' + C.to; $('stampYear').textContent = C.year; $('sign').textContent = 'รักนะ จาก' + C.from;
C.message.split('\n').forEach((l, i) => { const p = document.createElement('p'); p.textContent = l; p.style.animationDelay = .5 + i * .55 + 's'; $('msg').append(p); });
$('sign').style.animationDelay = .6 + C.message.split('\n').length * .55 + 's';
function showLetter() { title('', ''); $('letter').hidden = false; $('letter').scrollTop = 0; Sound.bells([79, 76, 72]); }
const reply = $('reply'), said = t => { $('status').textContent = t; };
reply.oninput = () => { state.reply = reply.value; said(''); };
$('copy').onclick = async () => {
  const v = reply.value.trim(); if (!v) return said('พิมพ์ข้อความก่อนนะ');
  try { await navigator.clipboard.writeText(v); said('คัดลอกแล้ว เอาไปวางในแชตส่งให้' + C.from + 'ได้เลย'); }
  catch (_) { reply.select(); said('คัดลอกอัตโนมัติไม่ได้ กดค้างที่ข้อความแล้วเลือกคัดลอก'); }
};
if (navigator.share && window.top === window.self) {
  $('share').hidden = false; $('share').textContent = 'ส่งให้' + C.from;
  $('share').onclick = () => { const v = reply.value.trim(); if (!v) return said('พิมพ์ข้อความก่อนนะ'); navigator.share({ text: v }).catch(() => {}); };
}
$('close').onclick = () => go('end');

/* ---------- 7 ฉากจบ ---------- */
scenes.end = {
  enter(e, g) {
    title('สุขสันต์วันปีใหม่', 'แตะท้องฟ้าจุดพลุได้เรื่อย ๆ เลย'); focus(.04);
    cta('เล่นอีกรอบ', () => go('gift')); show.start(1); this.hung = [];
    if (!photos.length) return;
    const h = this.h = hang(g, photos.length, .95);
    photos.forEach((p, i) => { const o = P.photo(p.img, p.caption), b = h.spot(i); o.userData.veil.opacity = 0; o.userData.clip.visible = true; o.scale.setScalar(h.s); o.position.copy(b); g.add(o); tween(1.1, k => { o.position.y = b.y + 5 * (1 - k); }, E.back, i * .12).then(() => { o.userData.kick = .12; }); this.hung.push(o); });
    h.L.position.y = 5; tween(1, k => { h.L.position.y = 5 * (1 - k); }, E.back);
  },
  tick(dt, t) {
    sway(this.hung, t); play.tick(dt); show.tick(dt, { lo: .5, hi: .76, s: .82, name: false });
  },
  primary() { const { W, H } = Stage.size(); Stage.rocket({ x: W * (.2 + Math.random() * .6), y: H * .62, kind: draw(), text: C.to }); },
  down(x, y) { play.down(x, y); }, move(x, y) { play.move(x, y); }, up() { play.up(); }, exit() { play.d = null; }
};

/* ---------- การแตะ ลาก และคีย์บอร์ด ---------- */
const cv = $('stage'); let ptr = null;
const aim = ev => { look.px = ev.clientX / innerWidth * 2 - 1; look.py = 1 - ev.clientY / innerHeight * 2; };
cv.addEventListener('pointerdown', ev => { if (ptr !== null) return; ptr = ev.pointerId; try { cv.setPointerCapture(ptr); } catch (_) {} aim(ev); cur && cur.down && cur.down(ev.clientX, ev.clientY); });
cv.addEventListener('pointermove', ev => { aim(ev); if (ev.pointerId === ptr && cur && cur.move) cur.move(ev.clientX, ev.clientY); });
const end = ev => { if (ev.pointerId !== ptr) return; ptr = null; if (cur && cur.up) cur.up(ev.clientX, ev.clientY); };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
addEventListener('keydown', ev => {
  if (/BUTTON|TEXTAREA/.test(document.activeElement.tagName) || !$('letter').hidden) return;
  if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cur.primary && cur.primary(); }
  if (state.scene === 'book' && /Arrow(Right|Up|Left|Down)/.test(ev.key)) scenes.book.turn(/Right|Up/.test(ev.key) ? 1 : -1);
});
$('next').onclick = () => scenes.book.turn(1); $('prev').onclick = () => scenes.book.turn(-1);
let muted = false;
$('mute').onclick = () => { muted = !muted; Sound.mute(muted); $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? 'เปิดเสียง' : 'ปิดเสียง'); };

/* ---------- เริ่ม ---------- */
const timeout = new Promise(r => setTimeout(r, 2500));
await Promise.race([timeout, Promise.all(['500 40px Mali', '700 40px Mali', '500 40px Anuphan', '600 40px Anuphan'].map(f => document.fonts.load(f, 'กขA').catch(() => {})))]);
const fill = (list, off) => Promise.all(list.map(async (p, i) => ({ ...p, img: await P.load(p, i + off) })));
const [photos, months] = await Promise.all([fill(C.photos, 0), fill(C.months, 2)]);
months.forEach((m, i) => { m.faces = P.snapFaces(m, i, i === months.length - 1); });
scene.add(P.deck());
// วาดของทุกชิ้นหนึ่งครั้งระหว่างโหลด จะได้ไม่สะดุดตอนเปลี่ยนฉาก
{
  const warm = new Stage.T.Group(), tb = P.tube(papers[0], 1);
  warm.add(...papers.map((p, i) => P.gift(p, ribbons[i])), tb, P.match(), P.camera(), P.envelope(C.to), P.ticket(C.to, 'ก', 'ก'), P.garland(2, 2, .3, -1), ...photos.map(p => P.photo(p.img, p.caption)));
  warm.add(...months.map(m => P.snap(m.faces)));
  scene.add(warm); Stage.resize(); Stage.step(.016); Stage.draw(.016); scene.remove(warm); P.dispose(warm);
}
Stage.begin();
let resizeT; Stage.onresize = () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (['camera', 'end', 'fire'].includes(state.scene) && !(state.scene === 'fire' && !scenes.fire.free)) { if (state.scene !== 'fire') go(state.scene); } }, 350); };
function boot(saved) { if (saved && saved.reply) reply.value = state.reply = saved.reply; go(saved && scenes[saved.scene] ? saved.scene : 'gift'); document.body.classList.add('ready'); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => state);
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
window.Card = { go, scenes, state };
})().catch(err => { console.error(err); document.getElementById('sub').textContent = 'เครื่องนี้แสดงภาพ 3 มิติไม่ได้ ลองเปิดด้วย Chrome หรือ Safari รุ่นใหม่'; document.body.classList.add('ready'); });
