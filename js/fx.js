'use strict';
// Efeitos de encaixe: som sintetizado (Web Audio, sem arquivos) e partículas num canvas.
window.FX = (() => {
  // ---------- Som ----------
  let ctx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem('qc.mute') === '1'; } catch { /* ok */ }

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      // Compressor suave para os acordes não estourarem.
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // O navegador só libera áudio depois de um toque: destrava no primeiro gesto.
  const unlock = () => { if (!muted) audio(); };
  window.addEventListener('pointerdown', unlock, { passive: true });

  // Escala pentatônica maior (soa sempre "feliz", nunca desafina entre notas seguidas).
  const PENTA = [0, 2, 4, 7, 9];
  const noteHz = (step, base = 523.25) => {
    const oct = Math.floor(step / PENTA.length);
    const deg = PENTA[((step % PENTA.length) + PENTA.length) % PENTA.length];
    return base * Math.pow(2, oct + deg / 12);
  };

  function tone(freq, t, dur, { type = 'sine', vol = 0.3, attack = 0.005 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // "Clique" de madeira: ruído curto filtrado, como a peça assentando na mesa.
  function knock(t, vol = 0.35) {
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  // Encaixe: clique + duas notas brilhantes que sobem com a sequência (combo).
  function snapSound(combo) {
    if (muted || !audio()) return;
    const t = ctx.currentTime + 0.01;
    const step = Math.min(combo, 12);
    knock(t);
    tone(noteHz(step), t + 0.02, 0.32, { type: 'triangle', vol: 0.28 });
    tone(noteHz(step + 2), t + 0.09, 0.42, { type: 'sine', vol: 0.22 });
    tone(noteHz(step + 2) * 2, t + 0.09, 0.25, { type: 'sine', vol: 0.05 }); // brilho
  }

  // Quebra-cabeça completo: arpejo ascendente e acorde final.
  function winSound() {
    if (muted || !audio()) return;
    const t = ctx.currentTime + 0.05;
    [0, 2, 4, 5, 7, 10].forEach((s, i) => tone(noteHz(s), t + i * 0.09, 0.4, { type: 'triangle', vol: 0.22 }));
    [5, 7, 9].forEach((s) => tone(noteHz(s), t + 0.6, 1.4, { type: 'sine', vol: 0.16, attack: 0.02 }));
    tone(noteHz(-5), t + 0.6, 1.4, { type: 'triangle', vol: 0.12, attack: 0.02 });
  }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('qc.mute', m ? '1' : '0'); } catch { /* ok */ }
    if (!m) audio();
  }

  // ---------- Partículas ----------
  const cv = document.createElement('canvas');
  cv.id = 'fx';
  document.body.appendChild(cv);
  const g2 = cv.getContext('2d');
  let parts = [];
  let rings = [];
  let texts = [];
  let raf = 0;
  const COLORS = ['#ffd75e', '#fff3b0', '#ffb347', '#ffffff', '#7ee8fa'];

  function resize() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * d);
    cv.height = Math.round(innerHeight * d);
    g2.setTransform(d, 0, 0, d, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function loop() {
    g2.clearRect(0, 0, cv.width, cv.height);
    const now = performance.now();
    rings = rings.filter((r) => {
      const k = (now - r.t0) / r.dur;
      if (k >= 1) return false;
      const e = 1 - Math.pow(1 - k, 3);
      g2.save();
      g2.globalAlpha = (1 - k) * 0.9;
      g2.strokeStyle = r.color;
      g2.lineWidth = Math.max(1.5, r.size * 0.08 * (1 - k));
      g2.shadowColor = r.color;
      g2.shadowBlur = 12;
      g2.strokeRect(r.x - (r.w / 2) * (1 + e * 0.35), r.y - (r.h / 2) * (1 + e * 0.35), r.w * (1 + e * 0.35), r.h * (1 + e * 0.35));
      g2.restore();
      return true;
    });
    parts = parts.filter((p) => {
      const dt = 1 / 60;
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) return false;
      const a = Math.min(1, p.life / p.max * 1.6);
      g2.save();
      g2.globalAlpha = a;
      g2.fillStyle = p.color;
      g2.translate(p.x, p.y);
      g2.rotate(p.rot += p.vr * dt);
      if (p.kind === 'star') {
        g2.beginPath();
        for (let i = 0; i < 8; i++) {
          const rr = i % 2 ? p.s * 0.4 : p.s;
          const ang = (i * Math.PI) / 4;
          g2.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        g2.closePath();
        g2.fill();
      } else {
        g2.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      }
      g2.restore();
      return true;
    });
    texts = texts.filter((t) => {
      const k = (now - t.t0) / 900;
      if (k >= 1) return false;
      g2.save();
      g2.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      g2.font = `800 ${t.size}px system-ui, sans-serif`;
      g2.textAlign = 'center';
      g2.lineWidth = 4;
      g2.strokeStyle = 'rgba(60,30,0,0.8)';
      const y = t.y - k * 40;
      g2.strokeText(t.text, t.x, y);
      g2.fillStyle = '#ffd75e';
      g2.fillText(t.text, t.x, y);
      g2.restore();
      return true;
    });
    if (parts.length || rings.length || texts.length) raf = requestAnimationFrame(loop);
    else { raf = 0; g2.clearRect(0, 0, cv.width, cv.height); }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  // Brilho no encaixe: contorno dourado que se expande + estrelinhas saindo do centro.
  function snapBurst(rect, combo) {
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const size = Math.min(rect.width, rect.height);
    rings.push({ x, y, w: rect.width, h: rect.height, size, t0: performance.now(), dur: 450, color: '#ffd75e' });
    const n = 10 + Math.min(combo, 8) * 2;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 140 + size * 1.5;
      parts.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, grav: 120, drag: 0.93,
        s: 3 + Math.random() * Math.max(3, size * 0.12), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8,
        life: 0.55 + Math.random() * 0.3, max: 0.85, kind: 'star', color: COLORS[(Math.random() * COLORS.length) | 0],
      });
    }
    if (combo >= 3) texts.push({ x: Math.max(80, Math.min(innerWidth - 80, x)), y: Math.max(60, y - size * 0.6), text: `Combo ×${combo}!`, size: 18 + Math.min(combo, 10), t0: performance.now() });
    kick();
  }

  // Confete na vitória.
  function confetti() {
    const W = innerWidth;
    const pal = ['#f2b544', '#e4572e', '#4cb944', '#3a86ff', '#b56cf0', '#ff7eb6', '#ffffff'];
    for (let i = 0; i < 160; i++) {
      parts.push({
        x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160,
        grav: 160, drag: 0.99, s: 6 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
        life: 2.6 + Math.random() * 1.5, max: 4, kind: 'rect', color: pal[(Math.random() * pal.length) | 0],
      });
    }
    kick();
  }

  return { snapSound, winSound, snapBurst, confetti, setMuted, isMuted: () => muted };
})();
