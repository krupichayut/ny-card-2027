// เสียงทั้งหมดสังเคราะห์สด: กล่องดนตรี พลุ ชนวน กระดาษ ชัตเตอร์
window.Sound = (() => {
  let ac, out, wet, noiseBuf, song, muted = false;
  const now = () => ac.currentTime;

  // มือถือยอมให้มีเสียงตอนยกนิ้ว (touchend / pointerup) ไม่ใช่ตอนแตะลง จึงต้องปลุกเสียงซ้ำตรงนั้น
  function unlock() {
    if (!ac) return;
    if (ac.state !== 'running') {
      ac.resume().catch(() => {});
      const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);
    }
    if (song && song.paused && !document.hidden) song.play().catch(() => {});
  }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => addEventListener(t, unlock, true));

  function start(file) {
    if (ac) { unlock(); return; }
    // iPhone: ให้มีเสียงแม้เปิดโหมดเงียบอยู่ (iOS 16.4 ขึ้นไป) กดปุ่มลำโพงเพื่อปิดเสียงได้
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = muted ? 0 : 1;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // เสียงก้องแบบกลางแจ้งริมน้ำ
    const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const b = ir.getChannelData(c);
      for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.2);
    }
    const conv = ac.createConvolver(); conv.buffer = ir;
    wet = ac.createGain(); wet.gain.value = .35; wet.connect(conv); conv.connect(out);
    if (file) {
      song = new Audio(file); song.loop = true; song.volume = .6; song.muted = muted;
      song.play().catch(() => {});
    } else music();
  }

  function tone(f, at, len, vol, type = 'sine', to) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + .006);
    g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g); g.connect(out); g.connect(wet);
    o.start(at); o.stop(at + len + .05);
  }
  function hiss(at, len, vol, type, f0, f1, q = .8) {
    if (!ac) return;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, at); fl.frequency.exponentialRampToValueAtTime(f1, at + len);
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + Math.min(.02, len / 4));
    g.gain.exponentialRampToValueAtTime(.0001, at + len);
    s.connect(fl); fl.connect(g); g.connect(out); g.connect(wet);
    s.start(at, Math.random()); s.stop(at + len + .05);
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function bell(m, at, vol) {
    tone(hz(m), at, 1.9, vol); tone(hz(m) * 2.76, at, .5, vol * .22); tone(hz(m) * 5.4, at, .16, vol * .1);
  }
  function music() {
    const mel = [[76,2],[79,1],[83,2],[79,1],[81,3],[77,1],[76,1],[72,1],[74,2],[76,1],[79,2],[74,1],[72,3],[0,3]];
    const chords = [[48,55,64],[52,59,67],[45,52,60],[53,60,69],[55,62,71],[52,59,67],[53,60,69],[55,62,71]];
    const beat = .52;
    let at = now() + .15, b = 0, mi = 0, left = 0;
    setInterval(() => {
      if (at < now() - 1) at = now() + .1;
      while (at < now() + .7) {
        bell(chords[Math.floor(b / 3) % 8][b % 3], at, .035);
        if (left <= 0) { const [m, l] = mel[mi++ % mel.length]; left = l; if (m) bell(m, at, .075); }
        left--; b++; at += beat;
      }
    }, 220);
  }

  const S = {
    start,
    state: () => ac ? ac.state : 'none',
    bells: list => ac && list.forEach((m, i) => bell(m, now() + i * .07, .11)),
    whoosh: (len = 1) => { if (!ac) return; hiss(now(), len, .07, 'bandpass', 500, 2600, 2); tone(700, now(), len, .012, 'sine', 1900); },
    boom: (s = 1) => {
      if (!ac) return;
      tone(120, now(), .7 * s, .5 * Math.min(s, 1.2), 'sine', 34);
      hiss(now(), 1.1 * s, .32, 'lowpass', 1800, 90);
    },
    crackle: () => { if (ac) for (let i = 0; i < 14; i++) hiss(now() + Math.random() * .8, .03, .06, 'highpass', 3000, 5000); },
    fuse: len => ac && hiss(now(), len, .07, 'highpass', 2600, 5200),
    match: () => ac && hiss(now(), .45, .16, 'bandpass', 1400, 4200, 1),
    paper: () => ac && hiss(now(), .32, .1, 'bandpass', 900, 3600, .7),
    knock: () => { if (ac) { tone(190, now(), .16, .22, 'sine', 90); hiss(now(), .07, .08, 'lowpass', 1200, 400); } },
    pop: () => { if (ac) { tone(260, now(), .22, .3, 'sine', 640); hiss(now(), .16, .16, 'bandpass', 1200, 3000); } },
    shutter: () => { if (ac) { hiss(now(), .05, .3, 'highpass', 1800, 3000); hiss(now() + .1, .06, .22, 'highpass', 1400, 2400); hiss(now() + .3, .8, .05, 'bandpass', 320, 420, 5); } },
    tick: n => ac && bell(72 + n * 4, now(), .16),
    mute: v => { muted = v; if (out) out.gain.value = v ? 0 : 1; if (song) song.muted = v; }
  };
  return S;
})();
