// เวที: ท้องฟ้า เมือง ผิวน้ำสะท้อน พลุ แสงฟุ้ง และกล้องของฉาก 3 มิติ
window.Stage = (() => {
  const T = THREE;
  // สีทุกค่าที่เขียนเป็น hex คือ sRGB แปลงเป็นเชิงเส้นก่อนคำนวณแสง
  const setHex = T.Color.prototype.setHex;
  T.Color.prototype.setHex = function (h) { setHex.call(this, h); return this.convertSRGBToLinear(); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('stage');
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.autoClear = false;
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = .92;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;

  let W = 1, H = 1, q = 1, quality = 1;
  const HZ = .35, CITY = .17;

  /* ---------- พื้นผิวที่สร้างเอง ---------- */
  function noiseTexture(n = 256) {
    const out = new Float32Array(n * n);
    let amp = .5, sum = 0;
    for (let cells = 4; cells <= 64; cells *= 2) {
      const g = Float32Array.from({ length: cells * cells }, Math.random);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / n * cells, fy = y / n * cells, x0 = fx | 0, y0 = fy | 0;
        let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
        out[y * n + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
      }
      sum += amp; amp *= .5;
    }
    const data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) { const v = out[i] / sum * 255; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
    const t = new T.DataTexture(data, n, n, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    return t;
  }

  // สีแดง = แสงไฟ, เขียว = ตึกใกล้, น้ำเงิน = ตึกไกล
  function cityTexture() {
    const w = 4096, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const rnd = (a, b) => a + Math.random() * (b - a);
    function tower(bx, bw, bh, base, lit, density) {
      const top = h - bh;
      x.fillStyle = base; x.fillRect(bx, top, bw, bh);
      const kind = Math.random();
      if (kind < .25) { x.fillRect(bx + bw * .2, top - 22, bw * .6, 24); x.fillRect(bx + bw * .48, top - 62, 3, 44); }
      else if (kind < .45) { x.beginPath(); x.moveTo(bx, top); x.lineTo(bx + bw, top - 34); x.lineTo(bx + bw, top); x.fill(); }
      else if (kind < .6) { x.beginPath(); x.ellipse(bx + bw / 2, top, bw / 2, 26, 0, Math.PI, 0); x.fill(); }
      const warm = Math.random() < .3;
      for (let wy = top + 12; wy < h - 10; wy += 13) {
        const row = Math.random();
        for (let wx = bx + 7; wx < bx + bw - 9; wx += 11)
          if (Math.random() < density * (row < .2 ? 2.4 : 1)) { x.fillStyle = lit(warm ? rnd(130, 255) : rnd(60, 210)); x.fillRect(wx, wy, 5, 7); }
      }
    }
    for (let bx = -20; bx < w;) { const bw = rnd(46, 120); tower(bx, bw, rnd(110, 330) * (Math.random() < .12 ? 1.25 : 1), '#0000ff', v => `rgb(${v * .55 | 0},0,255)`, .17); bx += bw * rnd(.8, 1.2); }
    for (let bx = -20; bx < w;) {
      const bw = rnd(60, 130);
      if (Math.abs(bx + bw / 2 - w * .47) > 190 && !(bx + bw > w * .565 && bx < w * .73)) tower(bx, bw, rnd(50, 190), '#00ff00', v => `rgb(${v | 0},255,0)`, .13);
      bx += bw * rnd(.95, 1.5);
    }
    // พระปรางค์ริมน้ำ
    function prang(cx, height, half) {
      const pts = [[1, 0], [1, .07], [.84, .08], [.84, .15], [.68, .16], [.68, .24], [.5, .26], [.46, .36], [.36, .38], [.33, .55], [.29, .7], [.2, .82], [.07, .9], [.025, .93], [.012, 1]];
      x.fillStyle = '#00ff00'; x.beginPath(); x.moveTo(cx - half, h);
      pts.forEach(([a, b]) => x.lineTo(cx - a * half, h - b * height));
      pts.slice().reverse().forEach(([a, b]) => x.lineTo(cx + a * half, h - b * height));
      x.fill(); x.save(); x.clip();
      const g = x.createLinearGradient(0, h, 0, h - height);
      g.addColorStop(0, 'rgb(190,255,0)'); g.addColorStop(.35, 'rgb(105,255,0)'); g.addColorStop(1, 'rgb(150,255,0)');
      x.fillStyle = g; x.fillRect(cx - half, h - height, half * 2, height);
      x.fillStyle = 'rgba(0,255,0,.55)';
      for (let y = h - height; y < h; y += 13) x.fillRect(cx - half, y, half * 2, 5);
      for (let k = -4; k < 5; k++) x.fillRect(cx + k * half * .21, h - height, 3, height);
      x.restore();
    }
    const cx = w * .47;
    prang(cx - 128, 150, 34); prang(cx + 128, 150, 34); prang(cx, 372, 92);
    // สะพานแขวน
    const L = w * .575, Rr = w * .72, y = h - 58;
    x.strokeStyle = x.fillStyle = '#00ff00'; x.fillRect(L - 60, y, Rr - L + 120, 9);
    [L + 90, Rr - 90].forEach(px => {
      x.lineWidth = 9; x.beginPath(); x.moveTo(px - 20, h); x.lineTo(px, h - 235); x.lineTo(px + 20, h); x.stroke();
      x.lineWidth = 2.5;
      for (let k = -9; k <= 9; k++) if (k) { x.strokeStyle = 'rgb(110,255,0)'; x.beginPath(); x.moveTo(px, h - 228 + Math.abs(k) * 5); x.lineTo(px + k * 21, y); x.stroke(); }
      x.strokeStyle = '#00ff00'; x.fillStyle = 'rgb(255,255,0)'; x.fillRect(px - 3, h - 243, 6, 8);
    });
    for (let bx = L - 55; bx < Rr + 55; bx += 19) { x.fillStyle = 'rgb(255,255,0)'; x.fillRect(bx, y - 5, 5, 5); }
    // แนวต้นไม้และไฟริมฝั่ง
    x.fillStyle = '#00ff00';
    for (let bx = 0; bx < w; bx += rnd(16, 40)) { x.beginPath(); x.arc(bx, h - 4, rnd(12, 27), 0, 7); x.fill(); }
    for (let bx = 0; bx < w; bx += rnd(26, 70)) { x.fillStyle = 'rgb(255,255,0)'; x.fillRect(bx, h - rnd(9, 16), 5, 5); }
    const t = new T.CanvasTexture(c);
    t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }

  const noise = noiseTexture(), city = cityTexture();

  /* ---------- ชั้นภาพเต็มจอ ---------- */
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const quadScene = new T.Scene(); quadScene.add(quad);
  const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false });
  function pass(m, target) { quad.material = m; R.setRenderTarget(target); R.render(quadScene, flat); }
  const rt = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false });
  let trailA = rt(), trailB = rt();
  const world = rt(), full = rt(), b1 = rt(), b1t = rt(), b2 = rt(), b2t = rt();
  const res = { value: new T.Vector2() }, time = { value: 0 };

  const mFade = mat('uniform sampler2D a; uniform float k; void main(){ gl_FragColor=vec4(max(texture2D(a,v).rgb*k-.005,0.),1.); }', { a: { value: null }, k: { value: .9 } });
  const mWorld = mat(`
    uniform vec2 res,fpos,par; uniform float t,famt; uniform vec3 fcol; uniform sampler2D city,cloud,trail;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      float asp=res.x/res.y, y=(v.y-${HZ})/${1 - HZ};
      vec3 c=mix(vec3(.44,.25,.24),vec3(.115,.185,.29),smoothstep(-.02,.3,y));
      c=mix(c,vec3(.022,.05,.105),smoothstep(.12,.95,y));
      vec2 p=v*res, cell=floor(p/17.); float r=h(cell);
      if(r>.66){ vec2 o=(vec2(h(cell+3.1),h(cell+7.7))*.7+.15)*17.; float d=length(p-cell*17.-o);
        float s=.45+1.1*pow(h(cell+1.7),5.); c+=vec3(.85,.92,1.)*smoothstep(s+.8,0.,d)*(.45+.55*sin(t*(1.+r*2.)+r*90.))*smoothstep(.1,.55,y)*.85; }
      vec2 m=vec2(max(.1*res.x,34.),res.y-36.); float md=length(p-m);
      float mr=texture2D(cloud,(p-m)/68.+.3).r;
      c=mix(c,vec3(1.,.95,.82)*(.42+.42*mr),smoothstep(16.,14.8,md));
      c+=vec3(.95,.8,.55)*(.2*exp(-max(md-15.,0.)/16.)+.13*exp(-md/110.));
      vec2 cu=vec2(v.x*asp,v.y);
      float n=texture2D(cloud,cu*vec2(.55,1.25)+vec2(t*.004,0.)).r*.62+texture2D(cloud,cu*vec2(1.3,2.9)+vec2(-t*.006,.4)).r*.38;
      float cl=smoothstep(.46,.78,n)*smoothstep(-.05,.25,y);
      vec2 fd=(v-fpos)*vec2(asp,1.); float fl=famt*exp(-dot(fd,fd)*5.);
      c=mix(c,mix(vec3(.3,.2,.22),vec3(.1,.145,.215),smoothstep(0.,.45,y)),cl*.55);
      c+=fcol*fl*(.16+cl*.55);
      vec3 tr=texture2D(trail,v).rgb; c=c*(1.-.6*max(tr.r,max(tr.g,tr.b)))+tr*1.9;
      float cy=(v.y-${HZ})/${CITY};
      if(cy>-.02&&cy<1.){
        float cx=.485+(v.x-.5)*asp/${(CITY * 8).toFixed(3)};
        vec3 a=texture2D(city,vec2(cx+par.x*.004,max(cy,.004))).rgb, b=texture2D(city,vec2(cx+par.x*.007,max(cy,.004))).rgb;
        float tw=.82+.18*sin(t*.7+h(floor(vec2(cx*372.,cy*39.)))*40.);
        c=mix(c,mix(vec3(.2,.17,.215),vec3(.105,.15,.23),cy)+fcol*fl*.35,a.b*(1.-a.g)*.88);
        c+=vec3(1.,.72,.42)*a.r*(1.-a.g)*.75*tw;
        c=mix(c,vec3(.028,.05,.085)+fcol*fl*.16,b.g);
        c+=vec3(1.,.7,.34)*b.r*b.g*.95*tw;
      }
      gl_FragColor=vec4(c,1.);
    }`, { res, t: time, fpos: { value: new T.Vector2(.5, .7) }, fcol: { value: new T.Vector3() }, famt: { value: 0 }, par: { value: new T.Vector2() }, city: { value: city }, cloud: { value: noise }, trail: { value: null } });
  const mWater = mat(`
    uniform vec2 res; uniform float t; uniform sampler2D w,cloud;
    void main(){
      vec3 c;
      if(v.y>=${HZ}) c=texture2D(w,v).rgb;
      else {
        float d=(${HZ}-v.y)/${HZ}, z=1./(d+.05);
        vec2 p=vec2((v.x-.5)*res.x/res.y*z*.55,z*.62);
        float n=texture2D(cloud,p*vec2(.55,1.)+vec2(t*.012,t*.05)).r+texture2D(cloud,p*vec2(1.3,2.3)+vec2(-t*.02,t*.085)).r-1.;
        float yy=(${HZ}-v.y)*(1.+.85*d);
        vec2 r=vec2(v.x+n*(.012+.05*d),${HZ}+max(yy+n*(.02+.16*d),.002));
        c=texture2D(w,clamp(r,vec2(.002),vec2(.998))).rgb;
        c+=texture2D(w,clamp(r+vec2(0.,.03+.05*d),vec2(.002),vec2(.998))).rgb; c*=.5;
        c=mix(c*vec3(.72,.86,.95),vec3(.02,.065,.1),.16+.42*d);
        c+=vec3(.5,.62,.7)*smoothstep(.16,.46,n)*.07;
        c+=vec3(1.,.66,.4)*exp(-d*26.)*.1;
      }
      gl_FragColor=vec4(c,1.);
    }`, { res, t: time, w: { value: world.texture }, cloud: { value: noise } });
  const mBlur = mat(`uniform sampler2D a; uniform vec2 d; void main(){
      vec3 c=texture2D(a,v).rgb*.2270;
      c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.3162;
      c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { a: { value: null }, d: { value: new T.Vector2() } });
  const mFinal = mat(`uniform sampler2D a,b1,b2; uniform float dof,dim,t; uniform vec2 res;
    float h(vec2 p){ p=fract(p*vec2(443.89,441.42)); p+=dot(p,p.yx+19.19); return fract(p.x*p.y); }
    void main(){
      vec3 s=texture2D(a,v).rgb, x=texture2D(b1,v).rgb, y=texture2D(b2,v).rgb;
      vec3 c=mix(s,mix(x,y,smoothstep(.45,1.,dof)),smoothstep(0.,.35,dof));
      c+=max(x-.16,0.)*.45+max(y-.1,0.)*.75;
      c=1.-exp(-c*1.25);
      vec2 q=v-.5; c*=1.-dot(q,q)*.62; c*=1.-dim;
      c+=(h(v*res+fract(t)*61.)-.5)*.016;
      gl_FragColor=vec4(c,1.); }`, { a: { value: full.texture }, b1: { value: b1.texture }, b2: { value: b2.texture }, dof: { value: .6 }, dim: { value: 0 }, t: time, res });

  /* ---------- พลุ (หน่วยพิกเซล แกน y ชี้ขึ้น) ---------- */
  const N = 7000, P = {};
  ['x', 'y', 'ox', 'oy', 'vx', 'vy', 'r', 'g', 'b', 'life', 'max', 'drag', 'grav', 'size', 'flag'].forEach(k => P[k] = new Float32Array(N));
  let head = 0;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  const lpos = new Float32Array(N * 6), lcol = new Float32Array(N * 6);
  const gp = new T.BufferGeometry(), gl = new T.BufferGeometry();
  gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('c', new T.BufferAttribute(col, 3)); gp.setAttribute('s', new T.BufferAttribute(siz, 1));
  gl.setAttribute('position', new T.BufferAttribute(lpos, 3)); gl.setAttribute('c', new T.BufferAttribute(lcol, 3));
  const pq = { value: 1 };
  // ใช้ค่าสว่างสุดแทนการบวก หางพลุจึงคงสีเดิม ไม่ขาวโพลน
  const add = { blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, depthTest: false, depthWrite: false, uniforms: { res, pq } };
  const mPts = new T.ShaderMaterial({ ...add, vertexShader: 'uniform vec2 res; uniform float pq; attribute vec3 c; attribute float s; varying vec3 k; void main(){ k=c; gl_PointSize=s*pq; gl_Position=vec4(position.xy/res*2.-1.,0.,1.); }', fragmentShader: 'varying vec3 k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(k*exp(-d*d*4.5)*smoothstep(1.,.7,d),1.); }' });
  const mLin = new T.ShaderMaterial({ ...add, vertexShader: 'uniform vec2 res; attribute vec3 c; varying vec3 k; void main(){ k=c; gl_Position=vec4(position.xy/res*2.-1.,0.,1.); }', fragmentShader: 'varying vec3 k; void main(){ gl_FragColor=vec4(k,1.); }' });
  const fire = new T.Scene();
  const pts = new T.Points(gp, mPts), lin = new T.LineSegments(gl, mLin);
  pts.frustumCulled = lin.frustumCulled = false; fire.add(lin, pts);

  const COL = { coral: [1, .16, .2], amber: [1, .5, .1], gold: [1, .62, .22], mint: [.12, .95, .66], pink: [1, .3, .6], cream: [1, .86, .62], sky: [.22, .55, 1] };
  const any = a => a[Math.random() * a.length | 0];
  function spawn(x, y, vx, vy, c, life, size, drag, grav, flag = 0) {
    const i = head; head = (head + 1) % N;
    P.x[i] = P.ox[i] = x; P.y[i] = P.oy[i] = y; P.vx[i] = vx; P.vy[i] = vy;
    P.r[i] = c[0]; P.g[i] = c[1]; P.b[i] = c[2];
    P.life[i] = P.max[i] = life; P.size[i] = size; P.drag[i] = drag; P.grav[i] = grav; P.flag[i] = flag;
  }
  const flash = { x: .5, y: .7, c: [1, 1, 1], a: 0 };
  function sphere() { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a)]; }

  function textPoints(text, max) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = '700 120px Mali, "Leelawadee UI", sans-serif';
    x.font = f; const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = 230;
    x.font = f; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 120);
    const d = x.getImageData(0, 0, w, 230).data, all = [];
    for (let y = 0; y < 230; y += 4) for (let i = 0; i < w; i += 4) if (d[(y * w + i) * 4 + 3] > 130) all.push([(i - w / 2) / w, (115 - y) / w]);
    while (all.length > max) all.splice(Math.random() * all.length | 0, 1);
    all.ratio = w / 150; return all;
  }

  // flag: 1 ระยิบ, 2 แตกเปรี๊ยะ, 3 ดาวหาง, 4 ดาวหางที่แตกซ้ำ
  function burst(x, y, kind, s = 1, text) {
    const U = Math.min(W, H * .62) * .33 * s, G = U * .22;
    let c = any([COL.coral, COL.mint, COL.pink, COL.sky, COL.amber]), c2 = any([COL.cream, COL.gold, COL.pink]);
    const go = (dx, dy, k, life, size, drag, grav, flag) => spawn(x, y, dx * U * drag, dy * U * drag, k, life, size, drag, grav, flag);
    if (kind === 'heart') {
      c = COL.coral;
      for (let i = 0; i < 150; i++) {
        const a = i / 150 * 6.283, j = i % 3 === 0 ? .55 + Math.random() * .3 : .96 + Math.random() * .06;
        go(Math.pow(Math.sin(a), 3) * j, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * j + .05, i % 3 ? COL.coral : COL.pink, 1.7 + Math.random() * .5, 6.5, 2.4, G * .45, 1);
      }
    } else if (kind === 'gold') {
      c = COL.gold;
      for (let i = 0; i < 170; i++) { const [a, b] = sphere(); go(a * 1.12, b * 1.12 + .12, Math.random() < .25 ? COL.cream : COL.gold, 2.5 + Math.random() * 1.1, 5, 1.35, G * 1.7, 1); }
    } else if (kind === 'ring') {
      const tilt = Math.random() * 3.14, sq = .25 + Math.random() * .3;
      for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, u = Math.cos(a) * 1.15, w = Math.sin(a) * sq; go(u * Math.cos(tilt) - w * Math.sin(tilt), u * Math.sin(tilt) + w * Math.cos(tilt), c, 1.6, 7, 2.2, G * .5, 0); }
      for (let i = 0; i < 80; i++) { const [a, b] = sphere(); go(a * .55, b * .55, c2, 1.5 + Math.random() * .4, 5.5, 2.2, G * .5, 1); }
    } else if (kind === 'palm') {
      c = COL.amber;
      for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + Math.random() * .2, r = .95 + Math.random() * .2; go(Math.cos(a) * r, Math.sin(a) * r + .15, COL.gold, 1.15 + Math.random() * .15, 9, 1.5, G * 1.1, 4); }
    } else if (kind === 'text') {
      c = COL.cream; const tp = textPoints(text, 1000), w = Math.min(W * .86, H * .14 * tp.ratio) * s, j = () => (Math.random() - .5) * 7;
      tp.forEach(([a, b]) => spawn(x, y, a * w * 3.2 + j(), b * w * 3.2 + j(), Math.random() < .72 ? COL.gold : COL.cream, 3.1 + Math.random() * .7, 5, 3.2, G * .09, 1));
    } else {
      for (let i = 0; i < 180; i++) { const [a, b] = sphere(), r = .94 + Math.random() * .12; go(a * r, b * r, c, 1.5 + Math.random() * .6, 6, 1.9, G * .75, i % 5 === 0 ? 2 : 0); }
      for (let i = 0; i < 70; i++) { const [a, b] = sphere(); go(a * .46, b * .46, c2, 1.3 + Math.random() * .4, 6, 2.1, G * .7, 1); }
    }
    for (let i = 0; i < 5; i++) spawn(x, y, 0, 0, COL.cream, .16, U * .5, 1, 0);
    flash.x = x / W; flash.y = y / H; flash.c = c; flash.a = calm ? .25 : 1.05 * Math.min(1.25, s);
    Sound.boom(.75 + s * .3);
    if (kind !== 'heart' && kind !== 'text') setTimeout(Sound.crackle, 700);
  }

  const rockets = [];
  // from/to เป็นพิกเซล แกน y ชี้ขึ้น
  function rocket(o) {
    const r = { x0: o.x0 ?? o.x + (Math.random() - .5) * W * .16, y0: o.y0 ?? H * HZ, x: o.x, y: o.y, kind: o.kind || any(['flower', 'gold', 'heart', 'ring', 'palm']), s: o.s || 1, text: o.text, t: -(o.delay || 0), dur: .85 + Math.random() * .25, sw: Math.random() * 6 };
    r.px = r.x0; r.py = r.y0; rockets.push(r);
  }
  function stepFire(dt) {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i], was = r.t; r.t += dt; if (r.t < 0) continue;
      if (was <= 0) Sound.whoosh(r.dur);
      const k = Math.min(r.t / r.dur, 1), e = 1 - Math.pow(1 - k, 2.1);
      const x = r.x0 + (r.x - r.x0) * e + Math.sin(k * 11 + r.sw) * 3 * (1 - k), y = r.y0 + (r.y - r.y0) * e;
      for (let j = 0; j < 5; j++) { const u = Math.random(); spawn(r.px + (x - r.px) * u, r.py + (y - r.py) * u, (Math.random() - .5) * 26, -30 - Math.random() * 50, COL.gold, .3 + Math.random() * .5, 3.4, 1, 60, 1); }
      spawn(x, y, 0, 0, COL.cream, .05, 15, 0, 0);
      r.px = x; r.py = y;
      if (k >= 1) { rockets.splice(i, 1); burst(r.x, r.y, r.kind, r.s, r.text); }
    }
    for (let i = 0; i < N; i++) {
      const a = i * 3, l = i * 6;
      if (P.life[i] <= 0) { if (siz[i]) { siz[i] = 0; col[a] = col[a + 1] = col[a + 2] = 0; for (let k = 0; k < 6; k++) lcol[l + k] = 0; } continue; }
      P.life[i] -= dt;
      const f = P.flag[i], k = Math.max(P.life[i] / P.max[i], 0), e = Math.exp(-P.drag[i] * dt);
      P.ox[i] = P.x[i]; P.oy[i] = P.y[i];
      P.vx[i] *= e; P.vy[i] = P.vy[i] * e - P.grav[i] * dt;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt;
      let b = Math.min(1, k * 2.1); if (f === 1 && k < .62) b *= .25 + Math.random() * 1.05;
      const hot = Math.max(0, k - .86) * 5;
      const r = (P.r[i] + hot) * b, g = (P.g[i] + hot) * b, bl = (P.b[i] + hot) * b;
      pos[a] = P.x[i]; pos[a + 1] = P.y[i]; col[a] = r; col[a + 1] = g; col[a + 2] = bl; siz[i] = P.size[i];
      lpos[l] = P.ox[i]; lpos[l + 1] = P.oy[i]; lpos[l + 3] = P.x[i]; lpos[l + 4] = P.y[i];
      const m = P.size[i] > 12 ? 0 : .8;
      lcol[l] = lcol[l + 3] = r * m; lcol[l + 1] = lcol[l + 4] = g * m; lcol[l + 2] = lcol[l + 5] = bl * m;
      if (f >= 3 && Math.random() < .9) spawn(P.x[i], P.y[i], (Math.random() - .5) * 16, (Math.random() - .5) * 16, COL.gold, .5 + Math.random() * .6, 3.4, 1, 26, 1);
      if (P.life[i] <= 0) {
        if (f === 2) for (let j = 0; j < 3; j++) spawn(P.x[i], P.y[i], (Math.random() - .5) * 150, (Math.random() - .5) * 150, COL.cream, .16 + Math.random() * .2, 5, 3, 0);
        if (f === 4) for (let j = 0; j < 9; j++) { const z = j / 9 * 6.283; spawn(P.x[i], P.y[i], Math.cos(z) * 95, Math.sin(z) * 95, COL.mint, .7 + Math.random() * .3, 5, 2.4, 30, 1); }
      }
    }
    for (const g of [gp, gl]) for (const k in g.attributes) g.attributes[k].needsUpdate = true;
    flash.a *= Math.exp(-3.4 * dt);
  }
  // ไฟเย็นตามปลายนิ้ว
  function sparkle(x, y, n = 6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 190; spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, any([COL.gold, COL.cream, COL.amber]), .25 + Math.random() * .4, 4, 3.4, 90, 1); }
    spawn(x, y, 0, 0, COL.cream, .07, 20, 0, 0);
  }

  /* ---------- ฉาก 3 มิติด้านหน้า ---------- */
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 80);
  const view = { w: 4.5, h: 9, dist: 17 };
  {
    const room = new T.Scene(); room.background = new T.Color(.03, .05, .085);
    const panel = (c, k, x, y, z, sx, sy, sz) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); room.add(m); };
    panel([1, .82, .58], 9, -4, 5, 4, 3.4, .1, 3); panel([1, .55, .4], 4, 6, 1, 2, .1, 4, 3);
    panel([.45, .7, 1], 4, 5, 4, -4, 3, 3, .1); panel([1, .9, .75], 7, 1.5, 3, 7, 1.2, 2.6, .1); panel([.2, .3, .4], 1, 0, -5, 0, 12, .1, 12);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(room, .035).texture; pm.dispose();
  }
  const key = new T.DirectionalLight(0xffdcb0, 1.5); key.position.set(-3.5, 6.5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0006; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 1, far: 22 });
  const rim = new T.DirectionalLight(0xa8d0ff, .9); rim.position.set(4, 3, -5);
  const boomLight = new T.DirectionalLight(0xffffff, 0); boomLight.position.set(0, 6, -2);
  scene.add(key, rim, boomLight, new T.HemisphereLight(0x8fb4d8, 0x3a2a26, .1));

  // ไฟดวงเล็กมีจำนวนคงที่ 2 ดวง ของในฉากขอยืมใช้ จำนวนไฟไม่เปลี่ยนจึงไม่สะดุด
  const pool = [0, 1].map(() => { const l = new T.PointLight(0xffffff, 0, 7); scene.add(l); return l; });
  let lamps = [];
  function lamp(color, intensity, distance) { const o = new T.Object3D(); o.color = new T.Color(color); o.intensity = intensity; o.distance = distance; o.lamp = true; return o; }
  function stepLamps() {
    lamps = []; scene.traverse(o => { if (o.lamp && o.intensity > .01) lamps.push(o); }); lamps.sort((a, b) => b.intensity - a.intensity);
    pool.forEach((l, i) => { const o = lamps[i]; l.intensity = o ? o.intensity : 0; if (o) { o.getWorldPosition(l.position); l.color.copy(o.color); l.distance = o.distance; } });
  }

  // ละอองประกายทองด้านหน้า
  const DN = 700, dust = { p: new Float32Array(DN * 3), v: new Float32Array(DN * 3), c: new Float32Array(DN * 3), s: new Float32Array(DN), l: new Float32Array(DN), m: new Float32Array(DN), g: new Float32Array(DN), i: 0 };
  const dg = new T.BufferGeometry(), dcol = new Float32Array(DN * 3), dsz = new Float32Array(DN);
  dg.setAttribute('position', new T.BufferAttribute(dust.p, 3)); dg.setAttribute('c', new T.BufferAttribute(dcol, 3)); dg.setAttribute('s', new T.BufferAttribute(dsz, 1));
  const dScale = { value: 1 };
  const dm = new T.Points(dg, new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms: { k: dScale }, vertexShader: 'uniform float k; attribute vec3 c; attribute float s; varying vec3 o; void main(){ o=c; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=s*k/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 o; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(o*(exp(-d*d*5.)+.8*exp(-d*d*40.))*smoothstep(1.,.6,d),1.); }' }));
  dm.frustumCulled = false; dm.renderOrder = 20; scene.add(dm);
  function puff(at, n, o = {}) {
    const sp = o.speed ?? 2, up = o.up ?? 1, life = o.life ?? 1, c = o.color || COL.gold;
    for (let j = 0; j < n; j++) {
      const i = dust.i = (dust.i + 1) % DN, a = i * 3, th = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), v = sp * (.3 + Math.random() * .7);
      dust.p[a] = at.x + (Math.random() - .5) * (o.spread || 0); dust.p[a + 1] = at.y + (Math.random() - .5) * (o.spreadY || 0); dust.p[a + 2] = at.z + (Math.random() - .5) * (o.spread || 0);
      dust.v[a] = r * Math.cos(th) * v; dust.v[a + 1] = z * v + up; dust.v[a + 2] = r * Math.sin(th) * v;
      dust.c[a] = c[0]; dust.c[a + 1] = c[1]; dust.c[a + 2] = c[2];
      dust.s[i] = (o.size ?? .16) * (.5 + Math.random()); dust.l[i] = dust.m[i] = life * (.5 + Math.random() * .7); dust.g[i] = o.grav ?? 2.5;
    }
  }
  function stepDust(dt) {
    for (let i = 0; i < DN; i++) {
      const a = i * 3; if (dust.l[i] <= 0) { dsz[i] = 0; continue; }
      dust.l[i] -= dt; const k = Math.max(dust.l[i] / dust.m[i], 0), e = Math.exp(-1.6 * dt);
      dust.v[a] *= e; dust.v[a + 2] *= e; dust.v[a + 1] = dust.v[a + 1] * e - dust.g[i] * dt;
      for (let j = 0; j < 3; j++) dust.p[a + j] += dust.v[a + j] * dt;
      const b = Math.min(1, k * 2) * (.55 + Math.random() * .6);
      dcol[a] = dust.c[a] * b; dcol[a + 1] = dust.c[a + 1] * b; dcol[a + 2] = dust.c[a + 2] * b; dsz[i] = dust.s[i];
    }
    for (const k in dg.attributes) dg.attributes[k].needsUpdate = true;
  }

  /* ---------- การเคลื่อนไหว ---------- */
  const E = {
    lin: k => k, out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    back: k => 1 + 2.3 * Math.pow(k - 1, 3) + 1.3 * Math.pow(k - 1, 2),
    spring: k => k >= 1 ? 1 : 1 - Math.exp(-6.2 * k) * Math.cos(k * 13)
  };
  const tweens = new Set(), ticks = new Set();
  const tween = (sec, fn, ease = E.io, delay = 0) => new Promise(done => tweens.add({ t: -delay, sec, fn, ease, done }));
  const wait = s => tween(s, () => {});
  const look = { dof: .6, dim: 0, zoom: 1, shake: 0, px: 0, py: 0, sx: 0, sy: 0 };

  function resize() {
    W = innerWidth; H = innerHeight;
    const dpr = devicePixelRatio || 1; q = Math.min(dpr, 1.5) * quality;
    R.setPixelRatio(Math.min(dpr, 2) * (quality < 1 ? .75 : 1)); R.setSize(W, H, false);
    const w = Math.round(W * q), h = Math.round(H * q);
    [trailA, trailB, world, full].forEach(r => r.setSize(w, h));
    [b1, b1t].forEach(r => r.setSize(w >> 2, h >> 2)); [b2, b2t].forEach(r => r.setSize(w >> 3, h >> 3));
    res.value.set(W, H); pq.value = q;
    cam.aspect = W / H; view.h = Math.max(7.2, 4.5 / cam.aspect); view.w = view.h * cam.aspect;
    view.dist = view.h / 2 / Math.tan(Math.PI / 12); cam.updateProjectionMatrix();
    dScale.value = R.getPixelRatio() * H / 2 / Math.tan(Math.PI / 12);
    Stage && Stage.onresize && Stage.onresize();
  }

  const v3 = new T.Vector3(), ray = new T.Raycaster();
  function step(dt) {
    time.value += dt;
    for (const w of [...tweens]) { w.t += dt; if (w.t < 0) continue; const k = Math.min(w.t / w.sec, 1); w.fn(w.ease(k)); if (k >= 1) { tweens.delete(w); w.done(); } }
    ticks.forEach(f => f(dt, time.value));
    stepFire(dt); stepDust(dt); stepLamps();
    look.sx += (look.px - look.sx) * Math.min(1, dt * 3); look.sy += (look.py - look.sy) * Math.min(1, dt * 3);
    look.shake *= Math.exp(-5 * dt);
    const j = calm ? 0 : look.shake, d = view.dist / look.zoom;
    cam.position.set(look.sx * .55 + (Math.random() - .5) * j, view.dist * .09 + look.sy * .25 + (Math.random() - .5) * j, d); cam.lookAt(0, 0, 0);
  }
  function draw(dt) {
    mFade.uniforms.a.value = trailA.texture; mFade.uniforms.k.value = Math.pow(.915, dt * 60);
    pass(mFade, trailB); R.render(fire, flat); [trailA, trailB] = [trailB, trailA];
    const u = mWorld.uniforms;
    u.trail.value = trailA.texture; u.fpos.value.set(flash.x, flash.y); u.fcol.value.set(...flash.c); u.famt.value = flash.a; u.par.value.set(look.sx, look.sy);
    pass(mWorld, world); pass(mWater, full);
    const blur = (src, tmp, dst) => {
      mBlur.uniforms.a.value = src.texture; mBlur.uniforms.d.value.set(1 / tmp.width, 0); pass(mBlur, tmp);
      mBlur.uniforms.a.value = tmp.texture; mBlur.uniforms.d.value.set(0, 1 / dst.height); pass(mBlur, dst);
    };
    blur(full, b1t, b1); blur(b1, b2t, b2); blur(b2, b2t, b2);
    mFinal.uniforms.dof.value = look.dof; mFinal.uniforms.dim.value = look.dim;
    pass(mFinal, null); R.clearDepth();
    boomLight.color.setRGB(...flash.c); boomLight.intensity = flash.a * 2.2; boomLight.position.x = (flash.x - .5) * 9;
    R.render(scene, cam);
  }
  let last = 0, slow = 0, frames = 0;
  function loop(ts) {
    const raw = (ts - last) / 1000 || .016; last = ts;
    const dt = Math.min(raw, .05); step(dt); draw(dt);
    // เครื่องช้า ลดความละเอียดฉากหลังเอง
    if (raw < .2) { frames++; if (raw > .027) slow++; if (frames > 100) { if (slow > 55 && quality > .6) { quality -= .2; resize(); } frames = slow = 0; } }
    requestAnimationFrame(loop);
  }

  const api = {
    T, R, scene, cam, view, lamp, resize, look, E, COL, calm, noise, time, tween, wait, puff, rocket, burst, sparkle, flash, step, draw,
    tick: f => { ticks.add(f); return () => ticks.delete(f); },
    begin: () => { resize(); addEventListener('resize', resize); requestAnimationFrame(loop); },
    size: () => ({ W, H }),
    // จอ -> จุดในโลกบนระนาบ z
    at(x, y, z = 0) { v3.set(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(cam).sub(cam.position); return cam.position.clone().addScaledVector(v3, (z - cam.position.z) / v3.z); },
    // จุดในโลก -> พิกเซลจอ
    px(p) { v3.copy(p).project(cam); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; },
    hit(x, y, objs) { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); const h = ray.intersectObjects(objs, true)[0]; return h && h.object; }
  };
  return api;
})();
