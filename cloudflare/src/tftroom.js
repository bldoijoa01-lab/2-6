// 수강신청 체스 — 방/라운드 진행 (서버 측). Durable Object(메모리)에서 쓰고, Node 테스트에서도 그대로 import 가능.
// 각 클라이언트가 자기 전투를 같은 시드·같은 보드로 돌려 결과를 보고하고, 서버는 라운드 타이머·상대 배정·체력만 관리한다.
export const ROUNDS = 33;   // 1스테이지 3판(몬스터) + 5스테이지×6판 (x-7 은 몬스터)
const stageOf = (r) => (r < 3 ? { sem: 0, k: r } : { sem: 1 + Math.floor((r - 3) / 6), k: (r - 3) % 6 });
const isCarRound = (r) => { const s = stageOf(r); return s.sem >= 1 && s.k === 3; };   // 롤체처럼 스테이지마다 4번째 판(x-4)에 둥글게 둥글게
const isPve = (r) => { const s = stageOf(r); return s.sem === 0 || s.k === 5; };
const PREP_FIRST = 30000, PREP = 40000, FIGHT = 60000, GRACE = 2500, FGRACE = 5000, IDLE = 28000;

function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const prepMs = (r, room) => { const ps = room && room.prepSec; if (ps) return (r < 3 ? Math.max(15, ps - 10) : ps) * 1000; return r < 3 ? PREP_FIRST : PREP; };

function cleanBench(b) {
  if (!Array.isArray(b)) return [];
  return b.slice(0, 9).map((u) => ({ name: String(u && u.name || '').slice(0, 20), star: Math.max(1, Math.min(3, Number(u && u.star) | 0 || 1)) })).filter((u) => u.name);
}
const AG_CAP = { atk: 1.5, hp: 1.5, aspd: 1, crit: 0.8, cd: 2, ls: 0.6, skill: 2, shield: 1500, def: 150 };
function cleanAg(a) {
  const o = {};
  for (const k of Object.keys(AG_CAP)) o[k] = Math.max(0, Math.min(AG_CAP[k], Number(a && a[k]) || 0));
  return o;
}
function cleanBoard(b) {
  if (!Array.isArray(b)) return [];
  return b.slice(0, 9).map((u) => ({
    name: String(u && u.name || '').slice(0, 20), star: Math.max(1, Math.min(3, Number(u && u.star) | 0 || 1)),
    items: Array.isArray(u && u.items) ? u.items.slice(0, 3).map((x) => String(x).slice(0, 16)) : [],
    r: Math.max(0, Math.min(3, Number(u && u.r) | 0)), c: Math.max(0, Math.min(6, Number(u && u.c) | 0)),
    ag: cleanAg(u && u.ag),
  })).filter((u) => u.name);
}
// 공용 챔피언 풀(롤체 방식): room.taken[이름] = 풀에서 빠진 장수, p.hold[이름] = 내가 들고 있는 장수 (탈락·퇴장 시 풀로 반환)
function releaseHold(room, p) {
  if (!p || !p.hold) return;
  room.taken = room.taken || {};
  for (const [k, n] of Object.entries(p.hold)) { room.taken[k] = Math.max(0, (room.taken[k] || 0) - n); if (!room.taken[k]) delete room.taken[k]; }
  p.hold = {};
}
// ---- 둥글게 둥글게 (실시간 캐러셀): 모두 같은 무대에서 동시에 달린다. 좌표는 무대 단위좌표(타원 반지름=1) ----
const CAR_HOLD = 7000, CAR_RUN = 14000, CAR_TAIL = 3000, CAR_ROT = 0.5, CAR_RING = 0.5, CAR_SPAWN = 1.12, CAR_SPEED = 0.62, CAR_CLAIM = 0.2;
function carSpawn(car, i) { const a = Math.PI / 2 + i / car.N * 2 * Math.PI; return { x: Math.cos(a) * CAR_SPAWN, y: Math.sin(a) * CAR_SPAWN }; }
function carChamp(car, i, t) { const a = i / car.N * 2 * Math.PI + (t - car.t0) / 1000 * CAR_ROT - Math.PI / 2; return { x: Math.cos(a) * CAR_RING, y: Math.sin(a) * CAR_RING }; }
function carInit(room, now) {
  const al = room.players.filter((p) => p.alive), N = Math.max(2, Math.min(20, al.length));
  room.car = { t0: now, goAt: now + CAR_HOLD, endAt: now + CAR_HOLD + CAR_RUN, N, by: new Array(N).fill(0), order: al.map((p) => p.n), pos: {}, done: false, rd: room.round | 0 };
  al.forEach((p, i) => { const sp = carSpawn(room.car, i); room.car.pos[p.n] = { x: sp.x, y: sp.y, tx: null, ty: null, got: -1, t: now }; });
}
function carFinish(room) {   // 끝났는데 못 고른 사람은 남은 챔피언 중에서 자동 배정
  const car = room.car; if (!car || car.done) return; car.done = true;
  const free = []; car.by.forEach((n, i) => { if (!n) free.push(i); });
  car.order.forEach((n) => { const cp = car.pos[n]; if (cp && cp.got < 0 && free.length) { const i = free.shift(); car.by[i] = n; cp.got = i; } });
}
function carView(room, now) {
  const car = room.car; if (!car) return null;
  if (!car.done && (now >= car.endAt || car.order.every((n) => car.pos[n] && car.pos[n].got >= 0))) carFinish(room);
  return { t0: car.t0, goAt: car.goAt, endAt: car.endAt, now, N: car.N, by: car.by, done: car.done, order: car.order, rot: CAR_ROT, speed: CAR_SPEED,
    players: car.order.map((n) => { const cp = car.pos[n] || {}, pl = room.players.find((x) => x.n === n); return { n, name: pl ? pl.name : '?', x: cp.x, y: cp.y, tx: cp.tx, ty: cp.ty, got: cp.got, on: now - (cp.t || 0) < 2500 }; }) };
}
function alive(room) { return room.players.filter((p) => p.alive); }
function idle(p, now) { return now - p.seen > IDLE; }

function startPrep(room, now) {
  room.phase = 'prep'; room.phaseEnd = now + prepMs(room.round, room); room.pairs = {}; room.ghost = {}; room.res = {};
  room.players.forEach((p) => { p.ready = false; });
}
function startFight(room, now) {
  room.phase = 'fight'; room.phaseEnd = now + FIGHT; room.res = {}; room.pairs = {}; room.ghost = {};
  room.boards = {}; room.players.forEach((p) => { room.boards[p.n] = p.board || []; });
  const al = alive(room);
  if (!isPve(room.round) && al.length >= 2) {   // 몬스터 라운드는 전원 AI전, 나머지는 실제 대전
    const rnd = mulberry(room.seed * 131 + room.round * 977);
    const ns = al.map((p) => p.n).sort((a, b) => a - b);
    room.hist = room.hist || {};
    // 최근에 붙은 상대와는 되도록 안 만나게: 여러 번 섞어 보고 '재대결 점수'가 가장 낮은 조합을 고른다 (시드 고정이라 결정적)
    const cost = (a, b) => { const h = room.hist[a] || []; let c = 0; h.forEach((o, i) => { if (o === b) c += (h.length - i <= 2 ? 100 : h.length - i <= 4 ? 25 : 4); }); return c; };
    const oddCost = (n) => ((room.odd || {})[n] | 0) * 30;
    let best = null, bestC = Infinity;
    for (let t = 0; t < 300; t++) {
      const list = ns.slice();
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      let c = 0; for (let i = 0; i + 1 < list.length; i += 2) c += cost(list[i], list[i + 1]) + cost(list[i + 1], list[i]);
      if (list.length % 2) { const odd = list[list.length - 1]; c += oddCost(odd); c += Math.min.apply(null, list.slice(0, -1).map((o) => cost(odd, o))) ; }
      if (c < bestC) { bestC = c; best = list; if (c === 0) break; }
    }
    const list = best;
    for (let i = 0; i + 1 < list.length; i += 2) { room.pairs[list[i]] = list[i + 1]; room.pairs[list[i + 1]] = list[i]; }
    if (list.length % 2) {
      const odd = list[list.length - 1], others = list.slice(0, -1); let other = others[0], oc = Infinity;
      others.forEach((o) => { const c = cost(odd, o) + rnd(); if (c < oc) { oc = c; other = o; } });
      room.pairs[odd] = other; room.ghost[odd] = true; room.odd = room.odd || {}; room.odd[odd] = (room.odd[odd] | 0) + 1;
    }
  } else al.forEach((p) => { room.pairs[p.n] = 0; });
}
function resolve(room, now) {
  const sem = stageOf(room.round).sem, last = [];
  alive(room).forEach((p) => {
    const r = room.res[p.n] || { won: false, surv: 3 };
    p.hp = Math.max(0, p.hp - Math.max(0, Math.min(36, r.pen | 0)));
    if (!r.won) { p.hp = Math.max(0, p.hp - ((sem < 2 ? 4 : 7) + Math.max(0, Math.min(9, r.surv | 0)) * (sem < 2 ? 2 : 3))); }
    p.streak = r.won ? Math.max(1, (p.streak || 0) + 1) : Math.min(-1, (p.streak || 0) - 1);
    if (r.won) {
      p.wins = (p.wins | 0) + 1; p.ms = Math.max(p.ms | 0, p.streak);
      if (room.pairs[p.n]) { room.h2h = room.h2h || {}; const hk = p.n + ':' + room.pairs[p.n]; room.h2h[hk] = (room.h2h[hk] || 0) + 1; }
    }
    last.push({ n: p.n, name: p.name, opp: room.pairs[p.n] || 0, won: !!r.won, hp: p.hp });
    if (room.pairs[p.n]) { room.hist = room.hist || {}; (room.hist[p.n] = room.hist[p.n] || []).push(room.pairs[p.n]); if (room.hist[p.n].length > 12) room.hist[p.n].shift(); }
    if (p.hp <= 0) { p.alive = false; p.out = ++room.outSeq; releaseHold(room, p); }
  });
  room.last = last;
  if (alive(room).length <= 1 || room.round >= ROUNDS - 1) { room.status = 'over'; room.phase = 'over'; room.overAt = now; return; }
  room.round++; startPrep(room, now);
  if (isCarRound(room.round) && alive(room).length >= 2) { carInit(room, now); room.phaseEnd += CAR_HOLD + CAR_RUN + CAR_TAIL; }   // 중간 캐러셀: 준비 시간을 그만큼 늘림
}
function advance(room, now) {
  if (room.status !== 'playing') return;
  for (let guard = 0; guard < 3; guard++) {
    const al = alive(room);
    if (room.phase === 'prep') {
      const all = al.every((p) => p.ready || idle(p, now));
      if (all || now >= room.phaseEnd + GRACE) startFight(room, now); else return;
    } else if (room.phase === 'fight') {
      const all = al.every((p) => room.res[p.n] || idle(p, now));
      if (all || now >= room.phaseEnd + FGRACE) resolve(room, now); else return;
    } else return;
  }
}
function standings(room) {
  return room.players.slice().sort((a, b) => (b.alive - a.alive) || (b.hp - a.hp) || ((b.out || 0) - (a.out || 0)))
    .map((p, i) => ({ rank: i + 1, n: p.n, name: p.name, hp: p.hp, alive: p.alive, wins: p.wins | 0, ms: p.ms | 0, ft: p.ft | 0, cm: p.cm | 0 }));
}
function view(room, me, now) {
  const mine = room.players.find((p) => p.n === me.n), v = {
    code: room.code, title: room.title || '', max: room.max || 12, prepSec: room.prepSec || 40, pub: room.pub !== false, secret: !!room.secret, seed: room.seed, host: room.host, status: room.status, round: room.round, phase: room.phase, phaseEnd: room.phaseEnd, now,
    players: room.players.map((p) => ({ n: p.n, name: p.name, hp: p.hp, alive: p.alive, ready: p.ready, lg: p.legend | 0, st: p.streak | 0, em: p.emote && now - p.emote.t < 4500 ? p.emote.k : -1, x: p.px, z: p.pz })),
    visitors: room.players.filter((x) => x.n !== me.n && x.peek && x.peek.n === me.n && now - x.peek.t < 4000).map((x) => ({ n: x.n, name: x.name, lg: x.legend | 0 })),
    fw: room.phase === 'fight' ? room.players.filter((p) => p.alive && !room.res[p.n]).length : 0, carR: room.car ? room.car.rd : -1, feed: room.status === 'lobby' ? undefined : (room.feed || []).filter((f) => now - f.t < 90000), me: mine ? { n: mine.n, hp: mine.hp, alive: mine.alive } : null, last: room.status === 'lobby' ? undefined : (room.last || []), taken: room.status === 'lobby' ? undefined : (room.taken || {}),
  };
  if (room.phase === 'fight' && mine && room.pairs[me.n] !== undefined) {
    v.myBoard = room.boards[me.n] || [];
    const on = room.pairs[me.n], op = room.players.find((p) => p.n === on);
    v.opp = on ? { n: on, name: op ? op.name : '?', board: room.boards[on] || [], bench: op && op.bench || [], gold: op ? op.gold | 0 : 0, ghost: !!room.ghost[me.n] } : { n: 0, name: 'AI', board: null, ghost: false };
  }
  if (room.status === 'over') v.standings = standings(room);
  return v;
}

// 진행 중·대기 중인 방을 모두 끝낸 방으로 바꿈 (결과 화면은 남기고 3분 뒤 자동 삭제). 반환값: 종료한 방 수
export function endAllRooms(rooms, now) {
  let n = 0;
  for (const r of rooms.values()) {
    if (r.status === 'over') continue;
    r.status = 'over'; r.phase = 'over'; r.overAt = now; r.updatedAt = now; r.ended = 'admin'; n++;
  }
  return n;
}

export function tftRoomOp(rooms, me, b, now) {
  for (const [k, r] of rooms) {
    if (now - r.updatedAt > 20 * 60 * 1000 || (r.status === 'over' && now - (r.overAt || r.updatedAt) > 3 * 60 * 1000)) { rooms.delete(k); continue; }   // 끝난 방은 3분 뒤(결과 볼 시간), 아무도 안 쓰는 방은 20분 뒤 삭제
    if (r.status === 'lobby') {   // 대기실: 60초 이상 응답 없는 사람은 자동 퇴장, 빈 방은 삭제 (방 목록에 유령 방이 안 남게)
      r.players = r.players.filter((p) => now - p.seen < 60000);
      if (!r.players.length) { rooms.delete(k); continue; }
      if (!r.players.some((p) => p.n === r.host)) r.host = r.players[0].n;
    }
  }
  const nm = String(me.name || me.n).slice(0, 10), ok = (room) => ({ status: 200, body: { ok: true, room: view(room, me, now), me: me.n } });
  if (b.op === 'create') {
    if (b.rid) { for (const r0 of rooms.values()) if (r0.rid === String(b.rid) && r0.host === me.n) return ok(r0); }   // 재시도로 같은 요청이 두 번 와도 방은 하나만
    const secret = !!b.secret; if (secret && String(b.pw || '') !== '0411') return { status: 200, body: { error: 'bad_pw' } };
    let code = '';
    for (let i = 0; i < 20 && !code; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!rooms.has(c)) code = c; }
    if (!code) return { status: 503, body: { error: 'busy' } };
    const room = { code, seed: Number(code), host: me.n, status: 'lobby', round: 0, phase: 'lobby', phaseEnd: 0, players: [{ n: me.n, name: nm, hp: 100, alive: true, ready: false, board: null, seen: now, out: 0, streak: 0 }], pairs: {}, ghost: {}, res: {}, boards: {}, last: [], outSeq: 0, updatedAt: now, title: String(b.title || '').replace(/[<>]/g, '').trim().slice(0, 14), max: Math.max(2, Math.min(20, Number(b.max) | 0 || 8)), prepSec: Math.max(15, Math.min(60, Number(b.prepSec) | 0 || 40)), pub: b.pub !== false, secret };
    if (b.rid) room.rid = String(b.rid).slice(0, 24);
    rooms.set(code, room); return ok(room);
  }
  const listRoom = (r) => ({ code: r.code, title: r.title || '', status: r.status, round: r.round, phase: r.phase, total: r.players.length, max: r.max || 12, prepSec: r.prepSec || 40, secret: !!r.secret, alive: alive(r).length, host: (r.players.find((x) => x.n === r.host) || {}).name || '', names: r.players.slice(0, 8).map((x) => x.name), pub: r.pub !== false, mine: r.players.some((x) => x.n === me.n) });
  if (b.op === 'endall') {   // 관리자·교사·칠판 전용: 모든 방 강제 종료
    if (!me.power) return { status: 403, body: { error: 'forbidden' } };
    return { status: 200, body: { ok: true, ended: endAllRooms(rooms, now) } };
  }
  if (b.op === 'list') {   // 방 목록: 공개방은 누구나, 비공개방은 선생님·관리자·칠판만 (탁구처럼 코드 없이 목록에서 바로 참가·구경)
    const list = [];
    for (const r of rooms.values()) if (r.status !== 'over' && (r.pub !== false || me.power)) list.push(listRoom(r));   // 끝난 방은 목록에서 바로 숨김
    list.sort((a2, b2) => (a2.status === 'lobby' ? 0 : a2.status === 'playing' ? 1 : 2) - (b2.status === 'lobby' ? 0 : b2.status === 'playing' ? 1 : 2));
    return { status: 200, body: { ok: true, rooms: list, me: me.n } };
  }
  if (b.op === 'quick') {   // 빠른 참가: 자리 있는 공개 대기실 중 가장 사람이 많은 방, 없으면 새로 만듦
    let best = null;
    for (const r of rooms.values()) if (r.status === 'lobby' && r.pub !== false && r.players.length < (r.max || 12) && !(r.banned || []).includes(me.n) && (!best || r.players.length > best.players.length)) best = r;
    if (!best) return tftRoomOp(rooms, me, { op: 'create' }, now);
    const ex = best.players.find((x) => x.n === me.n);
    if (!ex) best.players.push({ n: me.n, name: nm, hp: 100, alive: true, ready: false, board: null, seen: now, out: 0, streak: 0 });
    best.updatedAt = now; return ok(best);
  }
  const code = String(b.code || '').replace(/\D/g, '').slice(0, 4), room = code.length === 4 ? rooms.get(code) : null;
  if (!room) return { status: 404, body: { error: 'no_room' } };
  if (b.op === 'spec') {   // 관전(중계): 방 멤버가 아니어도 읽기 전용으로 상태·판·대진을 본다 (비공개방은 선생님·관리자·칠판만)
    if (room.pub === false && !me.power && !room.players.some((x) => x.n === me.n)) return { status: 403, body: { error: 'forbidden' } };
    advance(room, now);
    const fight = room.phase === 'fight';
    const spec = {
      code: room.code, title: room.title || '', secret: !!room.secret, seed: room.seed, status: room.status, round: room.round, phase: room.phase, phaseEnd: room.phaseEnd, now, pairs: room.pairs || {}, ghost: room.ghost || {}, h2h: room.h2h || {},
      car: room.car && !room.car.done ? carView(room, now) : null,
      max: room.max || 12, host: room.host, hostName: (room.players.find((x) => x.n === room.host) || {}).name || '', feed: (room.feed || []).filter((f) => now - f.t < 90000), done: Object.keys(room.res || {}).map(Number),
      players: room.players.map((p) => ({ n: p.n, name: p.name, hp: p.hp, alive: p.alive, ready: p.ready, streak: p.streak || 0, lg: p.legend | 0, wins: p.wins | 0, ms: p.ms | 0, out: p.out | 0, gold: p.gold | 0, lv: p.lv || 3, bench: p.bench || [], augs: p.augs || [], em: p.emote && now - p.emote.t < 4500 ? p.emote.k : -1, emT: p.emote ? p.emote.t : 0, board: (fight && room.boards ? room.boards[p.n] : p.board) || [] })),
      last: room.last || [], standings: room.status === 'over' ? standings(room) : undefined,
    };
    // 변경이 없으면 본문 대신 짧은 응답(중계 폴링 부하 절감): now 를 뺀 내용의 해시가 같으면 same
    const { now: _n, ...rest } = spec; let h = 5381; const js = JSON.stringify(rest); for (let k = 0; k < js.length; k++) h = ((h * 33) ^ js.charCodeAt(k)) >>> 0;
    const sig = h.toString(36) + ':' + js.length;
    if (b.sig && b.sig === sig) return { status: 200, body: { ok: true, same: true, now, sig } };
    spec.sig = sig; return { status: 200, body: { ok: true, spec } };
  }
  room.updatedAt = now;
  let p = room.players.find((x) => x.n === me.n);
  if (b.op === 'join') {
    if (!p) {
      if (room.status !== 'lobby') return { status: 409, body: { error: 'started' } };
      if ((room.banned || []).includes(me.n)) return { status: 403, body: { error: 'kicked' } };
      if (room.players.length >= (room.max || 12)) return { status: 409, body: { error: 'full' } };
      room.players.push({ n: me.n, name: nm, hp: 100, alive: true, ready: false, board: null, seen: now, out: 0, streak: 0 });
    }
    return ok(room);
  }
  if (!p) return { status: 403, body: { error: (room.banned || []).includes(me.n) ? 'kicked' : 'not_member' } };
  p.seen = now;
  if (b.op === 'get') { advance(room, now); return ok(room); }
  if (b.op === 'move') {   // 대기실에서 내 캐릭터 위치를 올리고 방 상태를 받는다
    if (room.status === 'lobby') { const x = Number(b.x), z = Number(b.z); if (isFinite(x) && isFinite(z)) { p.px = Math.round(Math.max(-18, Math.min(18, x)) * 10) / 10; p.pz = Math.round(Math.max(-3, Math.min(13, z)) * 10) / 10; } }
    return ok(room);
  }
  if (b.op === 'kick') {   // 방장이 대기실에서 강퇴: 다시 들어오지 못하게 막는다
    if (room.host !== me.n) return { status: 403, body: { error: 'forbidden' } };
    if (room.status !== 'lobby') return { status: 409, body: { error: 'started' } };
    const t = Number(b.n);
    if (t !== me.n && room.players.some((x) => x.n === t)) { room.players = room.players.filter((x) => x.n !== t); (room.banned = room.banned || []).push(t); }
    return ok(room);
  }
  if (b.op === 'start') {
    if (room.host !== me.n) return { status: 403, body: { error: 'forbidden' } };
    if (room.status === 'lobby') { room.status = 'playing'; room.round = 0; room.seed = room.seed; startPrep(room, now); carInit(room, now); room.phaseEnd += CAR_HOLD + CAR_RUN + CAR_TAIL; }
    return ok(room);
  }
  if (b.op === 'car') {   // 캐러셀: 내 위치를 올리면 모두의 위치를 돌려준다. 챔피언 선점은 서버가 먼저 온 순서로 판정
    const car = room.car;
    if (car && !car.done && p.alive && car.pos[me.n]) {
      const cp = car.pos[me.n], cl = (v) => Math.max(-1.4, Math.min(1.4, Number(v) || 0));
      if (cp.got < 0 && now >= car.goAt && now <= car.endAt + 800) {
        const dt = Math.max(0.05, Math.min(0.4, (now - cp.t) / 1000)), lim = CAR_SPEED * dt * 1.8 + 0.08;
        let dx = cl(b.x) - cp.x, dy = cl(b.y) - cp.y; const d = Math.hypot(dx, dy);
        if (d > lim) { dx = dx / d * lim; dy = dy / d * lim; }
        cp.x += dx; cp.y += dy; cp.t = now;
        cp.tx = b.tx == null ? null : cl(b.tx); cp.ty = b.ty == null ? null : cl(b.ty);
        let best = -1, bd = CAR_CLAIM;
        for (let i = 0; i < car.N; i++) { if (car.by[i]) continue; const c = carChamp(car, i, now), dd = Math.hypot(c.x - cp.x, c.y - cp.y); if (dd < bd) { bd = dd; best = i; } }
        if (best >= 0) { car.by[best] = me.n; cp.got = best; cp.tx = cp.ty = null; }
      } else if (cp.got < 0) { cp.t = now; }
    }
    return { status: 200, body: { ok: true, car: carView(room, now), me: me.n } };
  }
  if (b.op === 'pool') {   // 상점에서 사면 풀에서 빠지고, 팔면 돌아온다. 마지막 한 장을 동시에 사면 먼저 온 사람이 가진다
    const out = { no: [] };
    if (room.status === 'playing' && p.alive) {
      room.taken = room.taken || {}; p.hold = p.hold || {};
      const cap = b.cap && typeof b.cap === 'object' ? b.cap : {};
      for (const [k0, n0] of Object.entries(b.take && typeof b.take === 'object' ? b.take : {}).slice(0, 12)) {
        const k = String(k0).slice(0, 20), n = Math.max(0, Math.min(9, n0 | 0)), c = Math.max(1, Math.min(40, Number(cap[k]) | 0 || 29));
        if ((room.taken[k] || 0) + n <= c) { room.taken[k] = (room.taken[k] || 0) + n; p.hold[k] = (p.hold[k] || 0) + n; } else out.no.push(k);
      }
      for (const [k0, n0] of Object.entries(b.give && typeof b.give === 'object' ? b.give : {}).slice(0, 12)) {
        const k = String(k0).slice(0, 20), n = Math.min(Math.max(0, Math.min(9, n0 | 0)), p.hold[k] || 0);
        if (n > 0) { p.hold[k] -= n; room.taken[k] = Math.max(0, (room.taken[k] || 0) - n); if (!room.taken[k]) delete room.taken[k]; if (!p.hold[k]) delete p.hold[k]; }
      }
    }
    const res = ok(room); res.body.pool = out; return res;
  }
  if (b.op === 'board' || b.op === 'ready') {
    if (room.status === 'playing' && room.phase === 'prep' && p.alive) {
      p.board = cleanBoard(b.board); p.bench = cleanBench(b.bench); p.gold = Math.max(0, Math.min(999, Number(b.gold) | 0));
      p.lv = Math.max(1, Math.min(9, Number(b.lv) | 0 || 3));
      if (Array.isArray(b.augs)) p.augs = b.augs.slice(0, 4).map((x) => String(x).slice(0, 16));
      if (b.op === 'ready') p.ready = true;
    }
    advance(room, now); return ok(room);
  }
  if (b.op === 'fres') {
    if (room.status === 'playing' && room.phase === 'fight' && Number(b.round) === room.round && p.alive && !room.res[me.n]) room.res[me.n] = { won: !!b.won, surv: Math.max(0, Math.min(9, Number(b.surv) | 0)), pen: Math.max(0, Math.min(36, Number(b.pen) | 0)) };
    advance(room, now); return ok(room);
  }
  if (b.op === 'feat') {   // 3성 / 고코스트 2성을 만들면 방 전체에 알림
    if (room.status === 'playing' && p.alive) {
      const star = Number(b.star) | 0, name = String(b.name || '').slice(0, 20), cost = Math.max(1, Math.min(5, Number(b.cost) | 0 || 1));
      if (name && (star === 3 || (star === 2 && cost >= 4)) && now - (p.featT || 0) > 600) {
        p.featT = now; if (star === 3) p.ft = (p.ft | 0) + 1;
        room.feed = room.feed || []; room.feedSeq = (room.feedSeq | 0) + 1;
        room.feed.push({ id: room.feedSeq, n: p.n, name: p.name, unit: name, star, cost, t: now }); if (room.feed.length > 20) room.feed.shift();
      }
    }
    return ok(room);
  }
  if (b.op === 'legend') { p.legend = Math.max(0, Math.min(5, Number(b.l) | 0)); return ok(room); }
  if (b.op === 'emote') { if (p.emote && now - p.emote.t < 600) return ok(room); p.emote = { k: Math.max(0, Math.min(5, Number(b.k) | 0)), t: now }; return ok(room); }
  if (b.op === 'peek') {
    const t = room.players.find((x) => x.n === Number(b.n));
    if (!t) return { status: 404, body: { error: 'no_player' } };
    p.peek = { n: t.n, t: now };
    return { status: 200, body: { ok: true, peek: { n: t.n, name: t.name, hp: t.hp, lg: t.legend | 0, bench: t.bench || [], gold: t.gold | 0, board: t.board || [] } } };
  }
  if (b.op === 'unpeek') { p.peek = null; return { status: 200, body: { ok: true } }; }
  if (b.op === 'leave') {
    if (room.status === 'lobby') { room.players = room.players.filter((x) => x.n !== me.n); if (!room.players.length) rooms.delete(code); else if (room.host === me.n) room.host = room.players[0].n; }
    else if (p.alive) { p.alive = false; p.hp = 0; p.out = ++room.outSeq; releaseHold(room, p); advance(room, now); }
    return { status: 200, body: { ok: true } };
  }
  return { status: 400, body: { error: 'bad' } };
}
