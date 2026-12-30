// ถอดรหัสข้อมูลการ์ดด้วยกุญแจจากลิงก์ แล้วค่อยเริ่มฉาก
(async () => {
  const say = t => { document.getElementById('sub').textContent = t; document.body.classList.add('ready'); };
  const store = 'ny-card-k';
  let k = new URLSearchParams(location.hash.slice(1)).get('k');
  try { k = k || localStorage.getItem(store); } catch (_) {}
  if (!k) return say('ลิงก์ไม่ครบ ลองสแกน QR อีกครั้งนะ');
  try {
    const raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const res = await fetch('card.bin', { cache: 'no-cache' });
    if (!res.ok) return say('โหลดการ์ดไม่สำเร็จ ลองรีเฟรชอีกครั้งนะ');
    const data = new Uint8Array(await res.arrayBuffer());
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12));
    window.CARD = JSON.parse(new TextDecoder().decode(plain));
  } catch (_) { return say('เปิดการ์ดไม่ได้ ลองสแกน QR อีกครั้ง หรือรีเฟรชหน้านี้นะ'); }
  try { localStorage.setItem(store, k); } catch (_) {}
  for (const f of ['sound.js', 'stage.js', 'props.js', 'app.js']) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); }
})();
