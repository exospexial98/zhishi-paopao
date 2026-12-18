/* 知识跑跑赛 - 老师端 */
(function () {
  'use strict';
  const { avatarSVG, Sound, Celebrate, esc, fmtTime, toast, OPT_LETTERS, OPT_COLORS } = ZPP;
  const $ = (id) => document.getElementById(id);
  const socket = io({ transports: ['websocket', 'polling'] });
  const celebrate = Celebrate($('fxCanvas'));

  let session = JSON.parse(localStorage.getItem('zpp_host') || 'null'); // {code, token}
  let S = null; // 房间状态
  let Q = []; // 题目
  let R = null; // 结果
  let view = 'home';
  let joinUrl = '';
  let musicPref = localStorage.getItem('zpp_music') !== '0';

  const TYPE_NAME = { choice: '选择题', tf: '判断题', image: '图片题' };

  // ---------- 视图 ----------
  function show(v) {
    view = v;
    for (const id of ['vHome', 'vLobby', 'vRace', 'vResults']) $(id).classList.toggle('hidden', id !== 'v' + v[0].toUpperCase() + v.slice(1));
    document.body.style.overflow = v === 'race' ? 'hidden' : '';
  }

  // 首页角色
  ['bear', 'cat', 'dog', 'penguin', 'pig', 'dino'].forEach((id, i) => {
    const d = document.createElement('div');
    d.className = 'av';
    d.style.animationDelay = i * 0.15 + 's';
    d.innerHTML = avatarSVG(id);
    $('cast').appendChild(d);
  });
  if (session) {
    $('btnResume').classList.remove('hidden');
    $('lastCode').textContent = session.code;
  }

  // ---------- 连接 ----------
  function rejoin(silent) {
    if (!session) return show('home');
    socket.emit('host:rejoin', session, (res) => {
      if (!res.ok) {
        if (!silent) toast(res.error, 'err');
        localStorage.removeItem('zpp_host');
        session = null;
        $('btnResume').classList.add('hidden');
        show('home');
      } else {
        afterAttach();
      }
    });
  }
  socket.on('connect', () => {
    if (session) rejoin(true);
  });
  socket.on('disconnect', () => toast('与服务器的连接中断，正在重新连接…', 'err'));

  function loadBank() {
    try {
      const b = JSON.parse(localStorage.getItem('zpp_bank') || 'null');
      return Array.isArray(b) && b.length ? b : null;
    } catch (e) {
      return null;
    }
  }
  function saveBank(list) {
    try {
      localStorage.setItem('zpp_bank', JSON.stringify(list));
    } catch (e) {
      toast('题库太大（图片太多），无法保存到本机，但本房间的题目仍然有效', 'err');
    }
  }

  $('btnCreate').onclick = () => {
    Sound.unlock();
    socket.emit('host:create', { questions: loadBank() }, (res) => {
      if (!res.ok) return toast('创建失败', 'err');
      session = { code: res.code, token: res.token };
      localStorage.setItem('zpp_host', JSON.stringify(session));
      afterAttach();
    });
  };
  $('btnResume').onclick = () => {
    Sound.unlock();
    rejoin(false);
  };

  async function afterAttach() {
    $('codeBig').textContent = session.code;
    $('raceCode').textContent = session.code;
    $('qrBigCode').textContent = session.code;
    let base = location.origin;
    let tip = '';
    try {
      const info = await fetch('/api/info').then((r) => r.json());
      const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
      if (info.publicUrl) base = info.publicUrl;
      else if (local && info.lan.length) {
        base = `${location.protocol}//${info.lan[0]}:${location.port || info.port}`;
        tip = '💡 学生的设备需要连接和这台电脑相同的 WiFi';
      } else if (local) tip = '⚠️ 找不到局域网地址，学生可能无法连接，请参考部署说明';
    } catch (e) {}
    joinUrl = `${base}/play.html?room=${session.code}`;
    $('joinUrl').textContent = joinUrl;
    $('lanTip').textContent = tip;
    const qr = '/api/qr?text=' + encodeURIComponent(joinUrl);
    $('qrImg').src = qr;
    $('qrBigImg').src = qr;
    if (view === 'home') show('lobby');
    if (S) applyState(S);
  }

  // ---------- 状态 ----------
  socket.on('host:questions', (list) => {
    Q = list;
    renderQuestions();
    if (S) renderSettings();
  });
  socket.on('host:state', (st) => {
    const prev = S;
    S = st;
    S._at = performance.now();
    applyState(st, prev);
  });
  socket.on('host:results', (res) => {
    R = res;
    if (S && S.status === 'ended') showResults(true);
  });

  function applyState(st, prev) {
    if (!session) return;
    const ps = prev ? prev.status : null;
    if (st.status === 'lobby') {
      if (view !== 'lobby') {
        show('lobby');
        stopRaceFx();
      }
      renderLobby();
    } else if (['countdown', 'running', 'paused'].includes(st.status)) {
      if (view !== 'race') {
        show('race');
        buildScene();
      }
      updateRace(st, prev);
      $('ovCount').classList.toggle('hidden', st.status !== 'countdown');
      $('ovPause').classList.toggle('hidden', st.status !== 'paused');
      $('btnPause').classList.toggle('hidden', st.status !== 'running');
      $('btnResumeG').classList.toggle('hidden', st.status !== 'paused');
      if (st.status === 'running' && ps === 'countdown') {
        Sound.play('beep', true);
        Sound.play('cheer', 1.4);
        if (musicPref) Sound.startMusic();
      }
      if (st.status === 'running' && ps !== 'running' && ps !== 'countdown' && musicPref) Sound.startMusic();
      if (st.status === 'paused') Sound.stopMusic();
    } else if (st.status === 'ended') {
      $('ovCount').classList.add('hidden');
      $('ovPause').classList.add('hidden');
      Sound.stopMusic();
      if (R && view !== 'results') showResults(ps && ps !== 'ended');
    }
  }

  // ---------- 大厅 ----------
  let lastGridSig = '';
  function renderLobby() {
    const players = S.players;
    $('pCount').textContent = players.length;
    $('pEmpty').classList.toggle('hidden', players.length > 0);
    const hasBots = players.some((p) => p.isBot);
    $('btnNoBots').classList.toggle('hidden', !hasBots);
    const sig = players.map((p) => p.id + p.avatar + p.connected + p.name).join('|');
    if (sig !== lastGridSig) {
      lastGridSig = sig;
      $('pGrid').innerHTML = players
        .map(
          (p) => `<div class="pchip ${p.connected ? '' : 'off'}" title="${p.connected ? '' : '已断线'}">
          <button class="kick" data-kick="${esc(p.id)}" title="移出房间">×</button>
          <div class="av idle">${avatarSVG(p.avatar)}</div><div class="nm">${esc(p.name)}</div></div>`
        )
        .join('');
    }
    $('btnStart').disabled = !players.length || !Q.length;
    $('btnStart').textContent = !Q.length ? '请先添加题目' : !players.length ? '等待学生加入…' : `🏁 开始比赛！（${players.length} 人）`;
    renderSettings();
  }
  $('pGrid').addEventListener('click', async (e) => {
    const id = e.target.dataset.kick;
    if (!id) return;
    const p = S.players.find((x) => x.id === id);
    if (p && await ZPP.ask(`确定要把「${p.name}」移出房间吗？`)) socket.emit('host:kick', id);
  });
  $('btnBots').onclick = () => socket.emit('host:addBots', 10, (r) => r.ok && toast(`已加入 ${r.added} 个测试机器人`, 'ok'));
  $('btnNoBots').onclick = () => socket.emit('host:removeBots');
  $('btnCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast('链接已复制', 'ok');
    } catch (e) {
      toast('请手动复制：' + joinUrl);
    }
  };
  $('btnQrBig').onclick = () => $('qrModal').classList.remove('hidden');
  $('qrClose').onclick = () => $('qrModal').classList.add('hidden');
  $('btnClose').onclick = async () => {
    if (!await ZPP.ask('确定要关闭这个房间吗？所有学生都会离开。')) return;
    socket.emit('host:closeRoom', null, () => {
      localStorage.removeItem('zpp_host');
      session = null;
      S = null;
      $('btnResume').classList.add('hidden');
      show('home');
    });
  };
  function renderMuteBtn() {
    $('btnMute').textContent = Sound.muted ? '🔇 音效：关' : '🔊 音效：开';
  }
  $('btnMute').onclick = () => {
    Sound.setMuted(!Sound.muted);
    renderMuteBtn();
  };
  renderMuteBtn();

  // 设定
  function renderSettings() {
    if (!S) return;
    const s = S.settings;
    document.querySelectorAll('.mode-card').forEach((el) => el.classList.toggle('on', el.dataset.mode === s.mode));
    document.querySelectorAll('#durSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.d === s.duration));
    const act = document.activeElement;
    if (act !== $('durCustom')) $('durCustom').value = Math.round((s.duration / 60) * 10) / 10;
    if (act !== $('targetIn')) $('targetIn').value = s.target;
    if (act !== $('limitIn')) $('limitIn').value = Math.round(s.timeLimit / 60);
    $('targetIn').max = Math.max(1, Q.length);
    $('setHint').textContent = s.mode === 'time' ? `限时 ${fmtTime(s.duration * 1000)}` : `答对 ${Math.min(s.target, Q.length)} 题到达终点`;
  }
  function sendSettings(patch) {
    const s = Object.assign({}, S.settings, patch);
    socket.emit('host:settings', s, (r) => {
      if (!r.ok) return toast(r.error, 'err');
      S.settings = r.settings;
      renderSettings();
    });
  }
  document.querySelectorAll('.mode-card').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (S.settings.mode !== el.dataset.mode) sendSettings({ mode: el.dataset.mode });
    })
  );
  document.querySelectorAll('#durSeg button').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      sendSettings({ mode: 'time', duration: +b.dataset.d });
    })
  );
  $('durCustom').addEventListener('change', () => sendSettings({ mode: 'time', duration: Math.round(parseFloat($('durCustom').value || '5') * 60) }));
  $('targetIn').addEventListener('change', () => sendSettings({ mode: 'target', target: parseInt($('targetIn').value || '10', 10) }));
  $('limitIn').addEventListener('change', () => sendSettings({ mode: 'target', timeLimit: parseInt($('limitIn').value || '10', 10) * 60 }));

  // ---------- 题目 ----------
  function renderQuestions() {
    $('qCount').textContent = Q.length;
    if (!Q.length) {
      $('qList').innerHTML = '<p class="muted" style="text-align:center">还没有题目，请点“新增题目”或“载入20道示范题”</p>';
    } else {
      $('qList').innerHTML = Q.map((q, i) => {
        const ans = q.type === 'tf' ? q.options[q.answer] : OPT_LETTERS[q.answer] + '. ' + q.options[q.answer];
        return `<div class="qitem"><div class="qn">${i + 1}</div>
        ${q.image ? `<img src="${q.image}" alt="">` : ''}
        <div class="qt"><b><span class="badge ${q.type}">${TYPE_NAME[q.type]}</span>${esc(q.text || '（看图回答）')}</b>
        <small>正确答案：${esc(ans)}　|　${q.options.map(esc).join(' / ')}</small></div>
        <button class="iconbtn" data-up="${i}" title="上移">⬆</button>
        <button class="iconbtn" data-edit="${i}" title="编辑">✏️</button>
        <button class="iconbtn" data-del="${i}" title="删除">🗑</button></div>`;
      }).join('');
    }
    if (S && S.status === 'lobby') renderLobby();
  }
  function pushQuestions(list, msg) {
    socket.emit('host:questions', list, (r) => {
      if (!r.ok) return toast(r.error, 'err');
      saveBank(list);
      if (msg) toast(msg, 'ok');
    });
  }
  $('qList').addEventListener('click', async (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.edit) openEditor(+t.dataset.edit);
    if (t.dataset.del) {
      const i = +t.dataset.del;
      if (await ZPP.ask(`确定删除第 ${i + 1} 题吗？`)) {
        const list = Q.slice();
        list.splice(i, 1);
        pushQuestions(list, '已删除');
      }
    }
    if (t.dataset.up) {
      const i = +t.dataset.up;
      if (i > 0) {
        const list = Q.slice();
        [list[i - 1], list[i]] = [list[i], list[i - 1]];
        pushQuestions(list);
      }
    }
  });
  $('btnAddQ').onclick = () => openEditor(-1);
  $('btnSample').onclick = async () => {
    if (Q.length && !await ZPP.ask('载入示范题会取代目前的题目，确定吗？（可先导出题库备份）')) return;
    const list = await fetch('/api/sample-questions').then((r) => r.json());
    pushQuestions(list, `已载入 ${list.length} 道示范题`);
  };
  $('btnClearQ').onclick = async () => {
    if (await ZPP.ask('确定清空全部题目吗？')) pushQuestions([], '已清空');
  };
  $('btnExport').onclick = () => {
    const blob = new Blob([JSON.stringify(Q, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '知识跑跑赛题库.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('importFile').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const list = JSON.parse(await f.text());
      if (!Array.isArray(list)) throw 0;
      pushQuestions(list, `已导入 ${list.length} 道题`);
    } catch (err) {
      toast('文件格式不正确', 'err');
    }
  };

  // 编辑窗
  let ed = null; // {idx, type, image, answer}
  function openEditor(idx) {
    const q = idx >= 0 ? Q[idx] : { type: 'choice', text: '', image: '', options: ['', '', '', ''], answer: 0 };
    ed = { idx, type: q.type, image: q.image || '', answer: q.answer };
    $('qmTitle').textContent = idx >= 0 ? `编辑第 ${idx + 1} 题` : '新增题目';
    $('qmText').value = q.text;
    const opts = q.type === 'tf' ? ['', '', '', ''] : [0, 1, 2, 3].map((i) => q.options[i] || '');
    $('qmOpts').innerHTML = opts
      .map(
        (o, i) => `<div class="opt-row"><input type="radio" name="qmAns" value="${i}" ${q.type !== 'tf' && q.answer === i ? 'checked' : ''}>
      <div class="letter" style="background:${OPT_COLORS[i]}">${OPT_LETTERS[i]}</div>
      <input class="input" style="font-size:18px;padding:8px 12px" maxlength="120" data-opt="${i}" value="${esc(o)}" placeholder="选项 ${OPT_LETTERS[i]}${i > 1 ? '（可留空）' : ''}"></div>`
      )
      .join('');
    if (q.type !== 'tf' && !document.querySelector('input[name=qmAns]:checked')) document.querySelector('input[name=qmAns]').checked = true;
    renderEditor();
    $('qModal').classList.remove('hidden');
    setTimeout(() => $('qmText').focus(), 50);
  }
  function renderEditor() {
    document.querySelectorAll('#qmType button').forEach((b) => b.classList.toggle('on', b.dataset.t === ed.type));
    $('qmChoice').classList.toggle('hidden', ed.type === 'tf');
    $('qmTf').classList.toggle('hidden', ed.type !== 'tf');
    document.querySelectorAll('#qmTfSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.a === (ed.answer === 1 ? 1 : 0)));
    $('qmImgHint').textContent = ed.type === 'image' ? '（图片题必须上传图片）' : '（可选）';
    $('qmImgPrev').classList.toggle('hidden', !ed.image);
    $('qmImgDel').classList.toggle('hidden', !ed.image);
    if (ed.image) $('qmImgPrev').src = ed.image;
  }
  document.querySelectorAll('#qmType button').forEach((b) =>
    b.addEventListener('click', () => {
      ed.type = b.dataset.t;
      if (ed.type === 'tf') ed.answer = ed.answer === 1 ? 1 : 0;
      renderEditor();
    })
  );
  document.querySelectorAll('#qmTfSeg button').forEach((b) =>
    b.addEventListener('click', () => {
      ed.answer = +b.dataset.a;
      renderEditor();
    })
  );
  $('qmImgDel').onclick = () => {
    ed.image = '';
    renderEditor();
  };
  $('qmImgFile').onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = () => {
      const max = 900;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      ed.image = c.toDataURL('image/jpeg', 0.82);
      URL.revokeObjectURL(url);
      renderEditor();
    };
    img.onerror = () => toast('无法读取这张图片', 'err');
    img.src = url;
  };
  $('qmCancel').onclick = () => $('qModal').classList.add('hidden');
  $('qmSave').onclick = () => {
    const text = $('qmText').value.trim();
    let q;
    if (ed.type === 'tf') {
      if (!text && !ed.image) return toast('请输入题目内容', 'err');
      q = { type: 'tf', text, image: ed.image, options: ed.idx >= 0 && Q[ed.idx].type === 'tf' ? Q[ed.idx].options : ['对', '错'], answer: ed.answer === 1 ? 1 : 0 };
    } else {
      const raw = [0, 1, 2, 3].map((i) => document.querySelector(`[data-opt="${i}"]`).value.trim());
      const ansIdx = +(document.querySelector('input[name=qmAns]:checked') || { value: 0 }).value;
      if (!raw[ansIdx]) return toast('正确答案的选项不能是空白', 'err');
      const kept = [];
      raw.forEach((o, i) => o && kept.push({ o, i }));
      if (kept.length < 2) return toast('至少需要 2 个选项', 'err');
      if (ed.type === 'image' && !ed.image) return toast('图片题请上传一张图片', 'err');
      if (!text && !ed.image) return toast('请输入题目内容', 'err');
      q = { type: ed.type, text, image: ed.image, options: kept.map((k) => k.o), answer: kept.findIndex((k) => k.i === ansIdx) };
    }
    const list = Q.slice();
    if (ed.idx >= 0) list[ed.idx] = { ...list[ed.idx], ...q };
    else list.push(q);
    pushQuestions(list, ed.idx >= 0 ? '题目已更新' : '已新增题目');
    $('qModal').classList.add('hidden');
  };

  $('btnStart').onclick = () => {
    Sound.unlock();
    socket.emit('host:start', null, (r) => !r.ok && toast(r.error, 'err'));
  };

  // ---------- 比赛大屏幕 ----------
  function buildScene() {
    // 云
    const cl = $('clouds');
    cl.querySelectorAll('.cloud').forEach((c) => c.remove());
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('div');
      c.className = 'cloud';
      const w = 90 + Math.random() * 120;
      c.style.cssText = `width:${w}px;height:${w * 0.32}px;top:${2 + Math.random() * 14}vh;animation-duration:${50 + Math.random() * 50}s;animation-delay:-${Math.random() * 90}s`;
      cl.appendChild(c);
    }
    // 观众
    const colors = ['#ffd23f', '#3d9bff', '#3fc46b', '#ff7ac6', '#9b5cff', '#ffffff', '#ff5a5f', '#5ec8b8', '#f4dcb8', '#c98a4b'];
    const n = Math.ceil(innerWidth / 26) * 3;
    $('crowd').innerHTML = Array.from({ length: n }, (_, i) => `<div class="fan" style="background:${colors[(Math.random() * colors.length) | 0]};animation-delay:-${(i % 30) * 0.08}s"></div>`).join('');
    lastLaneSig = '';
  }
  let lastLaneSig = '';
  const runnerEls = {};
  const prevP = {};
  const runTimers = {};
  function layoutLanes(players) {
    const sig = players.map((p) => p.id).join(',');
    if (sig === lastLaneSig) return;
    lastLaneSig = sig;
    const n = Math.max(1, players.length);
    const cols = n > 20 ? 2 : 1;
    const per = Math.ceil(n / cols);
    const field = $('field');
    field.innerHTML = '';
    for (const k in runnerEls) delete runnerEls[k];
    for (let c = 0; c < cols; c++) {
      const tr = document.createElement('div');
      tr.className = 'track';
      tr.innerHTML = '<div class="startline"></div><div class="finishline"></div><div class="flag">🏁</div>';
      for (let i = 0; i < per; i++) {
        const idx = c * per + i;
        const lane = document.createElement('div');
        lane.className = 'lane';
        lane.innerHTML = `<span class="ln">${idx + 1}</span>`;
        const p = players[idx];
        if (p) {
          const r = document.createElement('div');
          r.className = 'runner idle';
          r.innerHTML = `<div class="tag"></div><div class="fx"></div><div class="av">${avatarSVG(p.avatar)}</div>`;
          lane.appendChild(r);
          runnerEls[p.id] = r;
        }
        tr.appendChild(lane);
      }
      field.appendChild(tr);
    }
    sizeLanes();
  }
  function sizeLanes() {
    document.querySelectorAll('#field .track').forEach((tr) => {
      const lanes = tr.querySelectorAll('.lane').length || 1;
      const lh = tr.clientHeight / lanes;
      const rs = Math.max(18, Math.min(lh * 1.05, 92));
      tr.style.setProperty('--lh', lh + 'px');
      tr.style.setProperty('--rs', rs + 'px');
      tr.style.setProperty('--fs', Math.max(10, Math.min(lh * 0.33, 18)) + 'px');
    });
  }
  addEventListener('resize', () => view === 'race' && sizeLanes());

  let shoutQ = [], shouting = false, lastDing = 0, lastLeader = null;
  function shout(text, cls) {
    shoutQ.push({ text, cls });
    if (shoutQ.length > 3) shoutQ.shift();
    if (!shouting) nextShout();
  }
  function nextShout() {
    const s = shoutQ.shift();
    if (!s) return (shouting = false);
    shouting = true;
    const el = document.createElement('div');
    el.className = 'shout ' + s.cls;
    el.textContent = s.text;
    $('race').appendChild(el);
    setTimeout(() => {
      el.remove();
      nextShout();
    }, 1700);
  }
  function excite() {
    $('stands').classList.add('excited');
    clearTimeout(excite.t);
    excite.t = setTimeout(() => $('stands').classList.remove('excited'), 2500);
  }

  function updateRace(st, prev) {
    layoutLanes(st.players);
    const goal = Math.max(1, st.goal);
    let anyCorrect = false;
    for (const p of st.players) {
      const el = runnerEls[p.id];
      if (!el) continue;
      const old = prevP[p.id];
      el.style.setProperty('--p', Math.min(1, p.correct / goal));
      el.classList.toggle('fire', p.streak >= 3 && p.streak < 5);
      el.classList.toggle('rainbow', p.streak >= 5);
      el.classList.toggle('done', p.finished);
      el.classList.toggle('off', !p.connected);
      el.querySelector('.tag').innerHTML = `${esc(p.name)}<i>✔${p.correct}</i>${p.finished ? ' 🏁' : ''}`;
      if (old && p.correct > old.correct) {
        anyCorrect = true;
        el.classList.remove('idle');
        el.classList.add('running');
        clearTimeout(runTimers[p.id]);
        runTimers[p.id] = setTimeout(() => {
          el.classList.remove('running');
          el.classList.add('idle');
        }, 1200);
        if (p.streak === 3) {
          shout(`🔥 ${p.name} 连续答对 3 题！加速冲刺！`, 'fire');
          Sound.play('whoosh');
        } else if (p.streak === 5 || (p.streak > 5 && p.streak % 5 === 0)) {
          shout(`🌈 ${p.name} 连续答对 ${p.streak} 题！太厉害了！`, 'rainbow');
          Sound.play('rainbow');
          Sound.play('cheer', 1.6);
          excite();
        }
      }
      if (old && !old.finished && p.finished && st.settings.mode === 'target' && p.correct >= goal) {
        shout(`🏁 ${p.name} 冲过终点！`, 'rainbow');
        Sound.play('cheer', 2);
        excite();
      }
      prevP[p.id] = { correct: p.correct, finished: p.finished };
    }
    if (anyCorrect && performance.now() - lastDing > 350) {
      lastDing = performance.now();
      Sound.play('correct');
    }
    // 前三名
    const sorted = st.players.slice().sort((a, b) => a.rank - b.rank);
    const leader = sorted[0] && sorted[0].correct > 0 ? sorted[0].id : null;
    if (leader && lastLeader && leader !== lastLeader && st.status === 'running') {
      Sound.play('cheer', 1.2);
      excite();
    }
    lastLeader = leader;
    const md = ['🥇', '🥈', '🥉'];
    $('top3List').innerHTML =
      sorted
        .slice(0, 3)
        .map((p, i) => `<div class="t"><span class="md">${md[i]}</span><span class="av">${avatarSVG(p.avatar)}</span><span class="nm">${esc(p.name)}</span><span class="sc">${p.correct}</span></div>`)
        .join('') || '<div class="muted">等待开始</div>';
    $('timerLbl').textContent = st.settings.mode === 'time' ? '剩余时间' : `答对 ${goal} 题到终点`;
  }

  // 计时器 + 倒数
  let lastCountNum = 0, lastBeepSec = -1;
  setInterval(() => {
    if (!S || view !== 'race') return;
    const dt = performance.now() - (S._at || 0);
    if (S.status === 'countdown') {
      const n = Math.max(1, Math.ceil((S.countdownMs - dt) / 1000));
      if (n !== lastCountNum) {
        lastCountNum = n;
        $('ovCountNum').textContent = n;
        $('ovCountNum').style.animation = 'none';
        void $('ovCountNum').offsetWidth;
        $('ovCountNum').style.animation = '';
        Sound.play('beep', false);
      }
      $('timer').firstChild.nodeValue = fmtTime(S.remainingMs);
      return;
    }
    lastCountNum = 0;
    const rem = S.status === 'running' ? S.remainingMs - dt : S.remainingMs;
    $('timer').firstChild.nodeValue = fmtTime(rem);
    $('timer').classList.toggle('warn', rem <= 30000 && S.status === 'running');
    const sec = Math.ceil(rem / 1000);
    if (S.status === 'running' && sec <= 5 && sec > 0 && sec !== lastBeepSec) {
      lastBeepSec = sec;
      Sound.play('beep', false);
    }
  }, 200);

  $('btnPause').onclick = () => socket.emit('host:pause');
  $('btnResumeG').onclick = () => socket.emit('host:resume');
  $('btnEnd').onclick = async () => {
    if (await ZPP.ask('确定要现在结束比赛吗？')) socket.emit('host:end');
  };
  function renderMusicBtn() {
    $('btnMusic').textContent = musicPref ? '🎵 音乐：开' : '🎵 音乐：关';
  }
  $('btnMusic').onclick = () => {
    musicPref = !musicPref;
    localStorage.setItem('zpp_music', musicPref ? '1' : '0');
    renderMusicBtn();
    if (musicPref && S && S.status === 'running') Sound.startMusic();
    else Sound.stopMusic();
  };
  renderMusicBtn();
  $('btnFull').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  };
  let ctrlT;
  addEventListener('mousemove', () => {
    $('raceCtrl').classList.remove('dim');
    clearTimeout(ctrlT);
    ctrlT = setTimeout(() => $('raceCtrl').classList.add('dim'), 4000);
  });
  function stopRaceFx() {
    Sound.stopMusic();
    celebrate.stop();
  }

  // ---------- 结果 ----------
  const TROPHY = `<svg class="trophy" viewBox="0 0 100 100"><path d="M28 14h44v18c0 16-10 28-22 28S28 48 28 32Z" fill="#ffd23f" stroke="#a86b00" stroke-width="4"/>
  <path d="M28 20H14c0 14 6 22 16 24M72 20h14c0 14-6 22-16 24" fill="none" stroke="#a86b00" stroke-width="5"/>
  <rect x="44" y="58" width="12" height="16" fill="#f5a623" stroke="#a86b00" stroke-width="4"/><rect x="30" y="74" width="40" height="12" rx="3" fill="#c98a4b" stroke="#6b4210" stroke-width="4"/>
  <path d="M40 24l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#fff6a8"/></svg>`;
  function showResults(celebrateNow) {
    show('results');
    const r = R;
    const top = r.rank.slice(0, 3);
    const order = [1, 0, 2];
    $('podium').innerHTML = order
      .map((i) => {
        const p = top[i];
        if (!p) return `<div class="pod p${i + 1}" style="visibility:hidden"><div class="blk"></div></div>`;
        return `<div class="pod p${i + 1}">${i === 0 ? TROPHY : ''}<div class="av dance">${avatarSVG(p.avatar)}</div>
      <div class="nm">${esc(p.name)}</div><div class="blk">${i + 1}<small>答对 ${p.correct} 题</small></div></div>`;
      })
      .join('');
    $('tabRank').innerHTML = `<div style="overflow:auto;max-height:60vh"><table class="rank"><thead><tr><th>排名</th><th>学生</th><th>答对</th><th>答错</th><th>正确率</th><th>用时</th><th>最高连对</th></tr></thead><tbody>${r.rank
      .map(
        (p) => `<tr class="${p.rank <= 3 ? 'top' : ''}"><td>${['🥇', '🥈', '🥉'][p.rank - 1] || p.rank}</td><td><span class="av">${avatarSVG(p.avatar)}</span> ${esc(p.name)}${p.finished && r.mode === 'target' && p.correct >= r.goal ? ' 🏁' : ''}</td>
      <td style="color:#1f9a4a;font-weight:900">${p.correct}</td><td style="color:#d63b3f;font-weight:900">${p.wrong}</td><td>${p.accuracy}%</td><td>${p.timeMs == null ? '-' : (p.timeMs / 1000).toFixed(1) + ' 秒'}</td><td>${p.maxStreak}</td></tr>`
      )
      .join('')}</tbody></table></div>`;
    $('tabQs').innerHTML = r.questions
      .map((q) => {
        const maxD = Math.max(1, ...q.dist);
        return `<div class="qstat"><div class="hd"><span class="qn" style="background:var(--orange);color:#fff;border-radius:50%;width:34px;height:34px;display:grid;place-items:center">${q.num}</span>
        <span class="badge ${q.type}">${TYPE_NAME[q.type]}</span><span style="flex:1;min-width:200px">${esc(q.text)}</span></div>
        ${q.image ? `<img src="${q.image}" alt="">` : ''}
        <div class="row" style="margin-top:8px"><b style="min-width:150px">答对 ${q.correct} / ${q.attempts} 人次</b><div class="bar"><span style="width:${q.rate}%"></span></div><b>${q.rate}%</b></div>
        <div class="dist">${q.options
          .map(
            (o, i) => `<span class="${i === q.answer ? 'ok' : ''}">${q.type === 'tf' ? '' : OPT_LETTERS[i] + '. '}${esc(o)} ${i === q.answer ? '✔' : ''}</span>
          <div class="bar"><span style="width:${(q.dist[i] / maxD) * 100}%;background:${i === q.answer ? 'var(--green)' : '#ffb199'}"></span></div><span>${q.dist[i]} 人</span>`
          )
          .join('')}</div>
        ${q.wrongNames.length ? `<div class="muted" style="margin-top:8px">答错的同学：${q.wrongNames.map(esc).join('、')}</div>` : ''}</div>`;
      })
      .join('') || '<p class="muted">没有题目资料</p>';
    if (celebrateNow) {
      celebrate.start(10000);
      Sound.play('fanfare');
      setTimeout(() => Sound.play('cheer', 2.6), 900);
    }
  }
  document.querySelectorAll('.tabs button').forEach((b) =>
    b.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
      $('tabRank').classList.toggle('hidden', b.dataset.tab !== 'rank');
      $('tabQs').classList.toggle('hidden', b.dataset.tab !== 'qs');
    })
  );
  $('btnExcel').onclick = () => {
    location.href = `/api/report/${session.code}?token=${encodeURIComponent(session.token)}`;
  };
  $('btnAgain').onclick = async () => {
    if (!await ZPP.ask('重新比赛会清除这一轮的成绩（建议先下载 Excel），确定吗？')) return;
    celebrate.stop();
    R = null;
    socket.emit('host:restart', null, () => socket.emit('host:start', null, (r) => !r.ok && toast(r.error, 'err')));
  };
  $('btnEdit').onclick = async () => {
    if (!await ZPP.ask('回到大厅会清除这一轮的成绩（建议先下载 Excel），确定吗？')) return;
    celebrate.stop();
    R = null;
    socket.emit('host:restart');
  };

  // 启动：若有上次的房间，自动回到房间
  show('home');
})();
