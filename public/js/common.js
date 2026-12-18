/* 知识跑跑赛 - 共用：原创卡通角色、音效、特效、小工具 */
(function () {
  'use strict';
  const OUT = '#4a3520';
  const SW = 2.6;

  // ===== 原创卡通跑步角色 =====
  const AVATARS = [
    { id: 'bunny', name: '跳跳兔', color: '#ffffff', belly: '#ffe3ef', legs: '#f3d6e3' },
    { id: 'bear', name: '憨憨熊', color: '#c98a4b', belly: '#f2d2a9', legs: '#9c6532' },
    { id: 'cat', name: '喵喵猫', color: '#ffb547', belly: '#fff0cf', legs: '#e08f1e' },
    { id: 'dog', name: '旺旺狗', color: '#f4dcb8', belly: '#fffaf0', legs: '#a87444' },
    { id: 'fox', name: '闪电狐', color: '#ff7a2f', belly: '#ffffff', legs: '#4a3520' },
    { id: 'frog', name: '呱呱蛙', color: '#6fd35a', belly: '#d9f7b0', legs: '#43a83a' },
    { id: 'penguin', name: '企企鹅', color: '#3a4a6b', belly: '#ffffff', legs: '#ff9f1c' },
    { id: 'pig', name: '噜噜猪', color: '#ffb3c7', belly: '#ffd9e4', legs: '#f08aa6' },
    { id: 'panda', name: '圆圆熊猫', color: '#ffffff', belly: '#ffffff', legs: '#2d2d2d' },
    { id: 'chick', name: '叽叽鸡', color: '#ffe14d', belly: '#fff6b8', legs: '#ff9f1c' },
    { id: 'dino', name: '小恐龙', color: '#5ec8b8', belly: '#e0fff7', legs: '#3a9e90' },
    { id: 'robot', name: '机器人', color: '#9fb6d6', belly: '#dfe9f7', legs: '#6c84a8' }
  ];
  const AV = Object.fromEntries(AVATARS.map((a) => [a.id, a]));

  function eyes(x1, x2, y, r = 4.6) {
    return [x1, x2]
      .map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b1d0e"/><circle cx="${x + 1.6}" cy="${y - 1.7}" r="${r * 0.36}" fill="#fff"/>`)
      .join('');
  }
  const cheeks = `<ellipse cx="33" cy="52" rx="5" ry="3.2" fill="#ff8fab" opacity=".7"/><ellipse cx="67" cy="52" rx="5" ry="3.2" fill="#ff8fab" opacity=".7"/>`;
  const smile = `<path d="M44 53 Q50 59 56 53" stroke="#2b1d0e" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;

  function avatarSVG(id) {
    const a = AV[id] || AVATARS[0];
    const c = a.color;
    let back = ''; // 头后面（耳朵）
    let head = `<circle cx="50" cy="40" r="25" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/>`;
    let face = eyes(41, 59, 41) + cheeks + smile;
    let top = '';
    const arm = a.id === 'penguin' ? c : c;
    switch (a.id) {
      case 'bunny':
        back = `<ellipse cx="39" cy="12" rx="7" ry="19" fill="${c}" stroke="${OUT}" stroke-width="${SW}" transform="rotate(-10 39 12)"/><ellipse cx="39" cy="13" rx="3.4" ry="13" fill="#ffb8cf" transform="rotate(-10 39 13)"/>
        <ellipse cx="61" cy="12" rx="7" ry="19" fill="${c}" stroke="${OUT}" stroke-width="${SW}" transform="rotate(10 61 12)"/><ellipse cx="61" cy="13" rx="3.4" ry="13" fill="#ffb8cf" transform="rotate(10 61 13)"/>`;
        face += `<ellipse cx="50" cy="48" rx="3" ry="2.2" fill="#ff7aa2"/>`;
        break;
      case 'bear':
        back = `<circle cx="29" cy="20" r="9" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/><circle cx="29" cy="20" r="4.5" fill="#f2d2a9"/><circle cx="71" cy="20" r="9" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/><circle cx="71" cy="20" r="4.5" fill="#f2d2a9"/>`;
        face = `<ellipse cx="50" cy="50" rx="10" ry="7.5" fill="#f2d2a9"/>` + eyes(40, 60, 39) + `<ellipse cx="50" cy="46.5" rx="3.6" ry="2.6" fill="#2b1d0e"/>` + cheeks + `<path d="M45 52 Q50 56 55 52" stroke="#2b1d0e" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
        break;
      case 'cat':
        back = `<polygon points="27,30 30,8 46,19" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/><polygon points="73,30 70,8 54,19" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>`;
        top = `<path d="M44 20 L46 27 M50 18 L50 26 M56 20 L54 27" stroke="#e08f1e" stroke-width="2.6" stroke-linecap="round"/>`;
        face += `<path d="M30 47 L20 45 M30 50 L20 51 M70 47 L80 45 M70 50 L80 51" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round"/><polygon points="47,47 53,47 50,50" fill="#ff7aa2"/>`;
        break;
      case 'dog':
        back = '';
        top = `<ellipse cx="25" cy="38" rx="8" ry="16" fill="#a87444" stroke="${OUT}" stroke-width="${SW}" transform="rotate(18 25 38)"/><ellipse cx="75" cy="38" rx="8" ry="16" fill="#a87444" stroke="${OUT}" stroke-width="${SW}" transform="rotate(-18 75 38)"/>`;
        face = `<ellipse cx="59" cy="38" rx="8" ry="7" fill="#e3b98a" opacity=".8"/>` + eyes(41, 59, 40) + `<ellipse cx="50" cy="48" rx="4.2" ry="3" fill="#2b1d0e"/>` + cheeks + `<path d="M45 53 Q50 58 55 53" stroke="#2b1d0e" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M48 56 Q50 62 52 56" fill="#ff7aa2"/>`;
        break;
      case 'fox':
        back = `<polygon points="25,32 24,4 46,18" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/><polygon points="75,32 76,4 54,18" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/><polygon points="29,24 28,12 38,19" fill="#4a3520"/><polygon points="71,24 72,12 62,19" fill="#4a3520"/>`;
        face = `<path d="M27 44 Q50 70 73 44 Q62 52 50 50 Q38 52 27 44Z" fill="#fff"/>` + eyes(40, 60, 40) + `<ellipse cx="50" cy="50" rx="3.4" ry="2.5" fill="#2b1d0e"/>` + `<path d="M46 54 Q50 57 54 54" stroke="#2b1d0e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
        break;
      case 'frog':
        back = `<circle cx="36" cy="20" r="11" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/><circle cx="64" cy="20" r="11" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/>`;
        face = `<circle cx="36" cy="20" r="7" fill="#fff"/><circle cx="64" cy="20" r="7" fill="#fff"/>` + eyes(37, 63, 21, 4) + cheeks + `<path d="M34 47 Q50 62 66 47" stroke="#2b1d0e" stroke-width="2.8" fill="#ff8fab" stroke-linecap="round"/>`;
        break;
      case 'penguin':
        face = `<path d="M30 44 Q30 24 42 26 Q50 32 58 26 Q70 24 70 44 Q70 62 50 63 Q30 62 30 44Z" fill="#fff"/>` + eyes(42, 58, 40, 4.2) + cheeks + `<polygon points="45,47 55,47 50,54" fill="#ff9f1c" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`;
        break;
      case 'pig':
        back = `<polygon points="28,26 26,12 40,18" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/><polygon points="72,26 74,12 60,18" fill="${c}" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>`;
        face = eyes(40, 60, 37) + `<ellipse cx="50" cy="48" rx="9" ry="6.5" fill="#ff8fab" stroke="${OUT}" stroke-width="2"/><ellipse cx="46.5" cy="48" rx="1.8" ry="2.5" fill="#2b1d0e"/><ellipse cx="53.5" cy="48" rx="1.8" ry="2.5" fill="#2b1d0e"/>` + `<ellipse cx="31" cy="50" rx="5" ry="3" fill="#ff7aa2" opacity=".6"/><ellipse cx="69" cy="50" rx="5" ry="3" fill="#ff7aa2" opacity=".6"/>`;
        break;
      case 'panda':
        back = `<circle cx="29" cy="19" r="9" fill="#2d2d2d" stroke="${OUT}" stroke-width="${SW}"/><circle cx="71" cy="19" r="9" fill="#2d2d2d" stroke="${OUT}" stroke-width="${SW}"/>`;
        face = `<ellipse cx="40" cy="41" rx="7" ry="8.5" fill="#2d2d2d" transform="rotate(20 40 41)"/><ellipse cx="60" cy="41" rx="7" ry="8.5" fill="#2d2d2d" transform="rotate(-20 60 41)"/>` + `<circle cx="41" cy="41" r="3.4" fill="#fff"/><circle cx="59" cy="41" r="3.4" fill="#fff"/><circle cx="41.5" cy="41.5" r="1.9" fill="#2b1d0e"/><circle cx="59.5" cy="41.5" r="1.9" fill="#2b1d0e"/>` + `<ellipse cx="50" cy="49" rx="3.4" ry="2.4" fill="#2b1d0e"/>` + cheeks + `<path d="M46 53 Q50 56 54 53" stroke="#2b1d0e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
        break;
      case 'chick':
        top = `<path d="M46 16 Q44 6 50 10 Q52 2 56 12 Q60 8 56 17" fill="${c}" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>`;
        face = eyes(41, 59, 39) + cheeks + `<path d="M44 46 L56 46 L50 54 Z" fill="#ff9f1c" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>`;
        break;
      case 'dino':
        back = `<polygon points="34,20 38,8 44,17" fill="#ffb547" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/><polygon points="44,16 50,3 56,16" fill="#ffb547" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/><polygon points="56,17 62,8 66,20" fill="#ffb547" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>`;
        face = eyes(40, 60, 39) + cheeks + `<path d="M40 50 Q50 60 60 50" stroke="#2b1d0e" stroke-width="2.6" fill="#fff" stroke-linecap="round"/><circle cx="45" cy="46" r="1.2" fill="#2b1d0e"/><circle cx="55" cy="46" r="1.2" fill="#2b1d0e"/>`;
        break;
      case 'robot':
        back = `<line x1="50" y1="15" x2="50" y2="4" stroke="${OUT}" stroke-width="2.6"/><circle cx="50" cy="4" r="4" fill="#ff5a5f" stroke="${OUT}" stroke-width="2"/><rect x="18" y="32" width="7" height="14" rx="3" fill="#6c84a8" stroke="${OUT}" stroke-width="2"/><rect x="75" y="32" width="7" height="14" rx="3" fill="#6c84a8" stroke="${OUT}" stroke-width="2"/>`;
        head = `<rect x="24" y="15" width="52" height="46" rx="14" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/>`;
        face = `<rect x="31" y="27" width="38" height="17" rx="8" fill="#2b3a55"/><circle cx="41" cy="35.5" r="4" fill="#5ff3ff"/><circle cx="59" cy="35.5" r="4" fill="#5ff3ff"/>` + `<rect x="42" y="50" width="16" height="4" rx="2" fill="#2b3a55"/>` + cheeks;
        break;
    }
    return `<svg class="char" viewBox="0 0 100 112" xmlns="http://www.w3.org/2000/svg">
<g class="legs"><rect class="leg l1" x="37" y="80" width="11" height="24" rx="5.5" fill="${a.legs}" stroke="${OUT}" stroke-width="${SW}"/>
<rect class="leg l2" x="52" y="80" width="11" height="24" rx="5.5" fill="${a.legs}" stroke="${OUT}" stroke-width="${SW}"/></g>
<g class="bodyg">
<rect class="arm a1" x="22" y="62" width="10" height="21" rx="5" fill="${arm}" stroke="${OUT}" stroke-width="${SW}"/>
<rect class="arm a2" x="68" y="62" width="10" height="21" rx="5" fill="${arm}" stroke="${OUT}" stroke-width="${SW}"/>
<ellipse cx="50" cy="76" rx="21" ry="17" fill="${c}" stroke="${OUT}" stroke-width="${SW}"/>
<ellipse cx="50" cy="79" rx="12.5" ry="10.5" fill="${a.belly}"/>
${back}${head}${top}${face}
</g></svg>`;
  }

  // ===== 音效（Web Audio 合成，无需音频文件） =====
  const Sound = (function () {
    let ctx = null,
      master = null,
      musicGain = null,
      bgmTimer = null,
      nextNote = 0,
      step = 0;
    let muted = localStorage.getItem('zpp_muted') === '1';
    function ac() {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ctx = new C();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.7;
        master.connect(ctx.destination);
        musicGain = ctx.createGain();
        musicGain.gain.value = 0.5;
        musicGain.connect(master);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, t0, dur, type = 'sine', vol = 0.25, dest, slideTo) {
      const c = ac();
      if (!c) return;
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(dest || master);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
    let noiseBuf = null;
    function noise(t0, dur, vol, f1, f2, q = 1) {
      const c = ac();
      if (!c) return;
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = q;
      bp.frequency.setValueAtTime(f1, t0);
      if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(bp);
      bp.connect(g);
      g.connect(master);
      s.start(t0, Math.random());
      s.stop(t0 + dur + 0.05);
    }
    const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI -> Hz
    const fx = {
      correct() {
        const c = ac(); if (!c) return; const t = c.currentTime;
        tone(N(84), t, 0.12, 'triangle', 0.3); tone(N(88), t + 0.08, 0.12, 'triangle', 0.3); tone(N(91), t + 0.16, 0.25, 'triangle', 0.3);
      },
      wrong() {
        const c = ac(); if (!c) return; const t = c.currentTime;
        tone(300, t, 0.18, 'square', 0.12, null, 220); tone(220, t + 0.18, 0.3, 'square', 0.12, null, 150);
      },
      tap() { const c = ac(); if (!c) return; tone(N(79), c.currentTime, 0.06, 'sine', 0.15); },
      whoosh() {
        const c = ac(); if (!c) return; const t = c.currentTime;
        noise(t, 0.6, 0.5, 300, 3500, 1.2); tone(N(72), t + 0.05, 0.12, 'square', 0.08); tone(N(79), t + 0.15, 0.2, 'square', 0.08);
      },
      rainbow() {
        const c = ac(); if (!c) return; const t = c.currentTime;
        [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => tone(N(n), t + i * 0.07, 0.3, 'triangle', 0.22));
        for (let i = 0; i < 8; i++) tone(N(96 + (i % 3) * 4), t + 0.5 + i * 0.05, 0.12, 'sine', 0.08);
      },
      cheer(len = 2.2) {
        const c = ac(); if (!c) return; const t = c.currentTime;
        for (let i = 0; i < 9; i++) noise(t + i * 0.12, len - i * 0.1, 0.18, 900 + Math.random() * 1600, 700 + Math.random() * 1200, 0.8);
        for (let i = 0; i < 6; i++) tone(500 + Math.random() * 500, t + Math.random() * 0.8, 0.35, 'sawtooth', 0.02, null, 900 + Math.random() * 400);
      },
      beep(high) { const c = ac(); if (!c) return; tone(high ? N(84) : N(72), c.currentTime, high ? 0.5 : 0.22, 'square', 0.15); },
      fanfare() {
        const c = ac(); if (!c) return; const t = c.currentTime;
        const seq = [[67, 0, 0.15], [72, 0.15, 0.15], [76, 0.3, 0.15], [79, 0.45, 0.4], [76, 0.85, 0.15], [79, 1.0, 0.8]];
        seq.forEach(([n, d, l]) => { tone(N(n), t + d, l, 'square', 0.12); tone(N(n - 12), t + d, l, 'triangle', 0.12); });
      },
      pop() { const c = ac(); if (!c) return; noise(c.currentTime, 0.25, 0.4, 2000, 300, 0.6); }
    };
    // 背景音乐（原创旋律）
    const MEL = [72, 76, 79, 76, 81, 79, 76, 74, 72, 76, 79, 84, 83, 79, 81, 0, 77, 81, 84, 81, 79, 76, 74, 76, 72, 74, 76, 77, 79, 0, 79, 0];
    const BASS = [48, 48, 53, 53, 55, 55, 48, 48];
    function bgmTick() {
      const c = ctx; if (!c) return;
      const spb = 0.19;
      while (nextNote < c.currentTime + 0.25) {
        const m = MEL[step % MEL.length];
        if (m) tone(N(m), nextNote, spb * 0.9, 'square', 0.05, musicGain);
        if (step % 4 === 0) tone(N(BASS[(step / 4) % BASS.length]), nextNote, spb * 3, 'triangle', 0.14, musicGain);
        if (step % 2 === 1) noise(nextNote, 0.05, 0.05, 8000, null, 1);
        nextNote += spb;
        step++;
      }
    }
    return {
      unlock() { ac(); },
      play(name, ...args) { try { if (!muted && fx[name]) fx[name](...args); } catch (e) {} },
      startMusic() {
        const c = ac(); if (!c || bgmTimer) return;
        nextNote = c.currentTime + 0.1; step = 0;
        bgmTimer = setInterval(bgmTick, 60);
      },
      stopMusic() { clearInterval(bgmTimer); bgmTimer = null; },
      get musicOn() { return !!bgmTimer; },
      get muted() { return muted; },
      setMuted(v) {
        muted = !!v;
        localStorage.setItem('zpp_muted', muted ? '1' : '0');
        if (master) master.gain.value = muted ? 0 : 0.7;
      }
    };
  })();

  // ===== 彩带 + 烟花 =====
  function Celebrate(canvas) {
    const g = canvas.getContext('2d');
    let parts = [], running = false, raf = 0, until = 0, lastFw = 0;
    const COLORS = ['#ff5a5f', '#ffd23f', '#3fc46b', '#3d9bff', '#9b5cff', '#ff8a3d', '#ff7ac6'];
    function resize() { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; }
    function confetti(n) {
      for (let i = 0; i < n; i++)
        parts.push({ k: 'c', x: Math.random() * canvas.width, y: -20 - Math.random() * canvas.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, w: 8 + Math.random() * 10, h: 5 + Math.random() * 6, c: COLORS[(Math.random() * COLORS.length) | 0] });
    }
    function firework() {
      const x = canvas.width * (0.15 + Math.random() * 0.7), y = canvas.height * (0.1 + Math.random() * 0.35);
      const c = COLORS[(Math.random() * COLORS.length) | 0];
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * 6.28, s = 2 + Math.random() * 7;
        parts.push({ k: 'f', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c });
      }
      Sound.play('pop');
    }
    function frame(t) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      if (t < until) {
        if (t - lastFw > 700) { firework(); lastFw = t; }
        if (parts.length < 500) confetti(4);
      }
      const d = devicePixelRatio;
      parts = parts.filter((p) => {
        if (p.k === 'c') {
          p.x += p.vx * d; p.y += p.vy * d; p.r += p.vr;
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2 * d, -p.h / 2 * d, p.w * d, p.h * d); g.restore();
          return p.y < canvas.height + 30;
        }
        p.x += p.vx * d; p.y += p.vy * d; p.vy += 0.08; p.vx *= 0.98; p.life -= 0.013;
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, 3 * d, 0, 6.28); g.fill(); g.globalAlpha = 1;
        return p.life > 0;
      });
      if (parts.length || t < until) raf = requestAnimationFrame(frame);
      else { running = false; g.clearRect(0, 0, canvas.width, canvas.height); }
    }
    addEventListener('resize', resize);
    resize();
    return {
      start(ms = 9000) {
        resize(); confetti(160);
        until = performance.now() + ms;
        if (!running) { running = true; raf = requestAnimationFrame(frame); }
      },
      burst() { resize(); confetti(80); if (!running) { running = true; until = 0; raf = requestAnimationFrame(frame); } },
      stop() { until = 0; parts = []; }
    };
  }

  // ===== 小工具 =====
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fmtTime(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function toast(msg, type = '') {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3100);
  }
  function genId() {
    return (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 20);
  }
  // 页面内确认对话框（有些浏览器 / 内嵌画面会挡掉系统的 confirm 视窗）
  function ask(msg, okText = '确定') {
    return new Promise((resolve) => {
      const m = document.createElement('div');
      m.className = 'modal';
      m.style.zIndex = 9000;
      m.innerHTML = `<div class="card" style="width:min(460px,94vw);text-align:center"><div class="ask-msg" style="font-size:22px;font-weight:900;margin:6px 0 18px;line-height:1.5"></div>
        <div class="row" style="justify-content:center"><button class="btn ghost" data-v="0">取消</button><button class="btn orange" data-v="1"></button></div></div>`;
      m.querySelector('.ask-msg').textContent = msg;
      m.querySelector('[data-v="1"]').textContent = okText;
      const done = (v) => { m.remove(); document.removeEventListener('keydown', key); resolve(v); };
      const key = (e) => { if (e.key === 'Escape') done(false); if (e.key === 'Enter') done(true); };
      m.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === m) done(false); });
      document.addEventListener('keydown', key);
      document.body.appendChild(m);
      m.querySelector('[data-v="1"]').focus();
    });
  }
  const OPT_LETTERS = ['A', 'B', 'C', 'D'];
  const OPT_COLORS = ['#ff8a3d', '#3d9bff', '#3fc46b', '#9b5cff'];

  window.ZPP = { ask, AVATARS, AV, avatarSVG, Sound, Celebrate, esc, fmtTime, toast, genId, OPT_LETTERS, OPT_COLORS };
})();
