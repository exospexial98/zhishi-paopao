'use strict';
/**
 * 知识跑跑赛 - 多人实时答题跑步比赛服务器
 * Node.js + Express + Socket.IO（WebSocket）
 * 数据保存在内存，并每隔几秒写入 data/rooms.json（服务器重启后比赛进度仍保留）
 */
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const ExcelJS = require('exceljs');
const { sampleQuestions } = require('./sample-questions');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'rooms.json');
const ROOM_TTL_MS = 1000 * 60 * 60 * 24; // 房间闲置 24 小时后自动清除
const MAX_PLAYERS = 100;
const COUNTDOWN_MS = 3600;
const AVATARS = ['bunny', 'bear', 'cat', 'dog', 'fox', 'frog', 'penguin', 'pig', 'panda', 'chick', 'dino', 'robot'];
const BOT_NAMES = ['小明', '小红', '小华', '小强', '小美', '小杰', '小玲', '小伟', '小婷', '小龙', '小芳', '小军', '小丽', '小东', '小雪', '小安', '小乐', '小宇', '小欣', '小凯'];

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e7, pingInterval: 10000, pingTimeout: 20000 });

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

/** @type {Map<string, any>} */
const rooms = new Map();
const playerSockets = new Map(); // `${code}:${pid}` -> socket.id
const botTimers = new Map();
let dirty = false;

const now = () => Date.now();
const uid = (n = 8) => crypto.randomBytes(n).toString('hex');
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function newCode() {
  let c;
  do c = String(Math.floor(100000 + Math.random() * 900000));
  while (rooms.has(c));
  return c;
}
function markDirty(room) {
  dirty = true;
  if (room) {
    room.updatedAt = now();
    room._bcast = true;
  }
}

// ---------- 比赛时钟 ----------
function elapsed(room) {
  return room.elapsedBefore + (room.status === 'running' ? now() - room.resumedAt : 0);
}
function goalOf(room) {
  const n = room.questions.length;
  if (room.settings.mode === 'target') return Math.max(1, Math.min(room.settings.target, n));
  return Math.max(1, n);
}
function limitMs(room) {
  return (room.settings.mode === 'time' ? room.settings.duration : room.settings.timeLimit) * 1000;
}
function remaining(room) {
  if (room.status === 'lobby' || room.status === 'countdown') return limitMs(room);
  return Math.max(0, limitMs(room) - elapsed(room));
}

// ---------- 题目 ----------
function sanitizeQuestions(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const q of list.slice(0, 300)) {
    if (!q || typeof q !== 'object') continue;
    const type = ['choice', 'tf', 'image'].includes(q.type) ? q.type : 'choice';
    let options, answer;
    if (type === 'tf') {
      const lab = Array.isArray(q.options) && q.options.length === 2 && q.options.every((o) => String(o ?? '').trim()) ? q.options.map((o) => String(o).trim().slice(0, 20)) : ['对', '错'];
      options = lab;
      answer = q.answer === 1 ? 1 : 0;
    } else {
      const raw = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      const kept = [];
      raw.forEach((o, i) => {
        const s = String(o ?? '').trim().slice(0, 120);
        if (s) kept.push({ s, i });
      });
      options = kept.map((k) => k.s);
      answer = Math.max(0, kept.findIndex((k) => k.i === q.answer));
    }
    const image = typeof q.image === 'string' && q.image.startsWith('data:image/') && q.image.length < 4e6 ? q.image : '';
    const text = String(q.text || '').trim().slice(0, 300);
    if ((!text && !image) || options.length < 2) continue;
    out.push({ id: typeof q.id === 'string' && q.id ? q.id.slice(0, 40) : uid(6), type, text, image, options, answer });
  }
  // 确保 id 唯一
  const seen = new Set();
  for (const q of out) {
    if (seen.has(q.id)) q.id = uid(6);
    seen.add(q.id);
  }
  return out;
}

// ---------- 学生 ----------
function resetPlayer(room, p) {
  Object.assign(p, {
    order: shuffle(room.questions.map((q) => q.id)), // 每位学生题目顺序随机
    pos: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    maxStreak: 0,
    lastCorrectMs: 0,
    finished: false,
    finishedMs: null,
    qStartMs: room.status === 'running' || room.status === 'paused' ? elapsed(room) : 0,
    answers: []
  });
}
function currentQ(room, p) {
  if (p.finished) return null;
  while (p.pos < p.order.length) {
    const q = room.questions.find((x) => x.id === p.order[p.pos]);
    if (q) return q;
    p.pos++;
  }
  return null;
}
function publicQ(room, p) {
  const q = currentQ(room, p);
  if (!q) return null;
  return { id: q.id, type: q.type, text: q.text, image: q.image, options: q.options, num: p.pos + 1, total: p.order.length };
}
function isConnected(room, p) {
  return p.isBot || playerSockets.has(room.code + ':' + p.id);
}
// 排名：答对题数多者优先；相同则用时（到达该题数的时间）较短者优先
function ranking(room) {
  return Object.values(room.players).sort(
    (a, b) => b.correct - a.correct || (a.correct ? a.lastCorrectMs - b.lastCorrectMs : 0) || a.joinedAt - b.joinedAt
  );
}

function submitAnswer(room, p, qid, choice) {
  if (room.status !== 'running') return { ok: false, error: room.status === 'paused' ? '老师暂停了比赛' : '比赛还没开始' };
  const q = currentQ(room, p);
  if (!q) return { ok: false, error: '你已经完成全部题目' };
  if (q.id !== qid) return { ok: false, error: '题目已更新', resync: true };
  const t = elapsed(room);
  const correct = Number(choice) === q.answer;
  p.answers.push({ qid, choice: Number(choice), correct, ms: Math.max(0, t - p.qStartMs) });
  p.pos++;
  p.qStartMs = t;
  if (correct) {
    p.correct++;
    p.streak++;
    p.maxStreak = Math.max(p.maxStreak, p.streak);
    p.lastCorrectMs = t;
  } else {
    p.wrong++;
    p.streak = 0;
  }
  if (room.settings.mode === 'target' && p.correct >= goalOf(room)) {
    p.finished = true;
    p.finishedMs = t;
  } else if (!currentQ(room, p)) {
    p.finished = true;
    p.finishedMs = t;
  }
  markDirty(room);
  const res = {
    ok: true,
    correct,
    answer: q.answer,
    answerText: q.options[q.answer],
    streak: p.streak,
    finished: p.finished,
    next: publicQ(room, p)
  };
  const ps = Object.values(room.players);
  if (ps.length && ps.every((x) => x.finished)) endGame(room, 'allFinished');
  return res;
}

// ---------- 比赛流程 ----------
function startGame(room) {
  if (!room.questions.length) return '请先添加题目';
  if (!Object.keys(room.players).length) return '还没有学生加入';
  if (!['lobby', 'ended'].includes(room.status)) return '比赛已经在进行中';
  room.round++;
  room.status = 'countdown';
  room.countdownEnd = now() + COUNTDOWN_MS;
  room.elapsedBefore = 0;
  room.resumedAt = 0;
  room.endReason = null;
  room.results = null;
  for (const p of Object.values(room.players)) resetPlayer(room, p);
  markDirty(room);
  return null;
}
function beginRunning(room) {
  room.status = 'running';
  room.resumedAt = now();
  room.elapsedBefore = 0;
  for (const p of Object.values(room.players)) p.qStartMs = 0;
  markDirty(room);
  scheduleBots(room);
}
function pauseGame(room) {
  if (room.status !== 'running') return;
  room.elapsedBefore = elapsed(room);
  room.status = 'paused';
  markDirty(room);
}
function resumeGame(room) {
  if (room.status !== 'paused') return;
  room.status = 'running';
  room.resumedAt = now();
  markDirty(room);
  scheduleBots(room);
}
function endGame(room, reason) {
  if (!['running', 'paused', 'countdown'].includes(room.status)) return;
  room.elapsedBefore = room.status === 'countdown' ? 0 : elapsed(room);
  room.status = 'ended';
  room.endReason = reason || 'host';
  room.results = computeResults(room);
  markDirty(room);
  broadcast(room);
  io.to('host:' + room.code).emit('host:results', room.results);
}
function restartGame(room) {
  room.status = 'lobby';
  room.elapsedBefore = 0;
  room.endReason = null;
  room.results = null;
  for (const p of Object.values(room.players)) resetPlayer(room, p);
  markDirty(room);
}

function computeResults(room) {
  const rank = ranking(room).map((p, i) => ({
    rank: i + 1,
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    isBot: !!p.isBot,
    correct: p.correct,
    wrong: p.wrong,
    answered: p.correct + p.wrong,
    accuracy: p.correct + p.wrong ? Math.round((p.correct * 1000) / (p.correct + p.wrong)) / 10 : 0,
    timeMs: p.correct ? p.lastCorrectMs : null,
    maxStreak: p.maxStreak,
    finished: p.finished
  }));
  const byId = {};
  room.questions.forEach((q, i) => {
    byId[q.id] = {
      num: i + 1,
      id: q.id,
      type: q.type,
      text: q.text,
      hasImage: !!q.image,
      image: q.image,
      options: q.options,
      answer: q.answer,
      attempts: 0,
      correct: 0,
      dist: q.options.map(() => 0),
      wrongNames: [],
      totalMs: 0
    };
  });
  const details = [];
  for (const p of Object.values(room.players)) {
    for (const a of p.answers) {
      const s = byId[a.qid];
      if (!s) continue;
      s.attempts++;
      s.totalMs += a.ms;
      if (a.correct) s.correct++;
      else s.wrongNames.push(p.name);
      if (s.dist[a.choice] !== undefined) s.dist[a.choice]++;
      details.push({ name: p.name, num: s.num, text: s.text, choice: s.options[a.choice] ?? '', answer: s.options[s.answer], correct: a.correct, ms: a.ms });
    }
  }
  const questions = Object.values(byId).map((s) => ({
    ...s,
    rate: s.attempts ? Math.round((s.correct * 1000) / s.attempts) / 10 : 0,
    avgMs: s.attempts ? Math.round(s.totalMs / s.attempts) : 0
  }));
  return { code: room.code, round: room.round, mode: room.settings.mode, goal: goalOf(room), elapsedMs: room.elapsedBefore, endReason: room.endReason, rank, questions, details, finishedAt: now() };
}

// ---------- 状态推送 ----------
function hostState(room) {
  const rankIdx = {};
  ranking(room).forEach((p, i) => (rankIdx[p.id] = i + 1));
  return {
    code: room.code,
    status: room.status,
    settings: room.settings,
    goal: goalOf(room),
    round: room.round,
    questionCount: room.questions.length,
    remainingMs: remaining(room),
    elapsedMs: elapsed(room),
    countdownMs: room.status === 'countdown' ? Math.max(0, room.countdownEnd - now()) : 0,
    endReason: room.endReason,
    players: Object.values(room.players)
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        isBot: !!p.isBot,
        connected: isConnected(room, p),
        correct: p.correct,
        wrong: p.wrong,
        streak: p.streak,
        finished: p.finished,
        rank: rankIdx[p.id]
      }))
  };
}
function playerState(room, p, rankIdx) {
  if (!rankIdx) {
    rankIdx = {};
    ranking(room).forEach((x, i) => (rankIdx[x.id] = i + 1));
  }
  const q = currentQ(room, p);
  return {
    code: room.code,
    status: room.status,
    mode: room.settings.mode,
    goal: goalOf(room),
    round: room.round,
    remainingMs: remaining(room),
    countdownMs: room.status === 'countdown' ? Math.max(0, room.countdownEnd - now()) : 0,
    rank: rankIdx[p.id],
    playerCount: Object.keys(room.players).length,
    qid: q ? q.id : null,
    me: { id: p.id, name: p.name, avatar: p.avatar, correct: p.correct, wrong: p.wrong, streak: p.streak, maxStreak: p.maxStreak, finished: p.finished, answered: p.correct + p.wrong, total: p.order.length }
  };
}
function broadcast(room) {
  room._bcast = false;
  room._lastB = now();
  io.to('host:' + room.code).emit('host:state', hostState(room));
  const rankIdx = {};
  ranking(room).forEach((x, i) => (rankIdx[x.id] = i + 1));
  for (const p of Object.values(room.players)) {
    if (p.isBot) continue;
    const sid = playerSockets.get(room.code + ':' + p.id);
    if (sid) io.to(sid).emit('player:state', playerState(room, p, rankIdx));
  }
}

// ---------- 测试机器人（方便老师测试 40 人画面） ----------
function scheduleBots(room) {
  for (const p of Object.values(room.players)) if (p.isBot) scheduleBot(room.code, p.id);
}
function scheduleBot(code, pid) {
  const key = code + ':' + pid;
  if (botTimers.has(key)) return;
  const delay = 1800 + Math.random() * 5000;
  botTimers.set(
    key,
    setTimeout(() => {
      botTimers.delete(key);
      const room = rooms.get(code);
      const p = room && room.players[pid];
      if (!p || p.finished) return;
      if (room.status === 'running') {
        const q = currentQ(room, p);
        if (q) {
          const skill = p.skill || 0.7;
          let choice = q.answer;
          if (Math.random() > skill) choice = (q.answer + 1 + Math.floor(Math.random() * (q.options.length - 1))) % q.options.length;
          submitAnswer(room, p, q.id, choice);
        }
      }
      if (['running', 'paused'].includes(room.status) && !p.finished) scheduleBot(code, pid);
    }, delay)
  );
}

// ---------- 持久化（简易 JSON 数据库） ----------
function saveNow() {
  if (!dirty) return;
  dirty = false;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const data = [...rooms.values()].map((r) => {
      const { _bcast, _lastB, ...rest } = r;
      return rest;
    });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) {
    console.error('保存数据失败：', e.message);
  }
}
function load() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const r of data) {
      if (now() - r.updatedAt > ROOM_TTL_MS) continue;
      // 服务器重启期间不计时：暂停进行中的比赛，由老师按“继续”
      if (r.status === 'running') {
        r.elapsedBefore = r.elapsedBefore + Math.max(0, (r.savedAt || r.updatedAt) - r.resumedAt);
        r.status = 'paused';
      }
      if (r.status === 'countdown') r.status = 'lobby';
      rooms.set(r.code, r);
    }
    console.log(`已载入 ${rooms.size} 个房间`);
  } catch (e) {
    console.error('载入数据失败：', e.message);
  }
}

// ---------- 定时器 ----------
setInterval(() => {
  const t = now();
  for (const room of rooms.values()) {
    if (room.status === 'countdown' && t >= room.countdownEnd) beginRunning(room);
    if (room.status === 'running') {
      room.savedAt = t;
      if (elapsed(room) >= limitMs(room)) {
        endGame(room, 'timeup');
        continue;
      }
    }
    const live = ['running', 'countdown', 'paused'].includes(room.status);
    if (room._bcast || (live && t - (room._lastB || 0) >= 1000)) broadcast(room);
  }
}, 200);
setInterval(() => {
  if ([...rooms.values()].some((r) => r.status === 'running')) dirty = true;
  saveNow();
}, 3000);
setInterval(() => {
  for (const [code, r] of rooms) if (now() - r.updatedAt > ROOM_TTL_MS) rooms.delete(code);
}, 1000 * 60 * 30);

// ---------- Socket.IO 事件 ----------
io.on('connection', (socket) => {
  const ack = (fn, v) => typeof fn === 'function' && fn(v);
  function hostRoom() {
    const d = socket.data || {};
    if (d.role !== 'host') return null;
    return rooms.get(d.code) || null;
  }
  function attachHost(room) {
    socket.data = { role: 'host', code: room.code };
    socket.join('host:' + room.code);
    socket.emit('host:questions', room.questions);
    socket.emit('host:state', hostState(room));
    if (room.status === 'ended' && room.results) socket.emit('host:results', room.results);
  }

  // ===== 老师 =====
  socket.on('host:create', (data, fn) => {
    const code = newCode();
    const qs = sanitizeQuestions(data && Array.isArray(data.questions) && data.questions.length ? data.questions : sampleQuestions);
    const room = {
      code,
      hostToken: uid(16),
      createdAt: now(),
      updatedAt: now(),
      questions: qs,
      settings: { mode: 'time', duration: 300, target: Math.min(10, qs.length || 10), timeLimit: 600 },
      status: 'lobby',
      elapsedBefore: 0,
      resumedAt: 0,
      countdownEnd: 0,
      round: 0,
      players: {},
      results: null,
      endReason: null
    };
    rooms.set(code, room);
    markDirty(room);
    attachHost(room);
    ack(fn, { ok: true, code, token: room.hostToken });
  });

  socket.on('host:rejoin', (d, fn) => {
    const room = d && rooms.get(String(d.code));
    if (!room || room.hostToken !== d.token) return ack(fn, { ok: false, error: '房间不存在或已过期' });
    attachHost(room);
    ack(fn, { ok: true, code: room.code });
  });

  socket.on('host:questions', (list, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false, error: '请重新进入房间' });
    if (!['lobby', 'ended'].includes(room.status)) return ack(fn, { ok: false, error: '比赛进行中不能修改题目' });
    room.questions = sanitizeQuestions(list);
    if (room.settings.target > room.questions.length) room.settings.target = Math.max(1, room.questions.length);
    markDirty(room);
    io.to('host:' + room.code).emit('host:questions', room.questions);
    ack(fn, { ok: true, count: room.questions.length });
  });

  socket.on('host:settings', (s, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false, error: '请重新进入房间' });
    if (!['lobby', 'ended'].includes(room.status)) return ack(fn, { ok: false, error: '比赛进行中不能修改设定' });
    const clamp = (v, a, b, d) => (Number.isFinite(Number(v)) ? Math.min(b, Math.max(a, Math.round(Number(v)))) : d);
    const cur = room.settings;
    room.settings = {
      mode: s && s.mode === 'target' ? 'target' : 'time',
      duration: clamp(s && s.duration, 30, 3600, cur.duration),
      target: clamp(s && s.target, 1, Math.max(1, room.questions.length), cur.target),
      timeLimit: clamp(s && s.timeLimit, 60, 3600, cur.timeLimit)
    };
    markDirty(room);
    ack(fn, { ok: true, settings: room.settings });
  });

  socket.on('host:start', (_, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false, error: '请重新进入房间' });
    const err = startGame(room);
    ack(fn, err ? { ok: false, error: err } : { ok: true });
  });
  socket.on('host:pause', (_, fn) => {
    const room = hostRoom();
    if (room) pauseGame(room);
    ack(fn, { ok: !!room });
  });
  socket.on('host:resume', (_, fn) => {
    const room = hostRoom();
    if (room) resumeGame(room);
    ack(fn, { ok: !!room });
  });
  socket.on('host:end', (_, fn) => {
    const room = hostRoom();
    if (room) endGame(room, 'host');
    ack(fn, { ok: !!room });
  });
  socket.on('host:restart', (_, fn) => {
    const room = hostRoom();
    if (room) restartGame(room);
    ack(fn, { ok: !!room });
  });
  socket.on('host:kick', (pid, fn) => {
    const room = hostRoom();
    if (!room || !room.players[pid]) return ack(fn, { ok: false });
    const key = room.code + ':' + pid;
    const sid = playerSockets.get(key);
    if (sid) io.to(sid).emit('player:kicked');
    playerSockets.delete(key);
    delete room.players[pid];
    markDirty(room);
    ack(fn, { ok: true });
  });
  socket.on('host:addBots', (n, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false });
    n = Math.max(1, Math.min(40, Number(n) || 10));
    let added = 0;
    for (let i = 0; i < n && Object.keys(room.players).length < MAX_PLAYERS; i++) {
      const pid = 'bot_' + uid(4);
      let base = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
      let name = '🤖' + base;
      let k = 2;
      const names = new Set(Object.values(room.players).map((p) => p.name));
      while (names.has(name)) name = '🤖' + base + k++;
      const p = { id: pid, name, avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)], isBot: true, skill: 0.55 + Math.random() * 0.4, joinedAt: now() + i };
      resetPlayer(room, p);
      room.players[pid] = p;
      added++;
    }
    markDirty(room);
    if (room.status === 'running') scheduleBots(room);
    ack(fn, { ok: true, added });
  });
  socket.on('host:removeBots', (_, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false });
    for (const [pid, p] of Object.entries(room.players)) if (p.isBot) delete room.players[pid];
    markDirty(room);
    ack(fn, { ok: true });
  });
  socket.on('host:closeRoom', (_, fn) => {
    const room = hostRoom();
    if (!room) return ack(fn, { ok: false });
    for (const p of Object.values(room.players)) {
      const sid = playerSockets.get(room.code + ':' + p.id);
      if (sid) io.to(sid).emit('player:kicked', '老师已关闭房间');
      playerSockets.delete(room.code + ':' + p.id);
    }
    rooms.delete(room.code);
    dirty = true;
    ack(fn, { ok: true });
  });

  // ===== 学生 =====
  socket.on('player:join', (d, fn) => {
    d = d || {};
    const room = rooms.get(String(d.code || '').trim());
    if (!room) return ack(fn, { ok: false, error: '找不到这个房间，请检查房间号码' });
    const pid = typeof d.pid === 'string' && d.pid.length >= 6 ? d.pid.slice(0, 40) : uid(8);
    let p = room.players[pid];
    if (!p) {
      const name = String(d.name || '').trim().replace(/\s+/g, ' ').slice(0, 10);
      if (!name) return ack(fn, { ok: false, error: '请输入你的名字' });
      if (Object.values(room.players).some((x) => x.name.toLowerCase() === name.toLowerCase()))
        return ack(fn, { ok: false, error: '这个名字已经有同学用了，请换一个名字' });
      if (Object.keys(room.players).length >= MAX_PLAYERS) return ack(fn, { ok: false, error: '房间人数已满' });
      p = { id: pid, name, avatar: AVATARS.includes(d.avatar) ? d.avatar : AVATARS[0], isBot: false, joinedAt: now() };
      resetPlayer(room, p);
      room.players[pid] = p;
    } else if (d.avatar && AVATARS.includes(d.avatar) && room.status === 'lobby') {
      p.avatar = d.avatar;
    }
    const key = room.code + ':' + pid;
    const old = playerSockets.get(key);
    if (old && old !== socket.id) io.to(old).emit('player:kicked', '你在另一个设备上进入了游戏');
    playerSockets.set(key, socket.id);
    socket.data = { role: 'player', code: room.code, pid };
    socket.join('room:' + room.code);
    markDirty(room);
    ack(fn, { ok: true, pid, state: playerState(room, p), question: publicQ(room, p) });
  });

  function playerCtx() {
    const d = socket.data || {};
    if (d.role !== 'player') return {};
    const room = rooms.get(d.code);
    const p = room && room.players[d.pid];
    if (!p || playerSockets.get(d.code + ':' + d.pid) !== socket.id) return {};
    return { room, p };
  }
  socket.on('player:answer', (d, fn) => {
    const { room, p } = playerCtx();
    if (!room) return ack(fn, { ok: false, error: '连接已断开，正在重新连接', resync: true });
    ack(fn, submitAnswer(room, p, d && d.qid, d && d.choice));
  });
  socket.on('player:question', (_, fn) => {
    const { room, p } = playerCtx();
    if (!room) return ack(fn, { ok: false });
    ack(fn, { ok: true, question: publicQ(room, p), state: playerState(room, p) });
  });
  socket.on('player:leave', (_, fn) => {
    const { room, p } = playerCtx();
    if (room) {
      playerSockets.delete(room.code + ':' + p.id);
      if (room.status === 'lobby') delete room.players[p.id];
      markDirty(room);
    }
    socket.data = {};
    ack(fn, { ok: true });
  });

  socket.on('disconnect', () => {
    const d = socket.data || {};
    if (d.role === 'player') {
      const key = d.code + ':' + d.pid;
      if (playerSockets.get(key) === socket.id) playerSockets.delete(key);
      const room = rooms.get(d.code);
      if (room) room._bcast = true;
    }
  });
});

// ---------- HTTP 接口 ----------
function lanIPs() {
  const list = [];
  for (const ifs of Object.values(os.networkInterfaces()))
    for (const i of ifs || []) if (i.family === 'IPv4' && !i.internal) list.push(i.address);
  // 优先常见的家庭/学校网段
  return list.sort((a, b) => (/^(192\.168|10\.)/.test(b) ? 1 : 0) - (/^(192\.168|10\.)/.test(a) ? 1 : 0));
}
app.get('/api/info', (req, res) => res.json({ lan: lanIPs(), port: PORT, publicUrl: PUBLIC_URL }));
app.get('/api/sample-questions', (req, res) => res.json(sampleQuestions));
app.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '').slice(0, 500);
  if (!text) return res.status(400).end();
  try {
    const buf = await QRCode.toBuffer(text, { width: 480, margin: 1, color: { dark: '#2b1d0e', light: '#ffffff' } });
    res.type('png').set('Cache-Control', 'public, max-age=3600').send(buf);
  } catch (e) {
    res.status(500).end();
  }
});
app.get('/healthz', (req, res) => res.json({ ok: true, rooms: rooms.size }));

app.get('/api/report/:code', async (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room || room.hostToken !== req.query.token) return res.status(403).send('没有权限或房间不存在');
  const r = room.results || computeResults(room);
  const wb = new ExcelJS.Workbook();
  wb.creator = '知识跑跑赛';
  const head = (ws) => {
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF8A3D' } };
    ws.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 22;
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  };
  const ws1 = wb.addWorksheet('成绩排名');
  ws1.columns = [
    { header: '排名', key: 'rank', width: 8 },
    { header: '姓名', key: 'name', width: 16 },
    { header: '答对题数', key: 'correct', width: 11 },
    { header: '答错题数', key: 'wrong', width: 11 },
    { header: '作答题数', key: 'answered', width: 11 },
    { header: '正确率(%)', key: 'accuracy', width: 11 },
    { header: '用时(秒)', key: 'time', width: 11 },
    { header: '最高连对', key: 'maxStreak', width: 11 },
    { header: '是否到达终点', key: 'finished', width: 14 }
  ];
  head(ws1);
  r.rank.forEach((p) =>
    ws1.addRow({ ...p, time: p.timeMs == null ? '-' : Math.round(p.timeMs / 100) / 10, finished: p.finished ? '是' : '否' })
  );
  [2, 3, 4].forEach((rowNo, i) => {
    const row = ws1.getRow(rowNo);
    if (row.getCell(1).value) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ['FFFFE58A', 'FFE5E7EB', 'FFF6C9A0'][i] } };
  });

  const ws2 = wb.addWorksheet('题目分析');
  ws2.columns = [
    { header: '题号', key: 'num', width: 7 },
    { header: '题型', key: 'type', width: 9 },
    { header: '题目', key: 'text', width: 40 },
    { header: '正确答案', key: 'ans', width: 16 },
    { header: '作答人次', key: 'attempts', width: 10 },
    { header: '答对人次', key: 'correct', width: 10 },
    { header: '正确率(%)', key: 'rate', width: 11 },
    { header: '平均用时(秒)', key: 'avg', width: 13 },
    { header: '选项分布', key: 'dist', width: 40 },
    { header: '答错的学生', key: 'wrongNames', width: 40 }
  ];
  head(ws2);
  const typeName = { choice: '选择题', tf: '判断题', image: '图片题' };
  const L = 'ABCD';
  r.questions.forEach((q) =>
    ws2.addRow({
      num: q.num,
      type: typeName[q.type],
      text: q.text + (q.hasImage ? '（附图）' : ''),
      ans: (q.type === 'tf' ? '' : L[q.answer] + '. ') + q.options[q.answer],
      attempts: q.attempts,
      correct: q.correct,
      rate: q.rate,
      avg: Math.round(q.avgMs / 100) / 10,
      dist: q.options.map((o, i) => `${q.type === 'tf' ? '' : L[i] + '.'}${o}: ${q.dist[i]}`).join('  '),
      wrongNames: q.wrongNames.join('、')
    })
  );

  const ws3 = wb.addWorksheet('答题明细');
  ws3.columns = [
    { header: '学生', key: 'name', width: 16 },
    { header: '题号', key: 'num', width: 7 },
    { header: '题目', key: 'text', width: 40 },
    { header: '学生答案', key: 'choice', width: 16 },
    { header: '正确答案', key: 'answer', width: 16 },
    { header: '结果', key: 'res', width: 8 },
    { header: '用时(秒)', key: 'sec', width: 10 }
  ];
  head(ws3);
  r.details.forEach((x) => ws3.addRow({ ...x, res: x.correct ? '✔ 对' : '✘ 错', sec: Math.round(x.ms / 100) / 10 }));

  const fname = `知识跑跑赛成绩_${room.code}_第${room.round || 1}轮.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(fname)}`);
  await wb.xlsx.write(res);
  res.end();
});

load();
server.listen(PORT, () => {
  console.log('==============================================');
  console.log('  🏃 知识跑跑赛 已启动');
  console.log(`  老师在本机打开：http://localhost:${PORT}/host.html`);
  for (const ip of lanIPs()) console.log(`  同一 WiFi 的学生打开：http://${ip}:${PORT}`);
  if (PUBLIC_URL) console.log(`  公开网址：${PUBLIC_URL}`);
  console.log('==============================================');
});
process.on('SIGINT', () => { dirty = true; saveNow(); process.exit(0); });
process.on('SIGTERM', () => { dirty = true; saveNow(); process.exit(0); });
