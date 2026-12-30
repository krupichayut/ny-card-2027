// ของ 3 มิติทุกชิ้นในการ์ด ปั้นจากโค้ดและลวดลายที่วาดเอง
window.Props = (() => {
  const T = THREE, S = Stage, V = (x, y, z) => new T.Vector3(x, y, z);
  const HAND = 'Mali, "Leelawadee UI", cursive', BODY = 'Anuphan, "Leelawadee UI", sans-serif';

  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function tex(c, srgb = true) { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  const std = o => new T.MeshStandardMaterial({ roughness: .6, ...o });
  function mesh(g, m, shadow = true) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; }

  // ชื่อสองคนต้องอยู่เป็นก้อนเดียว ไม่ให้ตัวตัดคำภาษาไทยผ่ากลางชื่อ
  function words(text) {
    const names = [window.CARD.to, window.CARD.from].filter(Boolean);
    const cut = t => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(t)].map(s => s.segment) : t.split(/(\s+)/);
    if (!names.length) return cut(text);
    const re = new RegExp('(' + names.map(n => n.replace(/[.*+?^$\{}()|[\]\\]/g, '\\$&')).join('|') + ')');
    return text.split(re).filter(Boolean).flatMap(t => names.includes(t) ? [t] : cut(t));
  }
  function wrap(x, text, max) {
    const out = [];
    text.split('\n').forEach(p => {
      let line = '';
      words(p).forEach(w => { if (line && x.measureText(line + w).width > max) { out.push(line.trim()); line = w.trim() ? w : ''; } else line += w; });
      out.push(line.trim());
    });
    return out;
  }

  // กล่องขอบมน วางตั้งตามแกน y จุดกึ่งกลางอยู่ที่ 0
  function box(w, h, d, r = .08, b = .03) {
    const s = new T.Shape(), x = w / 2 - b, z = d / 2 - b;
    s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z);
    s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
    const g = new T.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.center(); return g;
  }

  const glowTex = tex(canvas(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.42)'); g.addColorStop(.6, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  function glow(color, size, op = 1) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, opacity: op, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(size); return s;
  }

  /* ---------- ระเบียงไม้ริมน้ำ ---------- */
  function deck() {
    const c = canvas(1024, 512, (x, w, h) => {
      for (let i = 0; i < 6; i++) {
        const y = i * h / 6, ph = h / 6, l = 20 + Math.random() * 7;
        x.fillStyle = `hsl(${20 + Math.random() * 8},${30 + Math.random() * 8}%,${l}%)`; x.fillRect(0, y, w, ph);
        for (let k = 0; k < 46; k++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '10,5,4' : '190,130,90'},${Math.random() * .13})`; x.lineWidth = Math.random() * 2.2; const yy = y + Math.random() * ph; x.beginPath(); x.moveTo(0, yy); for (let u = 0; u <= w; u += 64) x.lineTo(u, yy + Math.sin(u * .006 + k) * 5); x.stroke(); }
        x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(0, y, w, 4); x.fillStyle = 'rgba(255,200,150,.12)'; x.fillRect(0, y + 4, w, 2);
      }
    });
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1);
    const t2 = tex(c); t2.wrapS = t2.wrapT = T.RepeatWrapping; t2.repeat.set(3, .5);
    const top = std({ map: t, roughness: .78, color: 0xd2bcae, envMapIntensity: .22 }), front = std({ map: t2, roughness: .75, color: 0xb8a8a0, envMapIntensity: .2 });
    const m = mesh(new T.BoxGeometry(30, 6, 4.4), [front, front, top, front, front, front]);
    m.castShadow = false; m.position.set(0, -5.6, 0); return m;
  }
  const DECK = -2.6;

  /* ---------- กระดาษห่อลายฟอยล์ ---------- */
  function wrapPaper(base, foil, motif) {
    const paint = (bg, fg) => canvas(512, 512, (x, w) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, w); x.fillStyle = x.strokeStyle = fg;
      if (motif === 'stripe') { x.lineWidth = 13; for (let i = -8; i < 17; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 512, 512); x.stroke(); x.lineWidth = i % 2 ? 13 : 4; } }
      else if (motif === 'dot') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 128 + (j % 2 ? 96 : 32), j * 128 + 64, j % 2 ? 15 : 21, 0, 7); x.fill(); }
      else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        // ดอกพิกุลฟอยล์
        const cx = i * 128 + (j % 2 ? 96 : 32), cy = j * 128 + 64, R = j % 2 ? 23 : 34;
        for (let k = 0; k < 8; k++) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 4); x.beginPath(); x.ellipse(0, -R * .62, R * .17, R * .4, 0, 0, 7); x.fill(); x.restore(); }
        x.beginPath(); x.arc(cx, cy, R * .17, 0, 7); x.fill();
        x.beginPath(); x.arc(i * 128 + (j % 2 ? 32 : 96), cy, 4, 0, 7); x.fill();
      }
    });
    const map = tex(paint(base, foil)), mr = tex(paint('rgb(0,150,0)', 'rgb(0,88,170)'), false);
    [map, mr].forEach(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 1.3, 1 / 1.3); });
    return new T.MeshStandardMaterial({ map, metalnessMap: mr, roughnessMap: mr, metalness: 1, roughness: 1, envMapIntensity: 1.1 });
  }

  // ริบบิ้นที่กวาดไปตามเส้นโค้ง
  function ribbon(fn, n, mat) {
    const p = [], uv = [], idx = [], M = 4;
    for (let i = 0; i <= n; i++) { const { c, s, w, nrm } = fn(i / n); for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1, q = c.clone().addScaledVector(s, u * w).addScaledVector(nrm, (1 - u * u) * w * .13); p.push(q.x, q.y, q.z); uv.push(i / n, j / M); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return mesh(g, mat);
  }
  function bow(color) {
    const g = new T.Group(), m = new T.MeshPhysicalMaterial({ color, roughness: .36, clearcoat: .35, clearcoatRoughness: .4, side: T.DoubleSide, envMapIntensity: 1.25 });
    const loop = (ang, L, h, lift, w) => {
      const o = ribbon(t => {
        const a = t * 2 * Math.PI, x = L * .5 * (1 - Math.cos(a)), y = -h * Math.sin(a) * Math.sin(Math.PI * t) + lift * x;
        const dx = L * .5 * Math.sin(a), dy = -h * Math.cos(a);
        return { c: V(x, y, 0), s: V(0, 0, 1), w: w * (.34 + .66 * Math.pow(Math.sin(Math.PI * t), .7)), nrm: V(-dy, dx, 0).normalize() };
      }, 40, m);
      o.rotation.y = ang; g.add(o); return o;
    };
    [[.25, 1.0, .5, .42, .2], [Math.PI + .25, 1.0, .5, .42, .2], [1.35, .82, .42, .6, .18], [Math.PI + 1.35, .82, .42, .6, .18], [-.85, .74, .38, .95, .17], [Math.PI - .85, .74, .38, .95, .17]].forEach(a => loop(...a));
    [[.75, 1], [2.5, -1]].forEach(([ang, k]) => {
      const o = ribbon(t => ({ c: V(t * 1.05, .06 + Math.sin(t * 7) * .06 * (1 - t) - t * t * .05, k * t * t * .25), s: V(0, 0, 1), w: .15, nrm: V(0, 1, 0) }), 24, m); o.rotation.y = -ang; g.add(o);
    });
    const knot = mesh(new T.SphereGeometry(.17, 20, 14), m); knot.scale.set(1.1, .8, 1.1); knot.position.y = .13; g.add(knot);
    return g;
  }

  function gift(paper, ribbonColor) {
    const g = new T.Group(), rm = new T.MeshPhysicalMaterial({ color: ribbonColor, roughness: .38, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: 1.2 });
    const body = mesh(box(1.9, 1.5, 1.9, .05), paper); body.position.y = .75; g.add(body);
    [[1.93, .32], [.32, 1.93]].forEach(([w, d]) => { const b = mesh(box(w, 1.49, d, .01, .012), rm); b.position.y = .75; g.add(b); });
    const inside = new T.Mesh(new T.PlaneGeometry(1.76, 1.76), new T.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false })); inside.rotation.x = -Math.PI / 2; inside.position.y = 1.512; g.add(inside);
    const lid = new T.Group(); lid.position.y = 1.52;
    const top = mesh(box(2.06, .42, 2.06, .05), paper); top.position.y = .16; lid.add(top);
    [[2.09, .33], [.33, 2.09]].forEach(([w, d]) => { const b = mesh(box(w, .435, d, .01, .012), rm); b.position.y = .16; lid.add(b); });
    const bw = bow(ribbonColor); bw.position.y = .37; lid.add(bw); g.add(lid);
    const beam = glow(0xffc96b, 5, 0); beam.position.y = 1.9; g.add(beam);
    const light = S.lamp(0xffc070, 0, 7); light.position.y = 2; g.add(light);
    Object.assign(g.userData, { lid, bow: bw, beam, light });
    return g;
  }

  /* ---------- กระบอกพลุ ไม้ขีด ---------- */
  function tube(paper, h) {
    const g = new T.Group(), dark = std({ color: 0x15171c, roughness: .9 });
    const b = mesh(new T.CylinderGeometry(.36, .36, h, 40, 1, false), [paper, dark, dark]); b.position.y = h / 2; g.add(b);
    const gold = std({ color: 0xf2b85c, metalness: 1, roughness: .28 });
    [.05, h - .04].forEach(y => { const r = mesh(new T.CylinderGeometry(.385, .385, .1, 40, 1, true), gold); r.position.y = y; g.add(r); });
    const foot = mesh(box(.98, .1, .98, .12), std({ color: 0x3a2a24, roughness: .7 })); foot.position.y = .02; g.add(foot);
    const curve = new T.CatmullRomCurve3([V(0, h - .05, .1), V(.05, h + .24, .22), V(.24, h + .3, .38), V(.4, h + .06, .5), V(.42, h - .22, .55)]);
    const fg = new T.TubeGeometry(curve, 60, .026, 8), fuse = mesh(fg, std({ color: 0xe9dcc0, roughness: .95 })); g.add(fuse);
    const ember = glow(0xffa040, .9, 0), hint = glow(0xffc46a, .7, .5), light = S.lamp(0xffa24d, 0, 4);
    g.add(ember, hint, light);
    const burn = p => { fg.setDrawRange(0, Math.floor(60 * (1 - p)) * 48); const c = curve.getPoint(1 - p); ember.position.copy(c); hint.position.copy(c); light.position.copy(c).add(V(0, 0, .3)); };
    burn(0);
    Object.assign(g.userData, { burn, ember, hint, light, h, body: b, tip: p => g.localToWorld(curve.getPoint(1 - p)) });
    return g;
  }
  function match() {
    const g = new T.Group();
    const stick = mesh(box(.085, 1.5, .085, .01, .012), std({ color: 0xe0b57c, roughness: .8 })); stick.position.y = .75; g.add(stick);
    const char = mesh(box(.088, .24, .088, .01, .012), std({ color: 0x1c1512, roughness: 1 })); char.position.y = 1.42; g.add(char);
    const hd = mesh(new T.SphereGeometry(.085, 16, 12), std({ color: 0x2a1512, roughness: 1, emissive: 0xff4a12, emissiveIntensity: .9 })); hd.scale.y = 1.35; hd.position.y = 1.53; g.add(hd);
    const flame = new T.Mesh(new T.PlaneGeometry(.95, 1.35), new T.ShaderMaterial({
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms: { t: S.time, n: { value: S.noise }, on: { value: 1 }, lean: { value: 0 } },
      vertexShader: 'varying vec2 v; uniform float lean; void main(){ v=uv; vec3 p=position; p.x+=lean*uv.y*uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 v; uniform float t,on; uniform sampler2D n; void main(){
        float y=v.y/max(on,.01); if(y>1.) discard;
        float a=texture2D(n,vec2(v.x*.35,y*.35-t*.75)).r-.5, x=(v.x-.5)*2.+a*.75*y*y;
        float w=.52*pow(y,.42)*pow(1.-y,.72)*1.25; float e=abs(x)/max(w,.001);
        float body=1.-smoothstep(.35,1.05,e), core=1.-smoothstep(0.,.62,e+y*.35);
        vec3 c=mix(vec3(1.,.33,.05),vec3(1.,.72,.22),body)*body; c+=vec3(1.,.93,.7)*core*.85;
        c+=vec3(.12,.3,1.)*smoothstep(.2,.02,y)*body*.8; c*=smoothstep(0.,.05,y);
        gl_FragColor=vec4(c,1.); }`
    }));
    flame.position.set(0, 2.08, .02); flame.renderOrder = 15; g.add(flame);
    const halo = glow(0xff9a3c, 3.1, .5); halo.position.set(0, 1.95, 0); g.add(halo);
    const light = S.lamp(0xffa552, 2.4, 7); light.position.set(0, 2, .6); g.add(light);
    Object.assign(g.userData, { flame, halo, light, tip: () => g.localToWorld(V(0, 1.8, 0)) });
    return g;
  }

  /* ---------- กล้องพิมพ์รูป ---------- */
  function camera() {
    const g = new T.Group();
    const cream = new T.MeshPhysicalMaterial({ color: 0xe8d2aa, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 }), black = std({ color: 0x17181d, roughness: .45 }), chrome = std({ color: 0xdfe4ea, metalness: 1, roughness: .16 });
    const b = mesh(box(2.7, 1.55, 1.05, .28, .07), cream); b.position.y = .3; g.add(b);
    const mouth = mesh(box(2.78, .55, 1.4, .24, .06), black); mouth.position.set(0, -.68, .12); g.add(mouth);
    const lip = mesh(box(1.7, .05, .2, .02, .01), std({ color: 0x050507 })); lip.position.set(0, -.955, .5); g.add(lip);
    const ring = (r, d, z, m, r2 = r) => { const o = mesh(new T.CylinderGeometry(r2, r, d, 64), m); o.rotation.x = Math.PI / 2; o.position.set(0, .36, z); g.add(o); return o; };
    ring(.68, .16, .58, black); ring(.6, .22, .68, chrome, .57); ring(.52, .24, .73, black, .5);
    const grip = canvas(512, 32, (x, w, h) => { for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? '#08090b' : '#33363e'; x.fillRect(i * 8, 0, 8, h); } });
    ring(.555, .1, .74, std({ map: tex(grip), roughness: .5 }));
    [.4, .3].forEach((r, i) => { const o = mesh(new T.TorusGeometry(r, .018, 10, 64), i ? std({ color: 0xffb04d, metalness: 1, roughness: .3 }) : chrome); o.position.set(0, .36, .855); g.add(o); });
    const iris = new T.Mesh(new T.CircleGeometry(.4, 48), new T.MeshBasicMaterial({ map: tex(canvas(256, 256, x => { const a = x.createRadialGradient(128, 128, 10, 128, 128, 128); a.addColorStop(0, '#03060a'); a.addColorStop(.3, '#0a1a2a'); a.addColorStop(.55, '#1a4a63'); a.addColorStop(.72, '#5b3150'); a.addColorStop(1, '#05070b'); x.fillStyle = a; x.fillRect(0, 0, 256, 256); })) })); iris.position.set(0, .36, .853); g.add(iris);
    const glass = new T.Mesh(new T.SphereGeometry(.62, 48, 24, 0, Math.PI * 2, 0, .72), new T.MeshPhysicalMaterial({ color: 0x0b2236, roughness: .03, metalness: .1, transparent: true, opacity: .38, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 3 })); glass.rotation.x = Math.PI / 2; glass.position.set(0, .36, .43); g.add(glass);
    const fr = mesh(box(.62, .4, .1, .07, .02), chrome); fr.position.set(.88, .78, .52); g.add(fr);
    const bulb = new T.Mesh(new T.PlaneGeometry(.5, .29), new T.MeshStandardMaterial({ color: 0xf2f8ff, roughness: .2, emissive: 0xffffff, emissiveIntensity: .12, bumpScale: .03, bumpMap: tex(canvas(64, 64, x => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff' : '#000'; x.fillRect(i * 4, 0, 4, 64); } }), false) })); bulb.position.set(.88, .78, .582); g.add(bulb);
    const vf = mesh(box(.42, .32, .1, .06, .02), black); vf.position.set(-.92, .8, .52); g.add(vf);
    const vg = new T.Mesh(new T.PlaneGeometry(.3, .2), new T.MeshPhysicalMaterial({ color: 0x173349, roughness: .05, clearcoat: 1, envMapIntensity: 2.4 })); vg.position.set(-.92, .8, .582); g.add(vg);
    [0xe4505f, 0xffa63d, 0xffd873, 0x4fbfae].forEach((c, i) => { const s = mesh(box(.085, 1.28, .03, .005, .008), std({ color: c, roughness: .4 })); s.position.set(-1.12 + i * .092, .02, .53); s.scale.y = .56; s.position.y = .16; g.add(s); });
    const btn = mesh(new T.CylinderGeometry(.15, .165, .16, 40), new T.MeshPhysicalMaterial({ color: 0xe8313f, roughness: .25, clearcoat: 1 })); btn.rotation.x = Math.PI / 2; btn.position.set(.98, .12, .57); g.add(btn);
    const br = mesh(new T.TorusGeometry(.19, .03, 12, 40), chrome); br.position.set(.98, .12, .53); g.add(br);
    const tag = new T.Mesh(new T.PlaneGeometry(1.1, .26), new T.MeshBasicMaterial({ transparent: true, map: tex(canvas(512, 120, x => { x.font = `700 74px ${HAND}`; x.fillStyle = '#f4e6cc'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ความทรงจำ', 256, 58); })) })); tag.position.set(0, -.68, .825); g.add(tag);
    const flash = glow(0xffffff, 7, 0); flash.position.set(.88, .78, .9); g.add(flash);
    Object.assign(g.userData, { btn, bulb, flash });
    return g;
  }

  const faces = new WeakMap();
  function photo(img, caption) {
    const g = new T.Group(), W = 1.3, H = 1.58;
    const c = faces.get(img) || canvas(780, 948, (x, w, h) => {
      x.fillStyle = '#fdfaf1'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,100,70,${Math.random() * .035})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      x.drawImage(img, 48, 48, 684, 684); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; x.strokeRect(48, 48, 684, 684);
      x.fillStyle = '#33283b'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = 56; x.font = `500 ${fs}px ${HAND}`; while (x.measureText(caption).width > 1250 && fs > 30) x.font = `500 ${--fs}px ${HAND}`;
      let ls = wrap(x, caption, 700); if (ls.length > 1) { x.font = `500 ${Math.min(fs, 46)}px ${HAND}`; ls = wrap(x, caption, 700).slice(0, 3); }
      ls.forEach((l, i) => x.fillText(l, w / 2, 840 + (i - (ls.length - 1) / 2) * 68));
    });
    faces.set(img, c);
    const geo = new T.PlaneGeometry(W, H, 1, 12), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, -.05 * Math.pow(p.getY(i) / H * 2, 2)); geo.computeVertexNormals();
    const front = mesh(geo, new T.MeshStandardMaterial({ map: tex(c), color: new T.Color(.86, .97, 1.18), roughness: .6, envMapIntensity: .4, toneMapped: false }));
    const back = mesh(geo, new T.MeshStandardMaterial({ color: 0x2a2a30, side: T.BackSide, roughness: .8 })); g.add(front, back);
    const veil = new T.Mesh(new T.PlaneGeometry(1.14, 1.14, 1, 8), new T.MeshBasicMaterial({ color: 0x9aa79a, transparent: true, toneMapped: false }));
    { const q = veil.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -.05 * Math.pow((q.getY(i) + .14) / H * 2, 2) + .006); }
    veil.position.y = .14; g.add(veil); g.userData.veil = veil.material;
    const clip = mesh(box(.09, .26, .1, .01, .01), std({ color: 0xd8a463, roughness: .75 })); clip.position.set(0, .78, .03); clip.visible = false; g.add(clip); g.userData.clip = clip;
    return g;
  }

  /* ---------- กองรูปความทรงจำ: หน้าเป็นรูป หลังเป็นข้อความ ---------- */
  const SW = 2.5, SH = 3.1;
  function snapFaces(m, idx, last) {
    const tone = ['#c8384a', '#1f7f78', '#c26a12', '#2f6388', '#a83e6a'][idx % 5];
    const paper = (x, w, h, base) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(110,80,40,${Math.random() * .035})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2); } x.textAlign = 'center'; x.textBaseline = 'middle'; };
    const front = canvas(1000, 1240, (x, w, h) => {
      paper(x, w, h, '#fdfaf1'); x.drawImage(m.img, 40, 40, 920, 920);
      x.fillStyle = tone; x.font = `700 96px ${HAND}`; x.fillText(m.month, w / 2, 1062);
      x.fillStyle = '#8a7d80'; x.font = `500 40px ${BODY}`; x.fillText('แตะเพื่อพลิกดูหลังรูป', w / 2, 1166);
    });
    const back = canvas(1000, 1240, (x, w, h) => {
      paper(x, w, h, '#f8edd6');
      x.save(); x.translate(w / 2, 62); x.rotate(-.04); x.fillStyle = tone; x.globalAlpha = .45; x.fillRect(-170, -38, 340, 76); x.restore();
      x.fillStyle = tone; x.font = `700 92px ${HAND}`; x.fillText(m.month, w / 2, 230);
      x.fillStyle = '#3a2f3f'; let fs = 80, lines;
      do { x.font = `500 ${fs}px ${HAND}`; lines = wrap(x, m.text, 820); fs -= 4; } while (lines.length > 5 && fs > 44);
      const lh = fs * 1.55; lines.forEach((l, i) => x.fillText(l, w / 2, 640 + (i - (lines.length - 1) / 2) * lh));
      x.fillStyle = tone; x.save(); x.translate(w / 2, 1035); x.scale(3.2, 3.2); x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-30, -8, -12, -28, 0, -12); x.bezierCurveTo(12, -28, 30, -8, 0, 12); x.fill(); x.restore();
      x.fillStyle = '#8a7d80'; x.font = `500 40px ${BODY}`; x.fillText(last ? 'ใบสุดท้ายแล้ว' : 'ปัดออกเพื่อดูใบต่อไป', w / 2, 1166);
    });
    return { front, back };
  }
  function snap(f) {
    const g = new T.Group(), geo = new T.PlaneGeometry(SW, SH);
    const side = (c, s) => { const t = tex(c); if (s === T.BackSide) { t.repeat.x = -1; t.offset.x = 1; } return mesh(geo, new T.MeshStandardMaterial({ map: t, side: s, color: new T.Color(.84, .96, 1.18), roughness: .7, envMapIntensity: .35, toneMapped: false })); };
    g.add(side(f.front, T.FrontSide), side(f.back, T.BackSide)); return g;
  }

  /* ---------- คูปอง ---------- */
  function ticket(to, title, detail) {
    const w = 1280, h = 720;
    const face = foilOnly => canvas(w, h, x => {
      const F = foilOnly ? 'rgb(0,84,165)' : '#e2a746', paper = foilOnly ? 'rgb(0,190,0)' : '#fdf3dc', ink = foilOnly ? paper : '#3a2433', red = foilOnly ? 'rgb(0,84,165)' : '#c8384a';
      x.fillStyle = paper; x.fillRect(0, 0, w, h);
      if (!foilOnly) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fff8e8'); g.addColorStop(1, '#f8e3bd'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      x.strokeStyle = x.fillStyle = F; x.lineWidth = 16; x.strokeRect(34, 34, w - 68, h - 68); x.lineWidth = 4; x.strokeRect(58, 58, w - 116, h - 116);
      [[58, 58, 0], [w - 58, 58, 1], [w - 58, h - 58, 2], [58, h - 58, 3]].forEach(([a, b, r]) => { x.save(); x.translate(a, b); x.rotate(r * Math.PI / 2); for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(26 + k * 14, 10 + k * 3, Math.cos(k * .314) * 118, Math.sin(k * .314) * 118); x.lineWidth = 5; x.stroke(); } x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.restore(); });
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = ink; x.font = `500 42px ${BODY}`; x.fillText('คูปองสำหรับ ' + to, w / 2, 172);
      let fs = 132; x.font = `700 ${fs}px ${HAND}`; while (x.measureText(title).width > w - 250) x.font = `700 ${fs -= 4}px ${HAND}`; x.fillStyle = red; x.fillText(title, w / 2, 338);
      x.fillStyle = F; x.fillRect(w / 2 - 150, 446, 300, 5); x.beginPath(); x.arc(w / 2, 448, 12, 0, 7); x.fill();
      x.fillStyle = ink; x.font = `500 52px ${HAND}`; wrap(x, detail, w - 260).slice(0, 2).forEach((l, i) => x.fillText(l, w / 2, 524 + i * 86));
      if (!foilOnly) { x.globalCompositeOperation = 'destination-out'; [[0, h / 2], [w, h / 2]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 46, 0, 7); x.fill(); }); }
    });
    const mr = tex(face(true), false), map = tex(face(false));
    const m = new T.MeshStandardMaterial({ map, metalnessMap: mr, roughnessMap: mr, metalness: 1, roughness: 1, alphaTest: .5, side: T.DoubleSide, envMapIntensity: 1.35 });
    return mesh(new T.PlaneGeometry(3.9, 3.9 * h / w), m);
  }

  const CN = 170;
  function confetti() {
    const im = new T.InstancedMesh(new T.PlaneGeometry(.13, .085), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .35, metalness: .25 }), CN);
    const cs = [0xe4505f, 0xffb84d, 0x4fbfae, 0xfff1d6, 0xf58fae], d = [], o = new T.Object3D();
    for (let i = 0; i < CN; i++) { im.setColorAt(i, new T.Color(cs[i % 5])); d.push({ p: V(0, -99, 0), v: V(0, 0, 0), r: V(0, 0, 0), w: V(0, 0, 0) }); }
    im.frustumCulled = false;
    im.userData.pop = (at, k = 1) => d.forEach(q => { q.p.copy(at); const a = Math.random() * 6.283, s = (1 + Math.random() * 2.7) * k; q.v.set(Math.cos(a) * s, 4 + Math.random() * 6.5 * k, Math.sin(a) * s * .7); q.w.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6); });
    im.userData.step = dt => { d.forEach((q, i) => { if (q.p.y > -90) { const e = Math.exp(-1.7 * dt); q.v.multiplyScalar(e); q.v.y -= 5.2 * dt; q.v.x += Math.sin(q.r.x * 1.7) * dt * 1.4; q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); if (q.p.y < -9) q.p.y = -99; } o.position.copy(q.p); o.rotation.set(q.r.x, q.r.y, q.r.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; };
    im.userData.step(0); return im;
  }

  /* ---------- ซองจดหมายปิดครั่ง ---------- */
  function envelope(to) {
    const W = 3.7, H = 2.45, g = new T.Group();
    const paper = (tone, edge) => canvas(1110, 735, (x, w, h) => {
      x.fillStyle = tone; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(120,85,40,${Math.random() * .06})`; x.fillRect(Math.random() * w, Math.random() * h, 5, 1.5); }
      if (edge) { x.save(); x.beginPath(); x.rect(0, 0, w, h); x.rect(26, 26, w - 52, h - 52); x.clip('evenodd'); for (let i = -h; i < w + h; i += 84) { x.fillStyle = (i / 84 | 0) % 2 ? '#c8384a' : '#25697c'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 42, 0); x.lineTo(i + 42 - h * .6, h); x.lineTo(i - h * .6, h); x.fill(); } x.restore(); }
    });
    const mk = c => new T.MeshStandardMaterial({ map: tex(c), roughness: .85, envMapIntensity: .5, side: T.DoubleSide });
    const back = mesh(new T.PlaneGeometry(W, H), mk(paper('#d9c39a'))); back.position.z = -.03; g.add(back);
    const letter = mesh(new T.PlaneGeometry(W - .3, H - .25), new T.MeshStandardMaterial({ roughness: .85, envMapIntensity: .5, map: tex(canvas(1020, 660, (x, w, h) => { x.fillStyle = '#fdf6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(60,110,130,.22)'; x.lineWidth = 2; for (let y = 190; y < h; y += 72) { x.beginPath(); x.moveTo(60, y); x.lineTo(w - 60, y); x.stroke(); } x.fillStyle = '#c8384a'; x.font = `700 72px ${HAND}`; x.fillText('ถึง ' + to, 64, 126); })) })); g.add(letter);
    const uvFix = geo => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); return geo; };
    const ps = new T.Shape(); ps.moveTo(-W / 2, -H / 2); ps.lineTo(W / 2, -H / 2); ps.lineTo(W / 2, H / 2); ps.lineTo(.12, -.1); ps.quadraticCurveTo(0, -.18, -.12, -.1); ps.lineTo(-W / 2, H / 2);
    const pocket = mesh(uvFix(new T.ShapeGeometry(ps, 12)), mk(paper('#efdcb4', true))); pocket.position.z = .035; g.add(pocket);
    const fs = new T.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(-.16, -1.32); fs.quadraticCurveTo(0, -1.44, .16, -1.32); fs.lineTo(W / 2, 0);
    const flap = new T.Group(); flap.position.set(0, H / 2, .05);
    const fm = mesh(new T.ExtrudeGeometry(fs, { depth: .012, bevelEnabled: false }), std({ color: 0xe3c996, roughness: .85, envMapIntensity: .5 })); flap.add(fm);
    const wax = new T.MeshPhysicalMaterial({ color: 0xb3202f, roughness: .3, clearcoat: .8, clearcoatRoughness: .25 }), seal = new T.Group();
    const blob = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = .33 + Math.sin(a * 5) * .018 + Math.sin(a * 3 + 1) * .02; i ? blob.lineTo(Math.cos(a) * r, Math.sin(a) * r) : blob.moveTo(r, .33 * 0); }
    seal.add(mesh(new T.ExtrudeGeometry(blob, { depth: .03, bevelThickness: .035, bevelSize: .04, bevelSegments: 5 }), wax));
    const rg = mesh(new T.TorusGeometry(.25, .022, 10, 40), wax); rg.position.z = .068; seal.add(rg);
    const hs = new T.Shape(); hs.moveTo(0, -.15); hs.bezierCurveTo(-.24, .02, -.13, .2, 0, .085); hs.bezierCurveTo(.13, .2, .24, .02, 0, -.15);
    const hm = mesh(new T.ExtrudeGeometry(hs, { depth: .02, bevelThickness: .02, bevelSize: .015, bevelSegments: 4 }), wax); hm.position.z = .062; seal.add(hm);
    seal.position.set(0, -1.24, .05); flap.add(seal); g.add(flap);
    Object.assign(g.userData, { flap, seal, letter });
    return g;
  }

  /* ---------- สายไฟประดับ ---------- */
  function garland(half, yEnd, sag, z) {
    const g = new T.Group(), y = x => yEnd - sag * (1 - (x / half) * (x / half)), pts = [];
    for (let i = 0; i <= 24; i++) { const x = (i / 12 - 1) * half; pts.push(V(x, y(x), z)); }
    g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .014, 6), std({ color: 0x20161a, roughness: .9 })));
    const n = Math.round(half * 4), bulbs = [];
    for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * half, b = new T.Mesh(new T.SphereGeometry(.045, 12, 10), new T.MeshBasicMaterial({ color: 0xffe2a6, toneMapped: false })); b.position.set(x, y(x) - .07, z); const h = glow(0xffa94d, .62, .55); h.position.copy(b.position); g.add(b, h); bulbs.push(h); }
    Object.assign(g.userData, { y, bulbs }); return g;
  }

  /* ---------- รูปตัวอย่าง (เมื่อยังไม่ใส่รูปจริง) ---------- */
  function sample(i) {
    const L = [['#22304f', '#e8785e', '#ffd08a', '#5b3b55', 1], ['#5fb6cf', '#bfe6df', '#fff0cf', '#2b7f8f', 0], ['#0e1a33', '#27466b', '#6d6f93', '#0a1424', 2], ['#7fa9a0', '#d7e3c8', '#fff4d8', '#2f5b50', 0], ['#3b2a4d', '#b9546b', '#ffc39a', '#2a1d38', 1]][i % 5];
    return canvas(720, 720, (x, w) => {
      const g = x.createLinearGradient(0, 0, 0, w * .75); g.addColorStop(0, L[0]); g.addColorStop(.6, L[1]); g.addColorStop(1, L[2]); x.fillStyle = g; x.fillRect(0, 0, w, w);
      const sx = 180 + i * 137 % 360, sy = L[4] === 2 ? 150 : 330, s = x.createRadialGradient(sx, sy, 10, sx, sy, 330); s.addColorStop(0, 'rgba(255,246,215,1)'); s.addColorStop(.12, 'rgba(255,240,200,.95)'); s.addColorStop(.17, 'rgba(255,225,170,.4)'); s.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = s; x.fillRect(0, 0, w, w);
      if (L[4] === 2) for (let k = 0; k < 120; k++) { x.fillStyle = `rgba(255,255,255,${Math.random()})`; x.fillRect(Math.random() * w, Math.random() * 380, 2, 2); }
      for (let k = 0; k < 4; k++) { x.globalAlpha = .3 + k * .2; x.fillStyle = L[3]; x.beginPath(); x.moveTo(0, w); for (let u = 0; u <= w; u += 12) x.lineTo(u, 420 + k * 58 + Math.sin(u * .008 * (1 + k * .4) + k * 2 + i) * (34 - k * 5) + Math.sin(u * .027 + k) * 7); x.lineTo(w, w); x.fill(); } x.globalAlpha = 1;
      // คู่รักมองวิวจากด้านหลัง
      const person = (cx, top, hair, s) => { x.save(); x.translate(cx, top); x.scale(s, s); x.fillStyle = '#140f1c'; x.beginPath(); x.arc(0, 0, 37, 0, 7); x.fill(); if (hair) { x.beginPath(); x.moveTo(-38, -4); x.quadraticCurveTo(-52, 74, -34, 98); x.lineTo(36, 98); x.quadraticCurveTo(50, 70, 38, -4); x.fill(); } else x.fillRect(-13, 22, 26, 34); x.beginPath(); x.moveTo(-82, 330); x.bezierCurveTo(-88, 110, -66, 62, 0, 58); x.bezierCurveTo(66, 62, 88, 110, 82, 330); x.fill(); x.restore(); };
      person(300, 432, false, 1.05); person(412, 468, true, .97);
      const v = x.createRadialGradient(360, 340, 230, 360, 360, 540); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,5,20,.5)'); x.fillStyle = v; x.fillRect(0, 0, w, w);
      x.fillStyle = 'rgba(255,255,255,.72)'; x.font = `500 25px ${BODY}`; x.textAlign = 'center'; x.fillText('รูปตัวอย่าง', w / 2, 700);
    });
  }
  function load(item, i) {
    if (!item.src) return Promise.resolve(sample(i));
    return new Promise(done => {
      const im = new Image();
      im.onload = () => done(canvas(960, 960, x => { const s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) * .35, s, s, 0, 0, 960, 960); }));
      im.onerror = () => done(sample(i)); im.src = item.src;
    });
  }

  function dispose(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  return { DECK, V, box, mesh, std, glow, words, deck, wrapPaper, gift, tube, match, camera, photo, snapFaces, snap, SW, SH, ticket, confetti, envelope, garland, load, dispose };
})();
