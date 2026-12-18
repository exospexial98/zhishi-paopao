/* 知识跑跑赛 - 学生端 */
(function () {
  'use strict';
  const { AVATARS, AV, avatarSVG, Sound, Celebrate, esc, fmtTime, toast, genId, OPT_LETTERS, OPT_COLORS } = ZPP;
  const $ = (id) => document.getElementById(id);
  const socket = io({ transports: ['websocket', 'polling'] });
  const celebrate = Celebrate($('fxCanvas'));

  let pid = localStorage.getItem('zpp_pid');
  if (!pid) {
    pid = genId();
    localStorage.setItem('zpp_pid', pid);
  }
  let session = JSON.parse(localStorage.getItem('zpp_player') || 'null'); // {code, name, avatar}
  const urlRoom = (new URLSearchParams(location.search).get('room') || '').replace(/\D/g, '').slice(0, 6);
  if (session && urlRoom && session.code !== urlRoom) session = null; // 扫了新房间的二维码

  let S = null; // 最新状态
  let curQ = null; // 正在显示的题目
  let pendingQ; // 答题后服务器给的下一题
  let inFeedback = false;
  let loadingQ = false;
  let answering = false;
  let view = '';
  let selAvatar = (session && session.avatar) || localStorage.getItem('zpp_avatar') || AVATARS[(Math.random() * AVATARS.length) | 0].id;
  let lastRound = null;

  function show(v) {
    if (view === v) return;
    view = v;
    for (const id of ['vJoin', 'vWait', 'vGame', 'vEnd']) $(id).classList.toggle('hidden', id !== v);
  }

  // ---------- 加入画面 ----------
  $('inCode').value = urlRoom || (session && session.code) || '';
  $('inName').value = (session && session.name) || localStorage.getItem('zpp_name') || '';
  function renderAvGrid() {
    $('avGrid').innerHTML = AVATARS.map(
      (a) => `<button class="av-opt ${a.id === selAvatar ? 'on' : ''}" data-av="${a.id}"><div class="av ${a.id === selAvatar ? 'dance' : ''}">${avatarSVG(a.id)}</div><span>${a.name}</span></button>`
    ).join('');
  }
  renderAvGrid();
  $('avGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-av]');
    if (!b) return;
    selAvatar = b.dataset.av;
    Sound.unlock();
    Sound.play('tap');
    renderAvGrid();
  });
  $('btnJoin').onclick = () => {
    Sound.unlock();
    const code = $('inCode').value.replace(/\D/g, '');
    const name = $('inName').value.trim();
    if (code.length !== 6) return toast('请输入 6 位房间号码', 'err');
    if (!name) return toast('请输入你的名字', 'err');
    localStorage.setItem('zpp_name', name);
    localStorage.setItem('zpp_avatar', selAvatar);
    join({ code, name, avatar: selAvatar }, true);
  };
  $('inName').addEventListener('keydown', (e) => e.key === 'Enter' && $('btnJoin').click());

  function join(sess, manual) {
    $('btnJoin').disabled = true;
    socket.emit('player:join', { ...sess, pid }, (res) => {
      $('btnJoin').disabled = false;
      if (!res.ok) {
        toast(res.error, 'err');
        if (!manual) {
          session = null;
          localStorage.removeItem('zpp_player');
        }
        show('vJoin');
        return;
      }
      const me = res.state.me;
      session = { code: res.state.code, name: me.name, avatar: me.avatar };
      localStorage.setItem('zpp_player', JSON.stringify(session));
      curQ = null;
      pendingQ = undefined;
      inFeedback = false;
      $('fb').classList.add('hidden');
      if (res.question) curQ = null;
      onState(res.state);
      if (res.question && ['running', 'paused'].includes(res.state.status)) renderQuestion(res.question);
      if (manual) toast('加入成功！', 'ok');
    });
  }

  // ---------- 连接 ----------
  socket.on('connect', () => {
    $('netbar').classList.add('hidden');
    if (session) join(session, false);
    else show('vJoin');
  });
  socket.on('disconnect', () => session && $('netbar').classList.remove('hidden'));
  socket.on('player:kicked', (msg) => {
    toast(msg || '你已被老师移出房间', 'err');
    session = null;
    localStorage.removeItem('zpp_player');
    S = null;
    $('fb').classList.add('hidden');
    show('vJoin');
  });
  socket.on('player:state', onState);

  $('btnLeave').onclick = () => {
    socket.emit('player:leave', null, () => {
      session = null;
      localStorage.removeItem('zpp_player');
      show('vJoin');
    });
  };
  function renderSoundBtn() {
    $('btnSound').textContent = Sound.muted ? '🔇' : '🔊';
  }
  $('btnSound').onclick = () => {
    Sound.setMuted(!Sound.muted);
    renderSoundBtn();
  };
  renderSoundBtn();

  // ---------- 状态 ----------
  function onState(st) {
    const prev = S;
    S = st;
    S._at = performance.now();
    if (lastRound !== null && st.round !== lastRound) {
      curQ = null;
      pendingQ = undefined;
    }
    lastRound = st.round;
    const me = st.me;
    const avHtml = avatarSVG(me.avatar);
    if (!prev || prev.me.avatar !== me.avatar) {
      for (const id of ['waitAv', 'gAv', 'meRunner', 'doneAv', 'endAv']) $(id).innerHTML = avHtml;
    }
    $('gName').textContent = me.name;
    $('waitName').textContent = me.name;
    $('waitCode').textContent = st.code;
    $('waitCount').textContent = st.playerCount;

    $('ovCount').classList.toggle('hidden', st.status !== 'countdown');
    $('ovPause').classList.toggle('hidden', st.status !== 'paused');

    if (st.status === 'lobby') {
      closeFeedback(true);
      curQ = null;
      show('vWait');
      return;
    }
    if (st.status === 'ended') {
      closeFeedback(true);
      showEnd(prev && prev.status !== 'ended');
      return;
    }
    show('vGame');
    updateStats();
    if (st.status === 'countdown') return;
    if (me.finished && !inFeedback) return showDone();
    if (!inFeedback && !loadingQ && !answering && st.qid && (!curQ || curQ.id !== st.qid)) fetchQuestion();
  }

  function updateStats() {
    const st = S;
    const me = st.me;
    $('sRank').textContent = st.rank ? `${st.rank}/${st.playerCount}` : '-';
    $('sCorrect').textContent = me.correct;
    $('sWrong').textContent = me.wrong;
    $('sTimeLbl').textContent = st.mode === 'time' ? '剩余时间' : `目标 ${st.goal} 题`;
    const r = $('meRunner');
    r.style.setProperty('--p', Math.min(1, me.correct / Math.max(1, st.goal)));
    r.classList.toggle('fire-aura', me.streak >= 3 && me.streak < 5);
    r.classList.toggle('rb-aura', me.streak >= 5);
  }

  function fetchQuestion() {
    loadingQ = true;
    socket.emit('player:question', null, (res) => {
      loadingQ = false;
      if (!res.ok) return;
      if (res.question) renderQuestion(res.question);
      else if (res.state && res.state.me.finished) showDone();
    });
  }

  function renderQuestion(q) {
    curQ = q;
    $('qArea').classList.remove('hidden');
    $('doneArea').classList.add('hidden');
    $('qNo').textContent = `第 ${q.num} 题 / 共 ${q.total} 题`;
    $('qText').textContent = q.text;
    $('qText').classList.toggle('hidden', !q.text);
    if (q.image) {
      $('qImg').src = q.image;
      $('qImg').classList.remove('hidden');
    } else $('qImg').classList.add('hidden');
    const tf = q.type === 'tf';
    $('opts').className = 'opts' + (q.options.length <= 2 ? ' n2' : '');
    $('opts').innerHTML = q.options
      .map((o, i) => {
        if (tf) {
          const ok = i === 0;
          return `<button class="opt tf" data-i="${i}" style="background:${ok ? '#3fc46b' : '#ff5a5f'}"><span class="ic">${ok ? '✔' : '✘'}</span>${esc(o)}</button>`;
        }
        return `<button class="opt" data-i="${i}" style="background:${OPT_COLORS[i]}"><span class="lt">${OPT_LETTERS[i]}</span><span>${esc(o)}</span></button>`;
      })
      .join('');
    // 题目只有 3 个选项时，最后一个占满一行
    if (!tf && q.options.length === 3) $('opts').lastElementChild.style.gridColumn = '1 / -1';
    window.scrollTo(0, 0);
  }

  $('opts').addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b || answering || !curQ || !S || S.status !== 'running') return;
    answering = true;
    Sound.play('tap');
    document.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
    b.style.transform = 'scale(.95)';
    const qid = curQ.id;
    const choice = +b.dataset.i;
    const timeout = setTimeout(() => {
      // 网络太慢：恢复按钮，让学生重试
      answering = false;
      document.querySelectorAll('.opt').forEach((x) => (x.disabled = false));
    }, 8000);
    socket.emit('player:answer', { qid, choice }, (res) => {
      clearTimeout(timeout);
      answering = false;
      if (!res.ok) {
        document.querySelectorAll('.opt').forEach((x) => (x.disabled = false));
        if (res.resync) {
          curQ = null;
          fetchQuestion();
        } else toast(res.error, 'err');
        return;
      }
      pendingQ = res.next;
      feedback(res);
    });
  });

  // ---------- 答题反馈 ----------
  let fbTimer = null;
  function feedback(res) {
    inFeedback = true;
    const me = S.me;
    const fb = $('fb');
    let html;
    if (res.correct) {
      let banner = '';
      if (res.streak >= 5) {
        banner = `<div class="streak-banner rainbow">🌈 太厉害了！连续答对 ${res.streak} 题！</div>`;
        Sound.play('rainbow');
        Sound.play('cheer', 1.6);
        celebrate.burst();
      } else if (res.streak >= 3) {
        banner = `<div class="streak-banner fire">🔥 连续答对 ${res.streak} 题！加速冲刺！</div>`;
        Sound.play('whoosh');
      } else Sound.play('correct');
      const praise = ['答对啦！', '真棒！', '好厉害！', '太聪明了！', '完全正确！'][(Math.random() * 5) | 0];
      html = `<div class="av running runacross ${res.streak >= 5 ? 'rb-aura' : res.streak >= 3 ? 'fire-aura' : ''}">${avatarSVG(me.avatar)}</div>
        <h2>🎉 ${praise}</h2><p>向前跑一步！🏃</p>${banner}`;
      fb.className = 'feedback ok';
      fb.innerHTML = html;
      fbTimer = setTimeout(closeFeedback, res.streak >= 3 ? 1900 : 1300);
    } else {
      Sound.play('wrong');
      const ans = curQ && curQ.type === 'tf' ? res.answerText : `${OPT_LETTERS[res.answer]}. ${res.answerText}`;
      html = `<div class="av idle">${avatarSVG(me.avatar)}</div><h2>😅 差一点点！</h2><p>没关系，原地休息一下～ 正确答案是：</p>
        <div class="ans">${esc(ans)}</div><button class="btn ghost big" id="fbNext">下一题 ➜</button>`;
      fb.className = 'feedback bad';
      fb.innerHTML = html;
      $('fbNext').onclick = closeFeedback;
      fbTimer = setTimeout(closeFeedback, 3500);
    }
    fb.classList.remove('hidden');
    if (res.correct) {
      const r = $('meRunner');
      r.classList.remove('idle');
      r.classList.add('running');
      setTimeout(() => {
        r.classList.remove('running');
        r.classList.add('idle');
      }, 1300);
    }
  }
  function closeFeedback(silent) {
    clearTimeout(fbTimer);
    const was = inFeedback;
    inFeedback = false;
    $('fb').classList.add('hidden');
    if (silent === true || !was || !S) return;
    if (S.status === 'ended' || S.status === 'lobby') return;
    if (S.me.finished || pendingQ === null) return showDone();
    if (pendingQ && (!S.qid || pendingQ.id === S.qid)) renderQuestion(pendingQ);
    else if (S.qid) fetchQuestion();
    pendingQ = undefined;
  }
  function showDone() {
    $('qArea').classList.add('hidden');
    $('doneArea').classList.remove('hidden');
    const reached = S.mode === 'target' && S.me.correct >= S.goal;
    $('doneTitle').textContent = reached ? '🏁 你到达终点了！' : '👏 你完成了全部题目！';
  }

  // ---------- 结束 ----------
  function showEnd(fresh) {
    show('vEnd');
    const me = S.me;
    $('endRank').textContent = S.rank ? `第 ${S.rank} 名` : '-';
    $('eCorrect').textContent = me.correct;
    $('eWrong').textContent = me.wrong;
    $('eAcc').textContent = me.answered ? Math.round((me.correct / me.answered) * 100) + '%' : '0%';
    const msgs = { 1: '🥇 冠军！你是最棒的！', 2: '🥈 亚军！非常厉害！', 3: '🥉 季军！表现很好！' };
    $('endMsg').textContent = msgs[S.rank] || (me.correct > 0 ? '💪 继续加油，下次跑得更远！' : '🌱 没关系，下次一定可以！');
    if (fresh) {
      if (S.rank <= 3) {
        celebrate.start(6000);
        Sound.play('fanfare');
      } else Sound.play('correct');
    }
  }

  // ---------- 计时 ----------
  let lastCount = 0;
  setInterval(() => {
    if (!S) return;
    const dt = performance.now() - S._at;
    if (S.status === 'countdown') {
      const n = Math.max(1, Math.ceil((S.countdownMs - dt) / 1000));
      if (n !== lastCount) {
        lastCount = n;
        $('ovCountNum').textContent = n;
        Sound.play('beep', false);
      }
      $('sTime').textContent = fmtTime(S.remainingMs);
      return;
    }
    if (lastCount) {
      lastCount = 0;
      if (S.status === 'running') Sound.play('beep', true);
    }
    const rem = S.status === 'running' ? S.remainingMs - dt : S.remainingMs;
    $('sTime').textContent = fmtTime(rem);
    $('sTime').classList.toggle('warn', rem <= 30000);
  }, 250);

  if (!session) show('vJoin');
})();
