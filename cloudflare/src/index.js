// 2-6 알림장 서버: 이름+번호 로그인 -> 서명 토큰 -> 데이터 제공
// KV: "roster" = [{"n":1,"name":"홍길동"}, ...], "data" = data.json 내용
// Secret: SESSION_SECRET
import ASSETS, { BUILD } from './assets.js';
import MEALS_MANUAL from './meals_manual.js';
import OG_CHEER from './og_cheer.js';
import { applyOfficial } from './official.js';
import FONT from './pretendard.woff2';
import GAL from './galmuri.woff2';
import GALB from './galmuri-bold.woff2';   // 게임(수강신청 체스) 도트 폰트 Galmuri11 (OFL) 서브셋
import OG from './og.jpg';
import ICON from './icon.png';
import { parseSummary, ruleSummary, kstISO, addDaysISO, buildAutoDaily, pinnedItems, calOnlyItems, cleanItems, parseMeals, timetableLine, pushText, eveningText } from './daily.js';
import { sendPush } from './webpush.js';
import { tftRoomOp, endAllRooms } from './tftroom.js';
const enc = new TextEncoder();
const TTL = 60 * 60 * 24 * 30, BOARD_TTL = 60 * 60 * 24 * 365;   // 전자칠판 계정은 1년 유지(교실 PC가 매번 로그아웃되지 않게)
const isStu = (x) => x.role !== 'teacher' && x.role !== 'board' && x.role !== 'manager' && x.role !== 'other';   // 학생 명단에서 교사·전자칠판·운영 전용·타반 계정 제외
async function findUser(env, n) {
  const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
  const hit = roster.find((x) => x.n === n);
  if (hit || n < 1000) return hit || null;
  const ext = JSON.parse(await env.CLASS_KV.get('ext_users') || '[]');
  return ext.find((x) => x.n === n) || null;
}
const BOARD_URL = 'https://bldoijoa01-lab.github.io/gradecut/board.json'; // 전자칠판용 '중간+기말 합계 컷' (등급컷 아카이브가 만들어 둠)
const CUTS_URL = 'https://bldoijoa01-lab.github.io/gradecut/cuts.json'; // 등급컷 아카이브 저장소가 원본 (여기서 직접 가져옴)
let lastBoardCutsBody = null, lastCutsBody = null;

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function makeToken(env, who, scope, ttl) {
  const body = b64u(enc.encode(JSON.stringify({ w: who, s: scope, exp: Math.floor(Date.now() / 1000) + ttl })));
  return body + '.' + await hmac(env.SESSION_SECRET, body);
}
async function verifyToken(env, token, scope) {
  const [body, sig] = (token || '').split('.');
  if (!body || !sig || !safeEq(sig, await hmac(env.SESSION_SECRET, body))) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    return p.exp > Date.now() / 1000 && p.s === scope ? p : null;
  } catch { return null; }
}

// 비밀번호는 솔트 + PBKDF2 해시로만 저장 (원문은 아무도 볼 수 없음, 관리자 포함)
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, k, 256));
}
async function savePw(env, n, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await env.CLASS_KV.put('pw:' + n, JSON.stringify({ salt: b64u(salt), h: await hashPw(pw, salt) }));
}
async function checkPw(rec, pw) {
  const salt = Uint8Array.from(atob(rec.salt.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  return safeEq(await hashPw(pw, salt), rec.h);
}

// 시도 제한: IP당 10분 8회, 학생(번호)당 10분 10회
// 자습 이탈 기록: KV는 지역별로 최대 1분 늦게 보여서(학생 폰에서 눌러도 칠판엔 한참 뒤에 뜸) 오늘 것은 Durable Object에 두고 읽고 씀 (KV는 보관용 사본)
async function outRead(env, date) {
  try { if (env.BOARD) { const stub = env.BOARD.get(env.BOARD.idFromName('main')), r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'out_get', date }) }), j = await r.json(); if (Array.isArray(j.list)) return j.list; } } catch (e) { /* KV로 */ }
  return JSON.parse((await env.CLASS_KV.get('outlog:' + date)) || '[]');
}
async function outWrite(env, date, list) {
  const l = list.slice(-300);
  try { if (env.BOARD) { const stub = env.BOARD.get(env.BOARD.idFromName('main')); await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'out_put', date, list: l }) }); } } catch (e) { /* KV로 */ }
  await env.CLASS_KV.put('outlog:' + date, JSON.stringify(l), { expirationTtl: 120 * 86400 });
}
async function limited(env, key, max) {
  const n = parseInt(await env.CLASS_KV.get(key) || '0', 10);
  if (n >= max) return true;
  await env.CLASS_KV.put(key, String(n + 1), { expirationTtl: 600 });
  return false;
}

// 계정별 맞춤 데이터: 특별실 응시는 내 것만, 행사 참여자 명단은 반 공지라 전체 공개 (로그인한 사람만)

// 시험 대비 정보(범위·팁) 저장: 관리자/교사가 과목별로 올림. 학생은 /api/data 로 읽기만 함
async function savePrep(env, b, who) {
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const subject = str(b.subject, 40);
  if (!subject) return json({ error: 'subject' }, 400);
  const data = JSON.parse(await env.CLASS_KV.get('data') || '{}');
  data.prep = data.prep && typeof data.prep === 'object' ? data.prep : {};
  if (b.op === 'delete') delete data.prep[subject];
  else {
    const tips = (Array.isArray(b.tips) ? b.tips : String(b.tips || '').split('\n')).map((t) => str(t, 160)).filter(Boolean).slice(0, 12);
    const range = str(b.range, 400);
    if (!range && !tips.length) delete data.prep[subject];
    else data.prep[subject] = { range, tips, by: who, at: new Date().toISOString().slice(0, 10) };
  }
  await env.CLASS_KV.put('data', JSON.stringify(data));
  return json({ ok: true });
}

// 선생님 교실 알림 서버 확인 간격: 낮(07~22시 KST)엔 2.5초(공지가 거의 바로 뜨게), 밤엔 8초
const extGap = (t) => { const h = new Date(t + 9 * 3600e3).getUTCHours(); return h >= 7 && h < 22 ? 2500 : 8000; };
// ---- 선생님 교실 알림 서버 '자동 재로그인': 연결할 때 체크한 경우에만, 아이디·비밀번호를 SESSION_SECRET 으로 암호화(AES-GCM)해서 보관하고 세션이 끊기면 스스로 다시 로그인 ----
const b64e = (u8) => btoa(String.fromCharCode(...u8)), b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function credKey(env) { return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(env.SESSION_SECRET || '') + ':ca-cred')), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function credSeal(env, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await credKey(env), new TextEncoder().encode(JSON.stringify(obj)))); return b64e(iv) + '.' + b64e(ct); }
async function credOpen(env, sealed) { try { const [iv, ct] = String(sealed).split('.'); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(iv) }, await credKey(env), b64d(ct)))); } catch { return null; } }
async function extLogin(base, username, password) { const lr = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) }); if (!lr.ok) return null; return (lr.headers.get('set-cookie') || '').split(';')[0].trim() || null; }
async function extRelogin(env, ext) {   // 성공하면 새 쿠키를 ext 에 넣고 true. 1분에 한 번만 시도(비밀번호가 바뀐 계정을 계속 두드리지 않게)
  if (!ext || !ext.cred) return false; const now = Date.now(); if (ext.reloginAt && now - ext.reloginAt < 60000) return false; ext.reloginAt = now;
  try { const c = await credOpen(env, ext.cred); if (!c) { ext.error = '자동 재로그인 정보를 읽지 못했어요 (다시 연결해 주세요)'; return false; } const ck = await extLogin(ext.base, c.u, c.p); if (ck) { ext.cookie = ck; ext.error = ''; ext.reloginOk = Date.now(); return true; } ext.error = '자동 재로그인 실패 (선생님 비밀번호가 바뀌었는지 확인해 주세요)'; } catch { ext.error = '자동 재로그인 중 연결 오류'; }
  return false;
}
// 선생님 서버 호출(messages) 점검용: 내용은 남기지 않고 개수·항목 이름·못 띄운 이유만 기록 → 알림 탭에서 확인
function msgDiag(v) { const a = Array.isArray(v && v.messages) ? v.messages : []; const noBody = a.filter((m) => m && !m.body).length, off = a.filter((m) => m && (m.cancelled || m.acked)).length; return { raw: a.length, noBody, off, keys: a[0] && typeof a[0] === 'object' ? Object.keys(a[0]).slice(0, 12) : [], top: v && typeof v === 'object' ? Object.keys(v).slice(0, 12) : [] }; }
// 선생님 서버 호출·공지 읽기. 세션이 끊긴 걸 401/403 뿐 아니라 로그인 화면으로의 이동(3xx)·JSON 이 아닌 응답으로도 알아채서, 저장된 계정이 있으면 자동 재로그인 후 한 번 더 읽음
async function extMessages(env, ext) {
  const url = `${ext.base}/api/messages?class=${encodeURIComponent(ext.classId)}`, go = () => fetch(url, { headers: { cookie: ext.cookie }, redirect: 'manual' });
  const bad = (r) => r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400) || r.type === 'opaqueredirect' || (r.ok && !/json/i.test(r.headers.get('content-type') || ''));
  let r = await go(), relogged = false;
  if (bad(r) && ext.cred && await extRelogin(env, ext)) { relogged = true; r = await go(); }
  return { r, relogged, expired: bad(r) };
}
// 선생님 서버 게시 공지 → 우리 형식. 시간 값이 초/밀리초/날짜 글자 어느 쪽이어도 읽고, 못 띄운 공지는 이유와 함께 diag 로 남김(알림 탭에 표시)
const tsNorm = (x) => { if (x == null || x === '') return 0; const n = typeof x === 'number' ? x : (String(x).trim() !== '' && !isNaN(Number(x)) ? Number(x) : NaN); if (!isNaN(n)) return n < 1e11 ? n * 1000 : n; const d = Date.parse(x); return isNaN(d) ? 0 : d; };
function extMapPosts(v, now) {
  v = v || {}; const keys = Object.keys(v); let raw = Array.isArray(v.posts) ? v.posts.slice() : [];
  const extra = keys.filter((k) => k !== 'posts' && k !== 'messages' && Array.isArray(v[k]) && v[k].some((x) => x && typeof x === 'object' && x.title));   // 'posts' 말고 다른 이름으로 온 공지(투표·안내 등)도 놓치지 않음
  extra.forEach((k) => { raw = raw.concat(v[k].filter((x) => x && typeof x === 'object' && x.title)); });
  const posts = [], dropped = [];
  raw.forEach((p, i) => {
    if (!p || typeof p !== 'object') return; const title = String(p.title || '공지'), ex = tsNorm(p.expires);
    if (p.cancelled || p.deleted || p.hidden || p.active === false) { dropped.push({ title: title.slice(0, 20), why: '삭제·숨김 상태' }); return; }
    if (ex && ex <= now) { dropped.push({ title: title.slice(0, 20), why: '게시 기간이 지남' }); return; }
    const id = p.id != null ? p.id : 'x' + i;
    posts.push({ id: 'ext-p-' + id, ext: true, rawId: id, title, body: p.body || p.content || p.text || '', author: p.author || p.teacher_name || '선생님', urgent: !!p.urgent, sound: p.sound !== false, expires: ex || (now + 3600e3), link: p.link || '', photo_url: p.photo_url ? '/api/ca/ext-photo?path=' + encodeURIComponent(p.photo_url) : '', created: tsNorm(p.created) || now });
  });
  return { posts, diag: { keys, raw: raw.length, shown: posts.length, dropped, extra, at: now } };
}
// 오송고 급식(NEIS 오픈API). 하루치를 KV에 캐시해서 외부 호출을 최소화
async function getMeals(env, iso) {
  // 학교 급식 서버(NEIS)에 그날 급식이 올라와 있으면 그걸 쓰고, 아직 없을 때만 직접 옮겨 둔 식단표(meals_manual.js)를 씀
  const ymd = iso.replace(/-/g, ''), key = 'meal:' + ymd, c = await env.CLASS_KV.get(key);
  let meals = [];
  if (c) meals = JSON.parse(c);
  else {
    try {
      const r = await fetch(`https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=M10&SD_SCHUL_CODE=8000283&MLSV_YMD=${ymd}`);
      if (r.ok) meals = parseMeals(await r.json());
    } catch { /* 급식 서버 장애면 빈 값 (1시간 뒤 재시도) */ }
    await env.CLASS_KV.put(key, JSON.stringify(meals), { expirationTtl: meals.length ? 172800 : 3600 });
  }
  if (!meals.length && MEALS_MANUAL[iso]) return MEALS_MANUAL[iso].map((m) => ({ ...m, dishes: m.dishes.slice() }));
  return meals;
}
// 오늘의 알림장 묶음: 직접 쓴 알림장이 있으면 그것, 없으면 자동 작성. 조식은 기숙사생에게만
async function dailyBundle(env, data, me, iso, official, isDorm, pins) {
  const manual = data.daily && data.daily[iso];
  let daily;
  if (manual) {   // 직접 쓴 알림장 앞에 내가 담은 일정을 붙임
    const pi = pinnedItems({ data, me, iso, pins }), have = new Set(manual.items.map((i) => i.t)), co = [...calOnlyItems({ data, me, iso }), ...cleanItems({ data, me, iso })].filter((i) => !have.has(i.t));   // 퇴사·입사·내 청소 당번은 직접 쓴 알림장에도 기본으로
    daily = { ...manual, items: [...pi, ...manual.items, ...co] };
  } else daily = { ...buildAutoDaily({ data, me, iso, official, pins }), by: '자동', auto: true };
  let meals = await getMeals(env, iso);
  if (!isDorm) meals = meals.filter((m) => m.name !== '조식');
  return { date: iso, daily, meals, tt: timetableLine(data, iso, official) };
}
// 알림 시각 기본값/선택 범위 (30분 단위)
const PUSH_DEFAULT = { dailyAt: '07:30', eveAt: '20:00' };
const PUSH_RANGE = { dailyAt: ['05:00', '10:00'], eveAt: ['16:00', '23:30'] };
const hm = (s) => parseInt(s.slice(0, 2), 10) * 60 + parseInt(s.slice(3, 5), 10);
const validAt = (kind, s) => typeof s === 'string' && /^\d\d:(00|30)$/.test(s) && hm(s) >= hm(PUSH_RANGE[kind][0]) && hm(s) <= hm(PUSH_RANGE[kind][1]);
// 한 사람에게 한 종류(daily|eve)를 만들어 보냄. 보낼 내용이 없으면 null
async function pushOne(env, ctx, n, me, rec, kind, iso) {
  me = { ...me, dorm: !!ctx.dorm[n] };
  const { data, dorm } = ctx, official = JSON.parse(await env.CLASS_KV.get('official:' + n) || 'null'), pins = JSON.parse(await env.CLASS_KV.get('pins:' + n) || '[]');
  let msg;
  if (kind === 'eve') { const tm = addDaysISO(iso, 1); msg = eveningText({ tomorrow: tm, items: buildAutoDaily({ data, me, iso: tm, official, pins }).items }); }
  else { const b = await dailyBundle(env, data, me, iso, official, !!dorm[n], pins); msg = pushText({ iso, daily: b.daily, meals: b.meals, tt: b.tt }); }
  if (!msg) return null;
  msg.url = '/#home';
  const res = { sent: 0, gone: 0, failed: 0, subs: 0 }, keep = [];
  for (const s of rec.subs) { res.subs++; const r = await sendPush(s, msg, env); if (r === 'gone') res.gone++; else { keep.push(s); if (r) res.sent++; else res.failed++; } }
  if (keep.length !== rec.subs.length) rec.subs = keep;
  return res;
}
// force=true: 관리자 수동 발송(시각·중복 무시) / false: 30분마다 도는 Cron — 각자 정한 시각이 된 사람에게만, 하루 한 번
async function dailyPush(env, kind, force) {
  const nowMs = Date.now(), iso = env.TODAY_OVERRIDE || kstISO(nowMs), kst = new Date(nowMs + 9 * 3600e3), nowMin = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  const ctx = { data: applyOfficial(JSON.parse(await env.CLASS_KV.get('data') || '{}')), dorm: JSON.parse(await env.CLASS_KV.get('dorm') || '{}') };
  const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), out = { sent: 0, gone: 0, failed: 0, skipped: 0, subs: 0 };
  for (const k of (await env.CLASS_KV.list({ prefix: 'push:' })).keys) {
    const n = parseInt(k.name.slice(5), 10), me = roster.find((x) => x.n === n && isStu(x)); if (!me) continue;
    const rec = JSON.parse(await env.CLASS_KV.get(k.name) || '{}'); if (!rec.subs || !rec.subs.length || rec.off) continue;
    const kinds = kind ? [kind] : ['daily', 'eve'];
    let dirty = false;
    for (const kd of kinds) {
      const o = { daily: true, eve: true, ...PUSH_DEFAULT, ...(rec.opts || {}) };
      if (o[kd] === false) { out.skipped++; continue; }
      if (!force) {   // 정한 시각 이후 90분 안이고 오늘 아직 안 보냈을 때만
        const at = hm(o[kd + 'At']); rec.last = rec.last || {};
        if (nowMin < at || nowMin - at > 90 || rec.last[kd] === iso) continue;
        rec.last[kd] = iso; dirty = true;
      }
      const r = await pushOne(env, ctx, n, me, rec, kd, iso);
      if (!r) { out.skipped++; continue; }
      for (const f of ['sent', 'gone', 'failed', 'subs']) out[f] += r[f];
      if (r.gone) dirty = true;
    }
    if (dirty) await env.CLASS_KV.put(k.name, JSON.stringify(rec));
  }
  return out;
}

// 일회성 안내 푸시(정정·사과 등): KV `broadcast:*` = { title, body, url?, tag?, audience?: [이름] } 를 다음 Cron(30분 간격)에 알림을 켠 학생에게 보내고 지움
async function broadcastPush(env) {
  const out = { sent: 0, gone: 0, failed: 0, subs: 0, msgs: 0 };
  const keys = (await env.CLASS_KV.list({ prefix: 'broadcast:' })).keys; if (!keys.length) return out;
  const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), pushKeys = (await env.CLASS_KV.list({ prefix: 'push:' })).keys;
  for (const bk of keys) {
    const m = JSON.parse(await env.CLASS_KV.get(bk.name) || 'null'); await env.CLASS_KV.delete(bk.name);   // 먼저 지워 중복 발송 방지
    if (!m || !m.title) continue; out.msgs++;
    const msg = { title: String(m.title).slice(0, 80), body: String(m.body || '').slice(0, 300), tag: m.tag || 'notice-' + Date.now(), url: m.url || '/#home' };
    for (const k of pushKeys) {
      const n = parseInt(k.name.slice(5), 10), me = roster.find((x) => x.n === n && isStu(x)); if (!me) continue;
      if (Array.isArray(m.audience) && !m.audience.includes(me.name)) continue;
      const rec = JSON.parse(await env.CLASS_KV.get(k.name) || '{}'); if (!rec.subs || !rec.subs.length || rec.off) continue;
      const keep = [];
      for (const sb of rec.subs) { out.subs++; const r = await sendPush(sb, msg, env); if (r === 'gone') out.gone++; else { keep.push(sb); if (r) out.sent++; else out.failed++; } }
      if (keep.length !== rec.subs.length) { rec.subs = keep; await env.CLASS_KV.put(k.name, JSON.stringify(rec)); }
    }
  }
  return out;
}

// 오늘의 알림장: 날짜별 전달사항·준비물·숙제 (관리자/교사가 씀, 학생은 읽기만). 최근 30일만 보관
async function saveDaily(env, b, who) {
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  if (typeof b.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return json({ error: 'date' }, 400);
  const data = JSON.parse(await env.CLASS_KV.get('data') || '{}');
  data.daily = data.daily && typeof data.daily === 'object' ? data.daily : {};
  const kinds = ['notice', 'prep', 'hw', 'time'];
  const items = (Array.isArray(b.items) ? b.items : []).map((i) => ({ k: kinds.includes(i && i.k) ? i.k : 'notice', t: str(i && i.t, 160) })).filter((i) => i.t).slice(0, 14);
  if (b.op === 'delete' || !items.length) delete data.daily[b.date];
  else data.daily[b.date] = { items, by: who, at: new Date().toISOString().slice(0, 16) };
  Object.keys(data.daily).sort().reverse().slice(30).forEach((k) => delete data.daily[k]);
  await env.CLASS_KV.put('data', JSON.stringify(data));
  return json({ ok: true });
}

async function personalized(env, me) {
  const d = applyOfficial(JSON.parse(await env.CLASS_KV.get('data') || '{}'));
  const iso0 = env.TODAY_OVERRIDE || kstISO();
  if (me.role === 'other') {   // 다른 반 친구 계정: 미니게임 · 급식 · 공통 학사일정만 제공 (2-6 반 전용 정보 차단)
    return {
      className: '오송고 ' + (me.cls || '다른 반'),
      updated: d.updated,
      me: { n: me.n, name: me.name, cls: me.cls || '', role: 'other', admin: false },
      events: (d.events || []).filter((e) => !Array.isArray(e.audience) && !e.dorm && !e.tracks),
      today: { date: iso0, meals: parseMeals(d.meals, iso0, false) },
      about: d.about,
      updates: d.updates
    };
  }
  d.me = { n: me.n, name: me.name, role: me.role === 'teacher' ? 'teacher' : me.role === 'board' ? 'board' : 'student', admin: !!me.admin };
  d.jongrye = JSON.parse(await env.CLASS_KV.get('jongrye:' + iso0) || 'null');
  if (me.role === 'board') {   // 전자칠판 계정: 개인 정보 없이 '교실에 띄워도 되는' 반 공통 정보만 (알림장·급식(조식 포함)·일정·시간표·청소표)
    const iso = env.TODAY_OVERRIDE || kstISO(), anon = { n: 0, name: '', dorm: false };
    d.events = (d.events || []).filter((e) => !Array.isArray(e.audience) && !e.dorm);
    d.special = []; delete d.prep; delete d.pushRequired;
    const b = await dailyBundle(env, { ...d }, anon, iso, null, true, []);
    d.daily = { [iso]: b.daily }; d.today = { date: iso, meals: b.meals, tt: b.tt };
    d.cleanlog = JSON.parse(await env.CLASS_KV.get('cleanlog:' + iso) || '{}');
    if (env.BOARD) {
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      const dr = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'clean_get', date: iso }) });
      const dj = await dr.json().catch(() => null);
      if (dj && dj.log) d.cleanlog = dj.log;
    }
    return d;
  }
  d.special = (d.special || []).filter((x) => (x.members || []).includes(me.name)).map((x) => ({ ...x, members: [me.name] }));
  // 대상자가 정해진 일정(audience)은 대상 학생에게만 내려보냄 (다른 학생 이름은 노출하지 않음). 교사는 전체 확인
  const dormMap = me.role === 'teacher' ? {} : JSON.parse(await env.CLASS_KV.get('dorm') || '{}'), isDormMe = !!dormMap[me.n];
  if (me.role !== 'teacher') {
    d.events = (d.events || []).filter((e) => (!Array.isArray(e.audience) || e.audience.includes(me.name)) && (!e.dorm || isDormMe)).map((e) => {
      if (e.dorm) return { ...e, target: true, targetLabel: '기숙사' };   // 퇴사·입사 등 기숙사생 전용
      if (!Array.isArray(e.audience)) return e; const { audience, ...rest } = e; return { ...rest, target: true };
    });
  }
  if (me.role !== 'teacher' && await env.CLASS_KV.get('tut:' + me.n)) d.tutorial = true;   // 다음 로그인 때 가이드를 보여 달라고 표시된 학생
  if (me.role !== 'teacher') {   // 오늘의 알림장(자동 작성) + 급식(조식은 기숙사생만) + 내 기숙사 호실
    const iso = env.TODAY_OVERRIDE || kstISO(), dorm = dormMap, official0 = JSON.parse(await env.CLASS_KV.get('official:' + me.n) || 'null');
    d.me.dorm = dorm[me.n] || null;
    { const pr = JSON.parse(await env.CLASS_KV.get('push:' + me.n) || '{}'); d.me.pushEver = !!(pr.everOn || (pr.subs && pr.subs.length)); }   // 알림을 켜 본 적이 있는지
    const pins = JSON.parse(await env.CLASS_KV.get('pins:' + me.n) || '[]'), b = await dailyBundle(env, d, { ...me, dorm: isDormMe }, iso, official0, !!dorm[me.n], pins);
    d.pins = pins; d.daily = d.daily || {}; d.daily[iso] = b.daily;   // 담은 일정이 있으면 직접 쓴 알림장에도 붙여서 내려줌
    d.today = { date: iso, meals: b.meals };
  }
  if (me.role !== 'teacher') { const ms = JSON.parse(await env.CLASS_KV.get('msg:' + me.n) || '[]'); if (ms.length) d.messages = ms.slice(-20).reverse(); }   // 관리자가 보낸 쪽지(받는 사람 본인 것만)
  const off = JSON.parse(await env.CLASS_KV.get('official:' + me.n) || 'null');   // 선생님이 올린 학교 기준 선택과목(암호화 대상 아님)
  if (off) d.official = off;
  return d;
}

async function saveOfficial(env, roster, rows) {
  const valid = new Set(roster.filter(isStu).map((x) => x.n));
  let saved = 0;
  for (const r of rows) {
    if (!valid.has(r.n) || !Array.isArray(r.el2) || r.el2.length > 10) continue;
    const el2 = r.el2.map((x) => String(x).slice(0, 40)), blocks = {};
    for (const [k, v] of Object.entries(r.blocks || {})) if (el2.includes(k) && /^[A-E]$/.test(v)) blocks[k] = v;
    await env.CLASS_KV.put('official:' + r.n, JSON.stringify({ el2, blocks, at: Date.now() })); saved++;
  }
  return saved;
}



// ---------- 수업 의견 보드 (Durable Object: 여러 학생이 동시에 올려도 순서·개수가 꼬이지 않게 한 곳에서 처리) ----------
const BOARD_COLORS = 8;
export class Board {
  constructor(state, env) { this.state = state; this.env = env; this.s = null; this.last = {}; this.ttRooms = new Map(); this.tftRooms = new Map(); this.urRooms = new Map(); this.ttTimer = null; this.ttSeq = 0; }
  async load() { if (!this.s) this.s = (await this.state.storage.get('s')) || { open: false, topic: '', seq: 0, msgs: [], counts: {} }; return this.s; }
  async tftRun(me, body) {
    if (!this.tftLoaded) { this.tftLoaded = true; try { const saved = await this.state.storage.get('tftrooms'); if (Array.isArray(saved)) for (const [k, v] of saved) if (!this.tftRooms.has(k)) this.tftRooms.set(k, v); } catch (e) {} }   // 배포·재시작·메모리 정리 뒤에도 방이 유지되도록 저장소에서 복구
    if (this.env.TFT_RESET && !this.tftResetChecked) {   // 배포 때 변수 TFT_RESET 값이 새로 바뀌면 그 값으로 딱 한 번 모든 방을 종료
      this.tftResetChecked = true;
      try { if ((await this.state.storage.get('tftResetDone')) !== this.env.TFT_RESET) { endAllRooms(this.tftRooms, Date.now()); await this.state.storage.put('tftResetDone', this.env.TFT_RESET); } } catch (e) {}
    }
    const r = tftRoomOp(this.tftRooms, me, body, Date.now());
    try {   // 방 상태가 바뀌었거나 5초가 지나면 저장 (폴링마다 쓰지 않도록)
      let sig = ''; for (const [k, v] of this.tftRooms) sig += k + v.status + v.round + v.phase + v.players.length + ',';
      const nowT = Date.now();
      if (sig !== this.tftSig || nowT - (this.tftSaved || 0) > 5000) { this.tftSig = sig; this.tftSaved = nowT; await this.state.storage.put('tftrooms', Array.from(this.tftRooms.entries())); }
    } catch (e) {}
    return r;
  }
  async webSocketMessage(ws, msg) {   // 수강신청 체스 WebSocket: {id, body} → {id, status, body}
    let m; try { m = JSON.parse(typeof msg === 'string' ? msg : new TextDecoder().decode(msg)); } catch (e) { return; }
    if (!m || m.ping) { try { ws.send('{"pong":1}'); } catch (e) {} return; }
    let me; try { me = ws.deserializeAttachment(); } catch (e) {}
    if (!me) return;
    const body = m.body || {}, code = String(body.code || '').replace(/\D/g, '').slice(0, 4);
    if (code && me.code !== code) { me.code = code; try { ws.serializeAttachment(me); } catch (e) {} }
    let r; try { r = await this.tftRun(me, body); } catch (e) { r = { status: 500, body: { error: 'server' } }; }
    try { ws.send(JSON.stringify({ id: m.id, status: r.status, body: r.body })); } catch (e) {}
    if (code && r.status === 200 && /^(start|join|leave|ready|fres|emote|feat|kick)$/.test(body.op || '')) {
      const pushMsg = JSON.stringify({ push: 'sync', code });
      try {
        for (const s of this.state.getWebSockets()) {
          if (s === ws) continue;
          try { const a = s.deserializeAttachment(); if (a && a.code === code) s.send(pushMsg); } catch (e) {}
        }
      } catch (e) {}
    }
  }
  async webSocketClose(ws) { try { ws.close(); } catch (e) {} }
  async webSocketError() {}
  async fetch(request) {
    const u = new URL(request.url);
    if (u.searchParams.get('op') === 'tft_ws' && request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      this.state.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ n: Number(u.searchParams.get('n')) || 0, name: (u.searchParams.get('name') || '').slice(0, 30), power: u.searchParams.get('power') === '1' });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    if (u.searchParams.get('op') === 'tt_ws' && request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const client = pair[0], server = pair[1];
      server.accept();
      this.handleTtSocket(server, {
        n: Number(u.searchParams.get('n')) || 0,
        name: (u.searchParams.get('name') || '학생').slice(0, 14),
        role: u.searchParams.get('role') || 'student'
      });
      return new Response(null, { status: 101, webSocket: client });
    }
    const b = await request.json(), s = await this.load(), me = b.me || {}, power = !!(me.admin || me.role === 'teacher' || me.role === 'board');
    if (b.op === 'tft') { const r = await this.tftRun(me, b.body || {}); return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } }); }
    if (b.op === 'tt_rooms') {
      return new Response(JSON.stringify({ ok: true, rooms: this.ttRoomList() }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (b.op === 'ur_post') {
      const nowUr = Date.now();
      for (const [k, v] of this.urRooms) if (nowUr - (v.at || 0) > 20000) this.urRooms.delete(k);
      const d = b.data || {}, code = String(d.code || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
      if (!code) return new Response(JSON.stringify({ error: 'bad_code' }), { status: 400, headers: { 'content-type': 'application/json' } });
      this.urRooms.set(code, { ...d, code, at: nowUr });
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (b.op === 'ur_list') {
      const nowUr = Date.now();
      for (const [k, v] of this.urRooms) if (nowUr - (v.at || 0) > 20000) this.urRooms.delete(k);
      const rooms = Array.from(this.urRooms.values()).sort((a, c) => (c.at || 0) - (a.at || 0));
      return new Response(JSON.stringify({ ok: true, rooms }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (b.op === 'ur_get') {
      const code = String(b.code || '').slice(0, 16), rm = this.urRooms.get(code) || null;
      if (rm && Date.now() - (rm.at || 0) > 20000) { this.urRooms.delete(code); return new Response(JSON.stringify({ ok: true, room: null }), { status: 200, headers: { 'content-type': 'application/json' } }); }
      return new Response(JSON.stringify({ ok: true, room: rm }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const view = () => ({
      open: s.open, topic: s.topic, seq: s.seq, mine: s.counts[me.n] || 0, max: 0, power,
      msgs: s.msgs.map((m) => ({ id: m.id, text: m.text, name: m.anon ? '익명' : m.name, c: m.c, at: m.at, ...(power ? { by: m.name, anon: m.anon } : {}) })),
    });
    const out = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
    if (b.op === 'state') return out(view());
    if (b.op === 'post') {
      if (!s.open) return out({ error: 'closed' }, 403);
      const text = typeof b.text === 'string' ? b.text.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
      if (!text) return out({ error: 'text' }, 400);
      const now = Date.now();
      if (now - (this.last[me.n] || 0) < 800) return out({ error: 'slow' }, 429);
      this.last[me.n] = now; s.seq++; s.counts[me.n] = (s.counts[me.n] || 0) + 1;
      s.msgs.push({ id: s.seq, n: me.n, name: me.name, text, anon: !!b.anon, c: s.seq % BOARD_COLORS, at: now });
      if (s.msgs.length > 500) s.msgs.shift();
      await this.state.storage.put('s', s);
      return out(view());
    }
    if (b.op === 'ctl') {
      if (!power) return out({ error: 'forbidden' }, 403);
      if (b.action === 'open') s.open = true;
      else if (b.action === 'close') s.open = false;
      else if (b.action === 'topic') s.topic = String(b.topic || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      else if (b.action === 'clear') { s.msgs = []; s.counts = {}; s.seq = s.seq + 1; }
      else if (b.action === 'delete') s.msgs = s.msgs.filter((m) => m.id !== b.id);
      else return out({ error: 'bad' }, 400);
      await this.state.storage.put('s', s);
      return out(view());
    }
    // ---- 전자칠판 원격 제어: 관리자·교사가 명령(kcmd)을 올리면 전자칠판이 주기적으로(kpoll) 가져가 실행하고 상태를 알려 줌 ----
    if (b.op === 'khist') {   // 방송 기록: 교사·관리자·전자칠판이 조회
      if (!(me.admin || me.role === 'teacher' || me.role === 'board')) return out({ error: 'forbidden' }, 403);
      if (!this.hist) this.hist = (await this.state.storage.get('khist')) || [];
      return out({ ok: true, list: this.hist.slice(-60).reverse() });
    }
    if (b.op === 'kcmd' || b.op === 'kpoll' || b.op === 'kstate') {
      if (!this.k) this.k = { id: 0, q: [], st: null, ts: 0 };
      const k = this.k, ctl = !!(me.admin || me.role === 'teacher' || (me.role === 'board' && b.cmd === 'jongryesync'));
      const logHist = async (type, id, text, by, img) => { if (!this.hist) this.hist = (await this.state.storage.get('khist')) || []; this.hist.push({ id, type, text, by, at: Date.now(), seenAt: 0, ...(img ? { img } : {}) }); if (this.hist.length > 80) this.hist.splice(0, this.hist.length - 80); await this.state.storage.put('khist', this.hist); };
      if (b.op === 'kcmd') {
        if (!ctl) return out({ error: 'forbidden' }, 403);
        const cmd = String(b.cmd || '').slice(0, 20); if (!/^[a-z]+$/.test(cmd)) return out({ error: 'bad' }, 400);
        k.id = Math.max(Date.now(), (k.id || 0) + 1); const ar = b.args && typeof b.args === 'object' ? b.args : {};
        if (cmd === 'announce') {   // 긴급 방송: 칠판이 꺼져 있다 켜져도 놓치지 않게 따로 보관(기본 30분)해 두고 칠판이 켜지면 받아 감
          const text = String(ar.text || '').trim().slice(0, 300); if (!text) return out({ error: 'bad' }, 400);
          const secs = Math.max(0, Math.min(600, parseInt(ar.secs, 10) || 0)), ttl = Math.max(1, Math.min(180, parseInt(ar.ttl, 10) || 30));
          const img = /^[a-z0-9]{6,24}$/.test(String(ar.img || '')) ? String(ar.img) : '';
          k.ann = { id: k.id, text, secs, sound: ar.sound !== false, by: me.name, at: Date.now(), exp: Date.now() + ttl * 60000, ...(img ? { img } : {}) };
          await logHist('ann', k.id, text, me.name, img);
          return out({ ok: true, id: k.id });
        }
        if (cmd === 'annclear') { k.ann = null; k.annClearAt = Date.now(); return out({ ok: true }); }
        if (cmd === 'notice') {   // 알림 방송: 위쪽 노란 띠로 흐르는 글 + 한 번 읽어 주기(기본 2분). 긴급 방송과 따로 보관
          const text = String(ar.text || '').trim().slice(0, 300); if (!text) return out({ error: 'bad' }, 400);
          const secs = Math.max(20, Math.min(600, parseInt(ar.secs, 10) || 120));
          const img = /^[a-z0-9]{6,24}$/.test(String(ar.img || '')) ? String(ar.img) : '';
          k.ntc = { id: k.id, text, secs, tts: ar.tts !== false, by: me.name, at: Date.now(), exp: Date.now() + Math.max(secs, 1800) * 1000, ...(img ? { img } : {}) };
          await logHist('ntc', k.id, text, me.name, img);
          return out({ ok: true, id: k.id });
        }
        if (cmd === 'ntcclear') { k.ntc = null; return out({ ok: true }); }
        k.q.push({ id: k.id, cmd, args: ar, by: me.name, at: Date.now() }); if (k.q.length > 20) k.q.shift();
        return out({ ok: true, id: k.id });
      }
      if (b.op === 'kpoll') {
        if (me.role !== 'board') return out({ error: 'forbidden' }, 403);
        if (b.apk && typeof b.apk === 'object') k.apk = { ov: !!b.apk.ov, fsi: !!b.apk.fsi, v: Number(b.apk.v) || 0, annSeen: Number(b.apk.annSeen) || 0, ntcSeen: Number(b.apk.ntcSeen) || 0, ovErr: typeof b.apk.ovErr === 'string' ? b.apk.ovErr.slice(0, 120) : '', ovOn: !!b.apk.ovOn, fg: !!b.apk.fg, vol: typeof b.apk.vol === 'number' ? b.apk.vol : null, ip: typeof b.apk.ip === 'string' ? b.apk.ip.slice(0, 45) : '', at: Date.now() };   // 칠판 앱(APK)이 보고하는 권한 상태 (다른 앱이 떠 있을 땐 웹 화면이 멈춰도 앱은 계속 보고함)
        if (b.apk && typeof b.apk === 'object' && (b.apk.annSeen || b.apk.ntcSeen)) {   // 다른 앱이 떠 있어 칠판 웹 화면이 멈춰 있어도, 앱이 방송을 띄웠으면 '표시됨'으로 기록
          if (!this.hist) this.hist = (await this.state.storage.get('khist')) || [];
          let hc2 = false; this.hist.forEach((h) => { if (!h.seenAt && ((h.type === 'ann' && Number(b.apk.annSeen) >= h.id) || (h.type === 'ntc' && Number(b.apk.ntcSeen) >= h.id))) { h.seenAt = Date.now(); hc2 = true; } });
          if (hc2) await this.state.storage.put('khist', this.hist);
        }
        if (b.state && typeof b.state === 'object') {
          k.st = b.state; k.ts = Date.now();
          if (!this.hist) this.hist = (await this.state.storage.get('khist')) || [];
          let hc = false; this.hist.forEach((h) => { if (!h.seenAt && ((h.type === 'ann' && b.state.annSeen >= h.id) || (h.type === 'ntc' && b.state.ntcSeen >= h.id))) { h.seenAt = Date.now(); hc = true; } });   // 칠판이 확인한 방송 표시
          if (hc) await this.state.storage.put('khist', this.hist);
        }
        const now0 = Date.now();
        if (!this.ca) this.ca = (await this.state.storage.get('ca')) || { seq: 0, calls: [], posts: [], ext: null };
        if (!this.extCalls) this.extCalls = [];
        if (!this.extPosts) this.extPosts = [];
        if (!this.extAcked) this.extAcked = {};
        const ca0 = this.ca;
        if (ca0.ext && ca0.ext.cookie && ca0.ext.classId && now0 - (this.extLastFetch || 0) >= extGap(now0)) {
          this.extLastFetch = now0;
          try {
            const mm = await extMessages(this.env, ca0.ext); if (mm.relogged) await this.state.storage.put('ca', ca0); let er = mm.r;   // 세션이 끊기면 저장된 계정으로 자동 재로그인
            { const nc = (er.headers.get('set-cookie') || '').split(';')[0].trim(); if (nc && nc.split('=')[0] === ca0.ext.cookie.split('=')[0] && nc !== ca0.ext.cookie) { ca0.ext.cookie = nc; await this.state.storage.put('ca', ca0); } }   // 선생님 서버가 세션을 갱신해 주면 그대로 이어받아 만료를 늦춤
            if (er.ok && !mm.expired) {
              const ev = await er.json();
              ca0.ext.error = ''; ca0.ext.lastSync = now0;
              this.extCalls = (ev.messages || []).filter((m) => !m.cancelled && !m.acked && m.body).map((m) => ({
                id: 'ext-m-' + m.id, ext: true, rawId: m.id, teacher_name: m.teacher_name || '선생님',
                body: m.body, created: m.created || now0, acked: this.extAcked['m:' + m.id] || 0, cancelled: 0
              }));
              { const mp = extMapPosts(ev, now0); this.extPosts = mp.posts; ca0.ext.diag = { ...mp.diag, msgs: msgDiag(ev) }; }
            } else ca0.ext.error = mm.expired ? (ca0.ext.cred ? (/자동/.test(ca0.ext.error || '') ? ca0.ext.error : '자동 재로그인 대기 중 (1분 안에 다시 시도해요)') : '로그인이 만료됐어요 (다시 연결해 주세요)') : '선생님 서버 응답 오류 (' + er.status + ')';
          } catch { ca0.ext.error = '선생님 서버에 연결하지 못했어요'; }
        }
        const activeCalls = [...(ca0.calls || []), ...(this.extCalls || [])].filter((c) => !c.acked && !c.cancelled && now0 - c.created < 86400e3);
        const activePosts = [...(ca0.posts || []), ...(this.extPosts || [])].filter((p) => !p.expires || p.expires > now0);
        const ringPosts = activePosts.filter((p) => !p.created || now0 - p.created < 600000);   // 게시 공지는 올라온 뒤 10분 안에만 울림(호출이 끝난 뒤 옛 공지가 다시 울리지 않게)
        let caTop = null;
        if (activeCalls.length) {
          const c = activeCalls[0], flat = String(c.body || '').replace(/\s*\n\s*/g, ' ').trim();
          caTop = { sig: 'call:' + c.id + ':' + (c.created || 0), kind: 'call', urgent: true, text: flat, speech: '학생 호출입니다. ' + flat, sound: true, secs: 120 };
        } else if (ringPosts.length) {
          const p = ringPosts[0], flat = (p.urgent ? '[긴급] ' : '') + p.title + (p.body ? ' · ' + String(p.body).replace(/\s*\n\s*/g, ' ').trim() : '');
          caTop = { sig: 'post:' + p.id + ':' + (p.created || 0) + ':' + p.title, kind: 'post', urgent: !!p.urgent, text: flat, speech: (p.urgent ? '긴급 공지입니다. ' : '교실 공지입니다. ') + p.title + (p.body ? '. ' + p.body : ''), sound: p.sound !== false, secs: 120 };
        }
        let bell = null;
        try {
          if (this.env && this.env.CLASS_KV && (!this.bellCache || now0 - this.bellCache.at > 600000)) {
            const rawD = JSON.parse(await this.env.CLASS_KV.get('data') || '{}');
            this.bellCache = { at: now0, weekly: rawD.weekly || null, events: rawD.events || [] };
          }
          if (this.bellCache && this.bellCache.weekly && Array.isArray(this.bellCache.weekly.rows)) {
            const kstNow = new Date(now0 + 9 * 3600e3), isoBell = kstNow.toISOString().slice(0, 10), dowBell = kstNow.getUTCDay();
            const noSch = this.bellCache.events.some((e) => e.noSchool && e.date <= isoBell && isoBell <= (e.end || e.date));
            if (dowBell >= 1 && dowBell <= 5 && !noSch) {
              const nowMin = kstNow.getUTCHours() * 60 + kstNow.getUTCMinutes();
              for (const w of this.bellCache.weekly.rows) {
                const p = String(w.time || '').split(':'); if (p.length !== 2) continue;
                const sMin = (+p[0]) * 60 + (+p[1]);
                if (nowMin >= sMin - 2 && nowMin < sMin) {
                  const cell = w.cells && w.cells[dowBell - 1];
                  const subj = cell ? (cell.k === 'block' ? cell.b + ' 선택' : (cell.t || '')) : '';
                  bell = { sig: isoBell + ':' + w.n, text: '⏰ 2분 뒤 ' + w.n + '교시' + (subj ? '(' + subj + ')' : '') + ' 시작! 자리에 앉아 준비하세요', secs: 110 };
                  break;
                }
              }
            }
          }
        } catch { }
        const ann = k.ann && k.ann.exp > now0 ? k.ann : null, ntc = k.ntc && k.ntc.exp > now0 ? k.ntc : null;
        if (b.since == null) return out({ last: k.id, cmds: [], ann, ntc, ca: caTop, bell });
        return out({ last: k.id, cmds: k.q.filter((c) => c.id > b.since && now0 - c.at < 120000), ann, ntc, ca: caTop, bell });
      }
      if (!ctl) return out({ error: 'forbidden' }, 403);
      return out({ apk: k.apk && Date.now() - k.apk.at < 30000 ? k.apk : null, online: Date.now() - k.ts < 20000, state: k.st, age: k.ts ? Date.now() - k.ts : null, ann: k.ann && k.ann.exp > Date.now() ? k.ann : null, ntc: k.ntc && k.ntc.exp > Date.now() ? k.ntc : null });
    }
    if (b.op === 'out_get') { const l = await this.state.storage.get('out:' + b.date); return out({ list: Array.isArray(l) ? l : null }); }
    if (b.op === 'out_put') { await this.state.storage.put('out:' + b.date, Array.isArray(b.list) ? b.list : []); return out({ ok: true }); }
    if (b.op === 'vote_get' || b.op === 'vote_ctl' || b.op === 'vote_cast') {
      if (this.vote === undefined) this.vote = (await this.state.storage.get('vote')) || null;
      const voteView = () => {
        if (!this.vote) return { ok: true, vote: null };
        const v = this.vote, counts = v.opts.map(() => 0);
        Object.values(v.votes || {}).forEach((idx) => { if (Number.isInteger(idx) && idx >= 0 && idx < counts.length) counts[idx]++; });
        const total = counts.reduce((a, c) => a + c, 0);
        const my = Object.prototype.hasOwnProperty.call(v.votes || {}, String(me.n)) ? v.votes[String(me.n)] : -1;
        return { ok: true, vote: { id: v.id, q: v.q, opts: v.opts, open: !!v.open, counts, total, my, by: v.by, at: v.at } };
      };
      if (b.op === 'vote_get') return out(voteView());
      if (b.op === 'vote_ctl') {
        if (!(me.admin || me.role === 'teacher' || me.role === 'board')) return out({ error: 'forbidden' }, 403);
        if (b.action === 'clear') { this.vote = null; await this.state.storage.put('vote', null); return out(voteView()); }
        if (b.action === 'close') { if (this.vote) { this.vote.open = false; await this.state.storage.put('vote', this.vote); } return out(voteView()); }
        if (b.action === 'reopen') { if (this.vote) { this.vote.open = true; await this.state.storage.put('vote', this.vote); } return out(voteView()); }
        if (b.action === 'start') {
          const q = String(b.q || '').replace(/\s+/g, ' ').trim().slice(0, 120);
          const opts = (Array.isArray(b.opts) ? b.opts : []).map((x) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean).slice(0, 6);
          if (!q || opts.length < 2) return out({ error: 'bad' }, 400);
          this.vote = { id: Date.now(), q, opts, open: true, votes: {}, by: me.name || '', at: Date.now() };
          await this.state.storage.put('vote', this.vote);
          return out(voteView());
        }
        return out({ error: 'bad' }, 400);
      }
      if (b.op === 'vote_cast') {
        if (!this.vote || !this.vote.open) return out({ error: 'closed' }, 400);
        const idx = parseInt(b.idx, 10);
        if (!Number.isInteger(idx) || idx < 0 || idx >= this.vote.opts.length) return out({ error: 'bad' }, 400);
        this.vote.votes = this.vote.votes || {};
        this.vote.votes[String(me.n)] = idx;
        await this.state.storage.put('vote', this.vote);
        return out(voteView());
      }
    }
    if (b.op === 'clean_post') {
      const key = 'clean:' + b.date;
      const log = (await this.state.storage.get(key)) || b.fallback || {};
      if (b.done) log[b.name] = Date.now(); else delete log[b.name];
      await this.state.storage.put(key, log);
      return out({ ok: true, date: b.date, log });
    }
    if (b.op === 'clean_get') {
      const log = await this.state.storage.get('clean:' + b.date);
      return out({ ok: true, log: log || null });
    }
    // ---- 교실 알림 (자체 학생 호출·게시 공지 + 외부 classroom-alert-cloud 웹 연동) ----
    if (b.op && b.op.startsWith('ca_')) {
      if (!this.ca) this.ca = (await this.state.storage.get('ca')) || { seq: 0, calls: [], posts: [], ext: null };
      if (!this.extCalls) this.extCalls = [];
      if (!this.extPosts) this.extPosts = [];
      if (!this.extAcked) this.extAcked = {};
      const ca = this.ca, now = Date.now(), isTeacher = !!(me.admin || me.role === 'teacher');
      const prune = () => {
        ca.calls = (ca.calls || []).filter((c) => now - c.created < 86400e3).slice(-40);
        ca.posts = (ca.posts || []).filter((p) => !p.expires || p.expires > now).slice(-20);
      };
      const extSync = async (force) => {
        if (!ca.ext || !ca.ext.cookie || !ca.ext.classId) return;
        if (!force && now - (this.extLastFetch || 0) < extGap(now)) return;
        this.extLastFetch = now;
        try {
          const mm = await extMessages(this.env, ca.ext); if (mm.relogged) await this.state.storage.put('ca', ca); const r = mm.r;
          { const nc = (r.headers.get('set-cookie') || '').split(';')[0].trim(); if (nc && nc.split('=')[0] === ca.ext.cookie.split('=')[0] && nc !== ca.ext.cookie) { ca.ext.cookie = nc; await this.state.storage.put('ca', ca); } }
          if (mm.expired) { ca.ext.error = ca.ext.cred ? (/자동/.test(ca.ext.error || '') ? ca.ext.error : '자동 재로그인 대기 중 (1분 안에 다시 시도해요)') : '세션 만료 · 교사 도구에서 다시 연결하세요'; await this.state.storage.put('ca', ca); return; }
          if (!r.ok) { ca.ext.error = '연결 오류 (' + r.status + ')'; return; }
          const v = await r.json();
          ca.ext.error = ''; ca.ext.lastSync = now;
          this.extCalls = (v.messages || []).filter((m) => !m.cancelled && !m.acked && m.body).map((m) => ({
            id: 'ext-m-' + m.id, ext: true, rawId: m.id, teacher_name: m.teacher_name || '선생님',
            body: m.body, created: m.created || now, acked: this.extAcked['m:' + m.id] || 0, cancelled: 0
          }));
          { const mp = extMapPosts(v, now); this.extPosts = mp.posts; ca.ext.diag = { ...mp.diag, msgs: msgDiag(v) }; }
        } catch { ca.ext.error = '외부 서버 연결 지연'; }
      };
      const caView = () => ({
        calls: ca.calls, posts: ca.posts,
        extCalls: this.extCalls, extPosts: this.extPosts,
        ext: ca.ext ? {
          connected: true, username: ca.ext.username, userName: ca.ext.userName,
          classId: ca.ext.classId, className: ca.ext.className, classes: ca.ext.classes || [],
          lastSync: ca.ext.lastSync || 0, error: ca.ext.error || '', diag: ca.ext.diag || null, autoLogin: !!ca.ext.cred, reloginOk: ca.ext.reloginOk || 0
        } : { connected: false }
      });
      prune();
      if (b.op === 'ca_state') {
        if (!power) return out({ error: 'forbidden' }, 403);
        if (b.sync) await extSync(!!b.force);
        return out(caView());
      }
      if (b.op === 'ca_call') {
        if (!power) return out({ error: 'forbidden' }, 403);
        if (b.action === 'ack') {
          const idStr = String(b.id || '');
          if (idStr.startsWith('ext-m-')) { this.extAcked['m:' + idStr.slice(6)] = now; this.extCalls = this.extCalls.map((c) => c.id === idStr ? { ...c, acked: now } : c); return out(caView()); }
          const c = ca.calls.find((x) => x.id === b.id); if (c && !c.acked) { c.acked = now; ca.seq++; await this.state.storage.put('ca', ca); }
          return out(caView());
        }
        if (!isTeacher) return out({ error: 'forbidden' }, 403);
        if (b.action === 'cancel') {
          const c = ca.calls.find((x) => x.id === b.id); if (c && !c.cancelled) { c.cancelled = now; ca.seq++; await this.state.storage.put('ca', ca); }
          return out(caView());
        }
        const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
        const student = str(b.student, 30), place = str(b.place, 30), teacher = str(b.teacher, 30) || me.name;
        if (!student || !place) return out({ error: 'missing_fields' }, 400);
        const body = `${student} 학생,\n${place}의 ${teacher} 선생님에게 오세요!`;
        ca.seq++;
        ca.calls.unshift({ id: ca.seq, student, place, teacher_name: teacher, body, created: now, acked: 0, cancelled: 0, by: me.n });
        prune(); await this.state.storage.put('ca', ca);
        let extSent = null;
        if (b.alsoExternal && ca.ext && ca.ext.cookie && ca.ext.classId) {
          try {
            const er = await fetch(`${ca.ext.base}/api/messages`, {
              method: 'POST', headers: { cookie: ca.ext.cookie, 'content-type': 'application/json' },
              body: JSON.stringify({ targets: [ca.ext.classId], body })
            });
            extSent = er.ok;
          } catch { extSent = false; }
        }
        return out({ ...caView(), extSent });
      }
      if (b.op === 'ca_post') {
        if (!isTeacher) return out({ error: 'forbidden' }, 403);
        if (b.action === 'remove') {
          ca.posts = ca.posts.filter((p) => p.id !== b.id); ca.seq++;
          await this.state.storage.put('ca', ca); return out(caView());
        }
        const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
        const title = str(b.title, 80), body = str(b.body, 1000), author = str(b.author, 30) || me.name;
        if (!title) return out({ error: 'title' }, 400);
        let link = str(b.link, 300);
        if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
        try { if (link) new URL(link); } catch { return out({ error: 'bad_link' }, 400); }
        const photo = typeof b.photo === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo) && b.photo.length <= 450000 ? b.photo : '';
        const expMs = Math.max(now + 300e3, Math.min(now + 14 * 86400e3, Number(b.expires) || (now + 3600e3)));
        ca.seq++;
        const photos = (Array.isArray(b.photoIds) ? b.photoIds : []).map(String).filter((x) => /^[a-z0-9]{6,24}$/.test(x)).slice(0, 10);   // 여러 장: 사진은 따로 올려 두고(/api/annimg) 번호만 담음
        const post = { id: ca.seq, title, body, author, urgent: !!b.urgent, sound: b.sound !== false, expires: expMs, link, photo_url: photo, ...(photos.length ? { photos } : {}), created: now };
        ca.posts.unshift(post); prune(); await this.state.storage.put('ca', ca);
        return out(caView());
      }
      if (b.op === 'ca_ext') {
        if (!isTeacher) return out({ error: 'forbidden' }, 403);
        const base = this.env.CA_EXT_BASE || 'https://classroom-alert-school-7b83d2.classroom-alert-cloud.workers.dev';   // CA_EXT_BASE 는 시험용(로컬 가짜 서버)
        if (b.action === 'forget') { if (ca.ext) { delete ca.ext.cred; await this.state.storage.put('ca', ca); } return out(caView()); }   // 저장된 비밀번호만 지움(연동은 유지)
        if (b.action === 'disconnect') {
          ca.ext = null; this.extCalls = []; this.extPosts = [];
          await this.state.storage.put('ca', ca); return out(caView());
        }
        if (b.action === 'class') {
          if (!ca.ext) return out({ error: 'not_connected' }, 400);
          const cid = Number(b.classId), cls = (ca.ext.classes || []).find((x) => x.id === cid);
          if (!cls) return out({ error: 'bad_class' }, 400);
          ca.ext.classId = cls.id; ca.ext.className = cls.name; this.extCalls = []; this.extPosts = [];
          await extSync(true); await this.state.storage.put('ca', ca); return out(caView());
        }
        if (b.action === 'connect') {
          const username = String(b.username || '').trim(), password = String(b.password || '');
          if (!username || !password) return out({ error: '아이디와 비밀번호를 입력하세요' }, 400);
          try {
            const lr = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
            const lj = await lr.json().catch(() => ({}));
            if (!lr.ok) return out({ error: lj.error || '외부 서버 로그인 실패' }, lr.status);
            const rawCookie = lr.headers.get('set-cookie') || '';
            const cookie = rawCookie.split(';')[0].trim();
            if (!cookie) return out({ error: '세션 쿠키를 받지 못했어요' }, 502);
            const mr = await fetch(`${base}/api/me`, { headers: { cookie } });
            const mj = await mr.json().catch(() => null);
            if (!mr.ok || !mj || !mj.classes) return out({ error: '학급 목록을 불러오지 못했어요' }, 502);
            const defCls = mj.classes.find((c) => c.id === mj.user.homeroom) || mj.classes.find((c) => /2학년\s*6반/.test(c.name)) || mj.classes[0];
            ca.ext = { base, cookie, username, userName: mj.user.name || username, classId: defCls ? defCls.id : 0, className: defCls ? defCls.name : '', classes: mj.classes, lastSync: 0, error: '', ...(b.remember ? { cred: await credSeal(this.env, { u: username, p: password }) } : {}) };
            this.extCalls = []; this.extPosts = [];
            await extSync(true); await this.state.storage.put('ca', ca);
            return out(caView());
          } catch { return out({ error: '외부 서버에 연결하지 못했어요' }, 502); }
        }
        return out({ error: 'bad' }, 400);
      }
      if (b.op === 'ca_ext_photo') {
        if (!power || !ca.ext || !ca.ext.cookie) return new Response('not_found', { status: 404 });
        const path = String(b.path || '');
        if (!path.startsWith('/api/')) return new Response('bad', { status: 400 });
        try {
          const pr = await fetch(ca.ext.base + path, { headers: { cookie: ca.ext.cookie } });
          if (!pr.ok) return new Response('upstream', { status: pr.status });
          return new Response(pr.body, { status: 200, headers: { 'content-type': pr.headers.get('content-type') || 'image/jpeg', 'cache-control': 'private, max-age=300' } });
        } catch { return new Response('error', { status: 502 }); }
      }
    }
    return out({ error: 'bad' }, 400);
  }

  // ---- 맞드라이브 탁구: 실시간 1:1 패드 대전 + 전자칠판 중계 방 관리 ----
  ttRoomList() {
    const list = [];
    const now = Date.now();
    for (const r of this.ttRooms.values()) {
      if (now - r.updatedAt > 900000) continue;
      list.push({
        id: r.id,
        status: r.status,
        target: r.target,
        p1: r.p1 ? r.p1.name : '',
        p2: r.p2 ? r.p2.name : '',
        s1: r.s1,
        s2: r.s2,
        rally: r.rally,
        bestRally: r.bestRally,
        maxKmh: r.maxKmh,
        specs: r.specs.size,
        updatedAt: r.updatedAt
      });
    }
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  ttSend(ws, obj) {
    if (!ws) return;
    try { ws.send(JSON.stringify(obj)); } catch {}
  }

  ttSnapshot(r) {
    const sh = r.shot;
    return {
      t: 'st',
      id: r.id,
      st: r.status,
      tg: r.target,
      p1n: r.p1 ? r.p1.name : '대기 중',
      p2n: r.p2 ? r.p2.name : '상대 기다리는 중...',
      s1: r.s1,
      s2: r.s2,
      sv: r.server,
      rl: r.rally,
      br: r.bestRally,
      kmh: Math.round(r.kmh),
      mk: Math.round(r.maxKmh),
      p1x: +((r.p1 ? r.p1.x : 0).toFixed(3)),
      p2x: +((r.p2 ? r.p2.x : 0).toFixed(3)),
      p1s: +(r.p1 && r.p1.swingT > 0 ? r.p1.swingT : 0).toFixed(3),
      p2s: +(r.p2 && r.p2.swingT > 0 ? r.p2.swingT : 0).toFixed(3),
      sh: [
        +(sh.fx.toFixed(3)), +(sh.fy.toFixed(3)),
        +(sh.tx.toFixed(3)), +(sh.ty.toFixed(3)),
        +(sh.t.toFixed(3)), +(sh.dur.toFixed(3)),
        +(sh.arc.toFixed(3)), +(sh.spin.toFixed(2)),
        sh.kind, sh.to, sh.active ? 1 : 0
      ],
      jg: r.judge || '',
      fx: r.fx || '',
      snd: r.snd || '',
      spc: r.specs.size,
      ct: r.countdownT > 0 ? Math.ceil(r.countdownT) : 0,
      w: r.winner || 0,
      r1: r.p1 ? !!r.p1.rematch : false,
      r2: r.p2 ? !!r.p2.rematch : false
    };
  }

  ttBroadcast(r, extra) {
    const snap = extra || this.ttSnapshot(r);
    if (r.p1) this.ttSend(r.p1.ws, snap);
    if (r.p2) this.ttSend(r.p2.ws, snap);
    for (const sws of r.specs) this.ttSend(sws, snap);
    r.fx = '';
    r.snd = '';
    r.judge = '';
  }

  ttResetBall(r, toward) {
    const sy = toward === 2 ? 0.08 : 0.92;
    const ty = toward === 2 ? 0.92 : 0.08;
    r.shot = { fx: 0, fy: sy, tx: 0, ty, t: 0, dur: 1.15, arc: 0.34, spin: 0, kind: 'serve', to: toward, active: false };
    r.judge = '';
  }

  ttLaunchServe(r) {
    const sv = r.server;
    const to = sv === 1 ? 2 : 1;
    const fx = (Math.random() - 0.5) * 0.4;
    const tx = (Math.random() - 0.5) * 0.85;
    const fy = sv === 1 ? 0.06 : 0.94;
    const ty = sv === 1 ? 0.92 : 0.08;
    r.shot = { fx, fy, tx, ty, t: 0, dur: 0.82, arc: 0.35, spin: (Math.random() - 0.5) * 0.4, kind: 'serve', to, active: true };
    if (sv === 1 && r.p1) { r.p1.x = fx; r.p1.swingT = 0.22; }
    if (sv === 2 && r.p2) { r.p2.x = fx; r.p2.swingT = 0.22; }
    r.kmh = 92;
    r.maxKmh = Math.max(r.maxKmh, r.kmh);
    r.snd = 'serve';
    r.fx = (sv === 1 ? (r.p1 ? r.p1.name : 'P1') : (r.p2 ? r.p2.name : 'P2')) + ' 서브!';
    r.judge = '';
  }

  ttStartLoop() {
    if (this.ttTimer) return;
    this.ttTimer = setInterval(() => {
      try { this.ttTick(1 / 30); } catch {}
    }, 33);
  }

  ttStopLoopIfEmpty() {
    if (this.ttRooms.size === 0 && this.ttTimer) {
      clearInterval(this.ttTimer);
      this.ttTimer = null;
    }
  }

  ttCleanupSocket(ws, ctx, soft) {   // soft: 소켓만 끊긴 경우(와이파이 순간 끊김 등) → 경기 중이면 20초 동안 자리를 비워 두고 재접속을 기다림
    const r = ctx.roomId ? this.ttRooms.get(ctx.roomId) : null;
    if (!r) return;
    const pl = ctx.role === 1 ? r.p1 : ctx.role === 2 ? r.p2 : null;
    if (soft && pl && pl.ws === ws && r.status !== 'waiting' && r.status !== 'over') {
      pl.ws = null; pl.dcAt = Date.now(); r.fx = pl.name + ' 연결 끊김… 기다리는 중';
      this.ttBroadcast(r);
      ctx.roomId = null; ctx.role = 0;
      return;
    }
    if (ctx.role === 0) {
      r.specs.delete(ws);
    } else if (ctx.role === 1 && r.p1 && r.p1.ws === ws) {
      r.p1 = null;
      if (r.status === 'waiting') {
        for (const sws of r.specs) this.ttSend(sws, { t: 'closed', msg: '방장이 나갔어요' });
        this.ttRooms.delete(r.id);
      } else if (r.status !== 'over') {
        r.status = 'over';
        r.winner = 2;
        r.fx = '상대방이 나가서 승리!';
        this.ttBroadcast(r);
      }
    } else if (ctx.role === 2 && r.p2 && r.p2.ws === ws) {
      r.p2 = null;
      if (r.status !== 'over') {
        r.status = 'over';
        r.winner = 1;
        r.fx = '상대방이 나가서 승리!';
        this.ttBroadcast(r);
      }
    }
    if (!r.p1 && !r.p2 && r.specs.size === 0) {
      this.ttRooms.delete(r.id);
    }
    ctx.roomId = null;
    ctx.role = 0;
    this.ttStopLoopIfEmpty();
  }

  handleTtSocket(ws, me) {
    const ctx = { roomId: null, role: 0 };
    ws.addEventListener('message', (ev) => {
      let msg = null;
      try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ''); } catch { return; }
      if (!msg || typeof msg.t !== 'string') return;
      const now = Date.now();
      if (msg.t === 'create') {
        this.ttCleanupSocket(ws, ctx);
        const id = 'tt' + (++this.ttSeq).toString(36) + Math.random().toString(36).slice(2, 5);
        const target = msg.target === 11 ? 11 : 7;
        const pName = (typeof msg.name === 'string' && msg.name.trim()) ? msg.name.trim().slice(0, 14) : me.name;
        const room = {
          id, target, status: 'waiting',
          p1: { ws, n: me.n, name: pName, x: 0, swingT: 0, rematch: false },
          p2: null, specs: new Set(),
          s1: 0, s2: 0, server: 1, rally: 0, bestRally: 0, kmh: 0, maxKmh: 0,
          shot: { fx: 0, fy: 0.08, tx: 0, ty: 0.92, t: 0, dur: 1.15, arc: 0.34, spin: 0, kind: 'serve', to: 2, active: false },
          judge: '', fx: '상대를 기다리는 중...', snd: '', countdownT: 0, pointT: 0, winner: 0,
          createdAt: now, updatedAt: now
        };
        this.ttRooms.set(id, room);
        ctx.roomId = id;
        ctx.role = 1;
        this.ttStartLoop();
        this.ttSend(ws, { t: 'joined', role: 1, id, snap: this.ttSnapshot(room) });
        return;
      }
      if (msg.t === 'join') {
        const room = this.ttRooms.get(String(msg.id || ''));
        if (!room || room.status !== 'waiting' || room.p2) {
          this.ttSend(ws, { t: 'err', msg: '이미 시작되었거나 찾을 수 없는 방이에요' });
          return;
        }
        this.ttCleanupSocket(ws, ctx);
        const pName = (typeof msg.name === 'string' && msg.name.trim()) ? msg.name.trim().slice(0, 14) : me.name;
        room.p2 = { ws, n: me.n, name: pName, x: 0, swingT: 0, rematch: false };
        room.status = 'countdown';
        room.countdownT = 1.8;
        room.s1 = 0; room.s2 = 0; room.rally = 0; room.bestRally = 0; room.kmh = 0; room.maxKmh = 0;
        room.server = 1; room.winner = 0; room.updatedAt = now;
        this.ttResetBall(room, 2);
        room.fx = '경기 시작!';
        ctx.roomId = room.id;
        ctx.role = 2;
        this.ttSend(ws, { t: 'joined', role: 2, id: room.id, snap: this.ttSnapshot(room) });
        this.ttBroadcast(room);
        return;
      }
      if (msg.t === 'spectate') {
        const room = this.ttRooms.get(String(msg.id || ''));
        if (!room) {
          this.ttSend(ws, { t: 'err', msg: '종료되었거나 없는 경기예요' });
          return;
        }
        this.ttCleanupSocket(ws, ctx);
        room.specs.add(ws);
        room.updatedAt = now;
        ctx.roomId = room.id;
        ctx.role = 0;
        this.ttSend(ws, { t: 'joined', role: 0, id: room.id, snap: this.ttSnapshot(room) });
        return;
      }
      if (msg.t === 'rejoin') {   // 끊겼던 선수가 같은 방·같은 자리로 복귀
        const room = this.ttRooms.get(String(msg.id || ''));
        const role = room && room.p1 && room.p1.n === me.n ? 1 : room && room.p2 && room.p2.n === me.n ? 2 : 0;
        if (!room || !role || room.status === 'waiting' || room.status === 'over') {
          this.ttSend(ws, { t: 'err', msg: '돌아갈 경기가 없어요 (이미 끝났거나 자리가 없어요)' });
          return;
        }
        const pl = role === 1 ? room.p1 : room.p2;
        if (pl.ws && pl.ws !== ws) { try { pl.ws.close(); } catch {} }
        pl.ws = ws; delete pl.dcAt; pl.tx = pl.x;
        ctx.roomId = room.id; ctx.role = role; room.updatedAt = now;
        room.fx = pl.name + ' 다시 연결됐어요!';
        this.ttSend(ws, { t: 'joined', role, id: room.id, snap: this.ttSnapshot(room) });
        this.ttBroadcast(room);
        return;
      }
      if (msg.t === 'leave') {
        this.ttCleanupSocket(ws, ctx);
        return;
      }
      const room = ctx.roomId ? this.ttRooms.get(ctx.roomId) : null;
      if (!room) return;
      const player = ctx.role === 1 ? room.p1 : ctx.role === 2 ? room.p2 : null;
      if (!player) return;
      if (msg.t === 'shot' && room.status === 'playing' && room.shot.active && ctx.role === room.shot.to) {
        this.ttProcessShot(room, ctx.role, player, msg);
      } else if (msg.t === 'rematch' && room.status === 'over' && room.p1 && room.p2) {
        player.rematch = true;
        if (room.p1.rematch && room.p2.rematch) {
          room.p1.rematch = false; room.p2.rematch = false;
          room.s1 = 0; room.s2 = 0; room.rally = 0; room.bestRally = 0; room.kmh = 0; room.maxKmh = 0;
          room.server = 1; room.winner = 0;
          room.status = 'countdown'; room.countdownT = 1.8;
          this.ttResetBall(room, 2);
          room.fx = '재대결 시작!';
        }
        room.updatedAt = now;
        this.ttBroadcast(room);
      }
    });
    ws.addEventListener('close', () => this.ttCleanupSocket(ws, ctx, true));
    ws.addEventListener('error', () => this.ttCleanupSocket(ws, ctx, true));
  }

  ttProcessShot(r, who, player, msg) {
    const sh = r.shot;
    const srvP = sh.t / Math.max(0.2, sh.dur);
    let effP = srvP;
    if (Number.isFinite(Number(msg.p))) {
      const cp = Number(msg.p);
      effP = Math.max(srvP - 0.14, Math.min(srvP + 0.14, cp));
    }
    if (effP < 0.48) return; // 너무 이른 터치 무시
    const err = Math.abs(effP - 1.0);
    const kind = (msg.kind === 'cut' || msg.kind === 'block') ? msg.kind : 'drive';
    const aim = Math.max(-1, Math.min(1, Number(msg.aim) || 0));
    const spinIn = Math.max(-1, Math.min(1, Number(msg.spin) || 0));

    let nextDur = 0.72, nextArc = 0.34, nextKind = 'drive', nextSpin = spinIn * 0.85, nextKmh = 98;
    if (kind === 'block') {
      if (err > 0.28) return;
      nextDur = 0.72; nextArc = 0.34; nextKind = 'block'; nextSpin = 0;
      nextKmh = 98;
      r.judge = 'BLOCK'; r.fx = '🛡️ 블록!'; r.snd = 'hit';
    } else if (kind === 'cut') {
      if (err <= 0.15) {
        nextDur = 0.92; nextArc = 0.24; nextKind = 'cut'; nextSpin = -0.8; nextKmh = 82;
        r.judge = 'PERFECT!'; r.fx = '🌀 퍼펙트 커트!'; r.snd = 'drive';
      } else if (err <= 0.27) {
        nextDur = 0.84; nextArc = 0.32; nextKind = 'cut'; nextSpin = -0.45; nextKmh = 88;
        r.judge = 'GOOD'; r.fx = '🌀 커트!'; r.snd = 'hit';
      } else if (err <= 0.30) {
        nextDur = 0.88; nextArc = 0.64; nextKind = 'popup'; nextSpin = 0; nextKmh = 72;
        r.judge = effP < 1 ? 'EARLY' : 'LATE'; r.fx = '⚠️ 찬스볼!'; r.snd = 'hit';
      } else {
        return;
      }
    } else {
      if (err <= 0.11) {
        if (sh.kind === 'popup') {
          nextDur = Math.max(0.32, 0.42 - r.rally * 0.01); nextArc = 0.22; nextKind = 'smash';
          nextKmh = Math.round(168 + Math.min(44, r.rally * 3));
          r.judge = 'PERFECT!'; r.fx = '💥 SMASH!'; r.snd = 'smash';
        } else if (sh.kind === 'drive' || sh.kind === 'counter' || sh.kind === 'smash') {
          nextDur = Math.max(0.35, Math.min(0.56, sh.dur * 0.86)); nextArc = 0.26; nextKind = 'counter';
          nextKmh = Math.round(146 + Math.min(50, r.rally * 4));
          r.judge = 'PERFECT!'; r.fx = '🔥 맞드라이브!'; r.snd = 'smash';
        } else {
          nextDur = Math.max(0.40, 0.62 - r.rally * 0.02); nextArc = 0.28; nextKind = 'drive';
          nextKmh = Math.round(124 + Math.min(38, r.rally * 3));
          r.judge = 'PERFECT!'; r.fx = '⚡ 퍼펙트 드라이브!'; r.snd = 'drive';
        }
        nextSpin = spinIn * 1.25;
      } else if (err <= 0.21) {
        nextDur = Math.max(0.44, 0.68 - r.rally * 0.018); nextArc = 0.33; nextKind = 'drive';
        nextKmh = Math.round(110 + Math.min(35, r.rally * 2));
        r.judge = 'GOOD'; r.fx = '⚡ 드라이브'; r.snd = 'drive';
      } else if (err <= 0.30) {
        nextDur = 0.88; nextArc = 0.64; nextKind = 'popup'; nextSpin = 0; nextKmh = 72;
        r.judge = effP < 1 ? 'EARLY' : 'LATE'; r.fx = '⚠️ 뜬 공! 스매시 찬스!'; r.snd = 'hit';
      } else {
        return; // 빗나감
      }
    }

    r.rally++;
    if (r.rally > r.bestRally) r.bestRally = r.rally;
    r.kmh = nextKmh;
    if (r.kmh > r.maxKmh) r.maxKmh = r.kmh;
    player.x = sh.tx;
    player.swingT = 0.26;
    const nextTo = who === 1 ? 2 : 1;
    const nextTy = nextTo === 2 ? 0.92 : 0.08;
    const nextTx = Math.max(-0.82, Math.min(0.82, aim * 0.78));
    r.shot = { fx: sh.tx, fy: sh.ty, tx: nextTx, ty: nextTy, t: 0, dur: nextDur, arc: nextArc, spin: nextSpin, kind: nextKind, to: nextTo, active: true };
    r.updatedAt = Date.now();
    this.ttBroadcast(r);
  }

  ttScorePoint(r, scorer) {
    if (scorer === 1) r.s1++; else r.s2++;
    r.rally = 0; r.kmh = 0;
    r.shot.active = false;
    r.updatedAt = Date.now();
    const winLead = Math.abs(r.s1 - r.s2) >= 2;
    if ((r.s1 >= r.target || r.s2 >= r.target) && winLead) {
      r.status = 'over';
      r.winner = r.s1 > r.s2 ? 1 : 2;
      const wn = r.winner === 1 ? (r.p1 ? r.p1.name : 'P1') : (r.p2 ? r.p2.name : 'P2');
      r.fx = '🏆 ' + wn + ' 승리!';
      r.snd = 'win';
      r.judge = '';
    } else {
      const total = r.s1 + r.s2;
      const deuce = r.s1 >= r.target - 1 && r.s2 >= r.target - 1;
      r.server = deuce ? (total % 2 === 0 ? 1 : 2) : (Math.floor(total / 2) % 2 === 0 ? 1 : 2);
      r.status = 'point';
      r.pointT = 0.85;
      this.ttResetBall(r, r.server === 1 ? 2 : 1);
      const sn = scorer === 1 ? (r.p1 ? r.p1.name : 'P1') : (r.p2 ? r.p2.name : 'P2');
      r.fx = deuce && r.s1 === r.s2 ? '⚖️ 듀스! (' + r.s1 + ':' + r.s2 + ')' : (sn + ' 득점!');
      r.snd = 'point';
      r.judge = 'MISS';
    }
  }

  ttTick(dt) {
    const now = Date.now();
    for (const [id, r] of this.ttRooms) {
      if (now - r.updatedAt > 900000) {
        this.ttRooms.delete(id);
        continue;
      }
      if (r.p1 && r.p1.swingT > 0) r.p1.swingT = Math.max(0, r.p1.swingT - dt);
      if (r.p2 && r.p2.swingT > 0) r.p2.swingT = Math.max(0, r.p2.swingT - dt);
      if (r.status === 'waiting' || r.status === 'over') continue;
      const dcP = r.p1 && !r.p1.ws ? r.p1 : r.p2 && !r.p2.ws ? r.p2 : null;
      if (dcP) {
        if (now - dcP.dcAt > 20000) { r.status = 'over'; r.winner = dcP === r.p1 ? 2 : 1; r.fx = '연결이 끊겨서 상대가 승리!'; this.ttBroadcast(r); }
        else if (((now - dcP.dcAt) / 1000 | 0) !== (((now - dcP.dcAt - 33) / 1000) | 0)) { r.fx = dcP.name + ' 연결 끊김… ' + (20 - ((now - dcP.dcAt) / 1000 | 0)) + '초'; this.ttBroadcast(r); }
        continue;
      }
      if (r.status === 'countdown') {
        r.countdownT -= dt;
        if (r.countdownT <= 0) {
          r.countdownT = 0; r.status = 'playing'; r.updatedAt = now;
          this.ttLaunchServe(r);
        }
        this.ttBroadcast(r);
        continue;
      }
      if (r.status === 'point') {
        r.pointT -= dt;
        if (r.pointT <= 0) {
          r.pointT = 0; r.status = 'playing'; r.updatedAt = now;
          this.ttLaunchServe(r);
        }
        this.ttBroadcast(r);
        continue;
      }
      if (r.shot && r.shot.active) {
        const prevP = r.shot.t / Math.max(0.2, r.shot.dur);
        r.shot.t += dt;
        const curP = r.shot.t / Math.max(0.2, r.shot.dur);
        if (prevP < 0.72 && curP >= 0.72) r.snd = 'bounce';
        if (r.shot.to === 1 && r.p1) r.p1.x += (r.shot.tx - r.p1.x) * Math.min(1, dt * 14);
        if (r.shot.to === 2 && r.p2) r.p2.x += (r.shot.tx - r.p2.x) * Math.min(1, dt * 14);
        if (curP > 1.24) {
          this.ttScorePoint(r, r.shot.to === 1 ? 2 : 1);
        }
      }
      this.ttBroadcast(r);
    }
    this.ttStopLoopIfEmpty();
  }
}

// 모든 응답에 붙이는 기본 보안 헤더 (웹소켓 업그레이드 응답은 건드리지 않음). 마이크는 같은 출처에서만(받아쓰기), 카메라·위치·결제는 끔.
const SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'permissions-policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()',
  'strict-transport-security': 'max-age=31536000'
};
function secure(res) {
  try {
    if (!res || res.status === 101 || res.webSocket) return res;
    const hd = new Headers(res.headers);
    for (const k in SEC_HEADERS) if (!hd.has(k)) hd.set(k, SEC_HEADERS[k]);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: hd });
  } catch { return res; }
}


// 하루 1번(한국시간 새벽 3시대) 핵심 데이터를 7일간 보관되는 백업 키로 복사
async function dailyBackup(env) {
  const kst = new Date(Date.now() + 9 * 3600e3), iso = kst.toISOString().slice(0, 10);
  if (kst.getUTCHours() !== 3 || await env.CLASS_KV.get('backup:' + iso)) return;
  const d = await env.CLASS_KV.get('data');
  if (d) await env.CLASS_KV.put('backup:' + iso, d, { expirationTtl: 7 * 86400 });
}
// 관리자 작업 기록(최근 100건)
async function audit(env, who, what) {
  try { const a = JSON.parse(await env.CLASS_KV.get('audit') || '[]'); a.push({ t: Date.now(), who, what }); await env.CLASS_KV.put('audit', JSON.stringify(a.slice(-100))); } catch (e) {}
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil((async () => { await broadcastPush(env); await dailyPush(env, null, false); try { await dailyBackup(env); } catch (e) {} })()); },   // 30분마다: 각자 정한 시각이 된 사람에게 아침 알림장/저녁 일정 알림
  async fetch(request, env, ctx) { return secure(await this.handle(request, env, ctx)); },
  async handle(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') return json({ ok: true, t: Date.now() });   // 상태 확인용
    if (url.pathname === '/api/clienterr' && request.method === 'POST') {   // 화면에서 난 오류를 모아서 점검할 수 있게 (최근 30건, IP당 제한)
      const ip = request.headers.get('cf-connecting-ip') || 'x';
      if (await limited(env, 'rl:err:' + ip, 20)) return json({ ok: false }, 429);
      const b = await request.json().catch(() => null); if (!b) return json({ ok: false }, 400);
      const e = JSON.parse(await env.CLASS_KV.get('clienterr') || '[]');
      e.push({ t: Date.now(), m: String(b.m || '').slice(0, 300), u: String(b.u || '').slice(0, 120), k: b.k ? 1 : 0 });
      await env.CLASS_KV.put('clienterr', JSON.stringify(e.slice(-30)));
      return json({ ok: true });
    }
    if (url.pathname === '/api/signup' && request.method === 'POST') {   // 다른 반 친구 자유 회원가입 (반·이름·비밀번호)
      const ip = request.headers.get('cf-connecting-ip') || 'x';
      if (await limited(env, 'rl:signup:' + ip, 6)) return json({ error: 'too_many' }, 429);
      let b; try { b = await request.json(); } catch { return json({ error: 'bad' }, 400); }
      const cls = String(b.cls || '').trim().replace(/\s+/g, '').slice(0, 12);
      const name = String(b.name || '').trim().replace(/\s+/g, '').slice(0, 20);
      const pw = String(b.password || '');
      if (!cls || name.length < 2) return json({ error: 'invalid' }, 400);
      if (pw.length < 4 || pw.length > 64) return json({ error: 'weak' }, 400);
      const ext = JSON.parse(await env.CLASS_KV.get('ext_users') || '[]');
      if (ext.some((x) => x.cls === cls && x.name === name)) return json({ error: 'exists' }, 409);
      const n = ext.reduce((m, x) => Math.max(m, x.n || 1000), 1000) + 1;
      await savePw(env, n, pw);
      ext.push({ n, cls, name, role: 'other', at: Date.now() });
      await env.CLASS_KV.put('ext_users', JSON.stringify(ext));
      return json({ ok: true, n, token: await makeToken(env, n, 'full', TTL) });
    }
    if (url.pathname === '/api/login' && request.method === 'POST') {
      const ip = request.headers.get('cf-connecting-ip') || 'x';
      if (await limited(env, 'rl:ip:' + ip, 8)) return json({ error: 'too_many' }, 429);
      let b; try { b = await request.json(); } catch { return json({ error: 'bad' }, 400); }
      const name = String(b.name || '').trim().replace(/\s+/g, ''), num = parseInt(b.number, 10), cls = String(b.cls || '').trim().replace(/\s+/g, '').slice(0, 12), secret = String(b.secret || '');
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      let hit = Number.isFinite(num) ? roster.find((s) => s.n === num && s.name.replace(/\s+/g, '') === name) : null;
      if (!hit) {
        const ext = JSON.parse(await env.CLASS_KV.get('ext_users') || '[]');
        hit = ext.find((s) => s.name === name && ((cls && s.cls === cls) || (Number.isFinite(num) && s.n === num)));
      }
      if (!hit || !secret) return json({ error: 'invalid' }, 401);
      if (await limited(env, 'rl:n:' + hit.n, 10)) return json({ error: 'too_many' }, 429);
      const rec = JSON.parse(await env.CLASS_KV.get('pw:' + hit.n) || 'null');
      if (!rec) { // 첫 로그인: 반 코드 -> 비밀번호 설정 단계
        const code = hit.role === 'teacher' ? env.TEACHER_CODE : hit.role === 'board' ? env.BOARD_CODE : env.CLASS_CODE;   // 교사·전자칠판 계정은 각자 별도 코드로만 만들 수 있음
        if (!code || !safeEq(secret, code)) return json({ error: 'invalid' }, 401);
        return json({ setup: true, token: await makeToken(env, hit.n, 'setup', 600) });
      }
      if (!await checkPw(rec, secret)) return json({ error: 'invalid' }, 401);
      return json({ token: await makeToken(env, hit.n, 'full', hit.role === 'board' ? BOARD_TTL : TTL) });
    }
    if (url.pathname === '/api/setpw' && request.method === 'POST') {
      let b; try { b = await request.json(); } catch { return json({ error: 'bad' }, 400); }
      const p = await verifyToken(env, b.token, 'setup'), pw = String(b.password || '');
      if (!p) return json({ error: 'unauthorized' }, 401);
      if (pw.length < 4 || pw.length > 64) return json({ error: 'weak' }, 400);
      if (await env.CLASS_KV.get('pw:' + p.w)) return json({ error: 'exists' }, 409);
      await savePw(env, p.w, pw);
      const rr = (JSON.parse(await env.CLASS_KV.get('roster') || '[]').find((x) => x.n === p.w) || {}).role;
      return json({ token: await makeToken(env, p.w, 'full', rr === 'board' ? BOARD_TTL : TTL) });
    }
    if (url.pathname === '/api/data' && request.method === 'GET') {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const me = await findUser(env, tok.w);
      if (!me) return json({ error: 'unauthorized' }, 401);
      const d = await personalized(env, me);
      return json(d);
    }
    if (url.pathname === '/api/scores') {
      // 내 점수: 브라우저에서 내 비밀번호로 암호화한 덩어리만 저장 (서버·관리자는 내용을 읽을 수 없음)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      if (tok.w >= 1000) return json({ error: 'forbidden' }, 403);
      const key = 'sc:' + tok.w;
      if (request.method === 'GET') { const v = await env.CLASS_KV.get(key); return json({ blob: v ? JSON.parse(v) : null }); }
      if (request.method === 'PUT') {
        const text = await request.text();
        if (text.length > 16000) return json({ error: 'too_big' }, 413);
        let b; try { b = JSON.parse(text); } catch { return json({ error: 'bad' }, 400); }
        if (typeof b.iv !== 'string' || typeof b.data !== 'string') return json({ error: 'bad' }, 400);
        await env.CLASS_KV.put(key, JSON.stringify({ iv: b.iv, data: b.data }));
        return json({ ok: true });
      }
      return json({ error: 'method' }, 405);
    }
    if (url.pathname === '/api/submit' && request.method === 'POST') {
      // 학생이 보내는 선택과목 목록(글 + 파일 아무 형식): 선생님/운영자가 읽어서 반영
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const text = await request.text();
      if (text.length > 7 * 1024 * 1024) return json({ error: 'too_big' }, 413);
      let b; try { b = JSON.parse(text); } catch { return json({ error: 'bad' }, 400); }
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      const me = roster.find((x) => x.n === tok.w); if (!me) return json({ error: 'unauthorized' }, 401);
      const msg = typeof b.text === 'string' ? b.text.trim().slice(0, 4000) : '';
      const f = b.file && typeof b.file.b64 === 'string' ? b.file : null;
      if (!msg && !f) return json({ error: 'empty' }, 400);
      const mine = await env.CLASS_KV.list({ prefix: 'submit:' + me.n + ':' });
      if (mine.keys.length >= 10) return json({ error: 'limit' }, 429);
      const ts = Date.now(), key = 'submit:' + me.n + ':' + ts;
      let file = null;
      if (f) {
        const bin = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
        if (bin.length > 5 * 1024 * 1024) return json({ error: 'file_big' }, 413);
        const fname = String(f.name || 'file').replace(/[^\w.\-가-힣 ()]/g, '_').slice(0, 80);
        await env.CLASS_KV.put('submitfile:' + me.n + ':' + ts, bin, { metadata: { name: fname, type: String(f.type || '').slice(0, 80) } });
        file = { name: fname, type: String(f.type || '').slice(0, 80), size: bin.length };
      }
      await env.CLASS_KV.put(key, JSON.stringify({ n: me.n, name: me.name, text: msg, file, at: ts }));
      return json({ ok: true });
    }
    if (url.pathname === '/api/classmates' && request.method === 'GET') {   // 쪽지 받는 사람 고르기용 (이름·번호만)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      return json({ students: roster.filter(isStu).map((x) => ({ n: x.n, name: x.name })) });
    }
    if (url.pathname === '/api/msg' && request.method === 'POST') {   // 쪽지 보내기: 학생·관리자·선생님 누구나 (학생→학생). 받는 사람에게만 보임
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      const me = roster.find((x) => x.n === tok.w); if (!me) return json({ error: 'unauthorized' }, 401);
      const b = await request.json().catch(() => ({}));
      const text = typeof b.text === 'string' ? b.text.trim().slice(0, 300) : '';
      if (!text) return json({ error: 'text' }, 400);
      if (me.role === 'board') return json({ error: 'forbidden' }, 403);
      const power = me.admin || me.role === 'teacher';
      const students = roster.filter((x) => isStu(x) && x.n !== me.n);
      const want = b.to === 'all' && power ? students.map((x) => x.n) : (Array.isArray(b.to) ? b.to : []);
      const targets = students.filter((x) => want.includes(x.n));
      if (!targets.length || targets.length > (power ? 40 : 5)) return json({ error: 'to' }, 400);
      if (!power) {   // 하루 쪽지 수 제한 (도배 방지)
        const key = 'rl:msg:' + me.n + ':' + new Date().toISOString().slice(0, 10), used = parseInt(await env.CLASS_KV.get(key) || '0', 10);
        if (used + targets.length > 30) return json({ error: 'too_many' }, 429);
        await env.CLASS_KV.put(key, String(used + targets.length), { expirationTtl: 172800 });
      }
      const at = new Date().toISOString().slice(0, 16);
      for (const t of targets) {
        const ms = JSON.parse(await env.CLASS_KV.get('msg:' + t.n) || '[]');
        ms.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), from: me.role === 'teacher' ? me.name + ' 선생님' : me.name, fromN: me.n, text, at, read: false });
        await env.CLASS_KV.put('msg:' + t.n, JSON.stringify(ms.slice(-20)));
      }
      return json({ ok: true, sent: targets.length });
    }
    if (url.pathname === '/api/msgs-sent' && request.method === 'GET') {   // 내가 보낸 쪽지 (읽음 여부 포함) — 본인이 보낸 것만
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), out = [];
      for (const k of (await env.CLASS_KV.list({ prefix: 'msg:' })).keys) {
        const n = parseInt(k.name.slice(4), 10), st = roster.find((x) => x.n === n);
        for (const m of JSON.parse(await env.CLASS_KV.get(k.name) || '[]')) if (m.fromN === tok.w) out.push({ id: m.id, n, name: st ? st.name : String(n), text: m.text, at: m.at, read: !!m.read });
      }
      out.sort((x, y) => (x.at < y.at ? 1 : -1));
      return json({ msgs: out.slice(0, 40) });
    }
    if (url.pathname === '/api/msg-del' && request.method === 'POST') {   // 내가 보낸 쪽지 지우기
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const b = await request.json().catch(() => ({}));
      const ms = JSON.parse(await env.CLASS_KV.get('msg:' + b.n) || '[]');
      await env.CLASS_KV.put('msg:' + b.n, JSON.stringify(ms.filter((m) => !(m.id === b.id && m.fromN === tok.w))));
      return json({ ok: true });
    }
    if (url.pathname === '/api/clean' && (request.method === 'GET' || request.method === 'POST')) {   // 청소 체크: 전자칠판·교사·관리자가 체크, 교사·관리자가 기록 조회
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !(me0.role === 'board' || me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403);
      const today = env.TODAY_OVERRIDE || kstISO();
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({})), st = roster.find((x) => isStu(x) && x.name === b.name) || (/^chk:\d{1,2}$/.test(String(b.name)) ? { name: String(b.name) } : null);   // 'chk:번호' = 시험 전 점검 체크리스트 항목
        if (!st) return json({ error: 'bad' }, 400);
        const key = 'cleanlog:' + today;
        let log;
        if (env.BOARD) {
          const stub = env.BOARD.get(env.BOARD.idFromName('main'));
          const fallback = JSON.parse(await env.CLASS_KV.get(key) || '{}');
          const dr = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'clean_post', date: today, name: st.name, done: !!b.done, fallback }) });
          const dj = await dr.json(); log = dj.log || {};
          await env.CLASS_KV.put(key, JSON.stringify(log), { expirationTtl: 90 * 86400 });
        } else {
          log = JSON.parse(await env.CLASS_KV.get(key) || '{}');
          if (b.done) log[st.name] = Date.now(); else delete log[st.name];
          await env.CLASS_KV.put(key, JSON.stringify(log), { expirationTtl: 90 * 86400 });
        }
        return json({ ok: true, date: today, log });
      }
      const days = me0.role === 'board' ? 1 : Math.min(31, Math.max(1, parseInt(url.searchParams.get('days'), 10) || 14)), logs = {};
      { const isos = Array.from({ length: days }, (_, i) => addDaysISO(today, -i)), vals = await Promise.all(isos.map((iso) => env.CLASS_KV.get('cleanlog:' + iso))); isos.forEach((iso, i) => { const l = vals[i] ? JSON.parse(vals[i]) : null; if (l && Object.keys(l).length) logs[iso] = l; }); }
      if (env.BOARD) {
        const stub = env.BOARD.get(env.BOARD.idFromName('main'));
        const dr = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'clean_get', date: today }) });
        const dj = await dr.json();
        if (dj && dj.log) { if (Object.keys(dj.log).length) logs[today] = dj.log; else delete logs[today]; }
      }
      if (me0.role !== 'board') Object.keys(logs).forEach((d) => { const l = {}; Object.keys(logs[d]).forEach((n) => { if (!n.startsWith('chk:')) l[n] = logs[d][n]; }); if (Object.keys(l).length) logs[d] = l; else delete logs[d]; });   // 점검 체크리스트 기록은 칠판에서만 사용(교사 청소 기록에 섞이지 않게)
      return json({ today, logs });
    }
    if (url.pathname === '/api/out' && (request.method === 'GET' || request.method === 'POST')) {   // 자습 중 교실 이탈 기록: 전자칠판·교사·관리자
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !(me0.role === 'board' || me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403);
      const today = env.TODAY_OVERRIDE || kstISO(), key = 'outlog:' + today;
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({})), list = await outRead(env, today);
        if (b.op === 'out') {   // 여러 명을 한 번에(names) 또는 한 명(name)
          const names = Array.isArray(b.names) ? b.names.slice(0, 40) : [b.name], reason = String(b.reason || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '사유 없음', now = Date.now();
          const sts = names.map((nm) => roster.find((x) => isStu(x) && x.name === nm)).filter(Boolean);
          if (!sts.length) return json({ error: 'bad' }, 400);
          let added = 0;
          sts.forEach((st, k) => { if (list.some((e) => e.n === st.n && !e.back)) return; list.push({ id: (now % 1e8) * 100 + ((list.length + k) % 100), n: st.n, name: st.name, reason, out: now, back: null, by: me0.name }); added++; });
          if (!added) return json({ error: 'already' }, 409);
        } else if (b.op === 'backall') { const now = Date.now(); list.forEach((e) => { if (!e.back) e.back = now; }); }
        else if (b.op === 'back') { const e = list.find((x) => x.id === b.id); if (!e) return json({ error: 'bad' }, 400); if (!e.back) e.back = Date.now(); }
        else if (b.op === 'del') { const i = list.findIndex((x) => x.id === b.id); if (i < 0) return json({ error: 'bad' }, 400); list.splice(i, 1); }
        else return json({ error: 'bad' }, 400);
        await outWrite(env, today, list);
        return json({ ok: true, today, list });
      }
      const days = me0.role === 'board' ? 1 : Math.min(31, Math.max(1, parseInt(url.searchParams.get('days'), 10) || 14)), logs = {};
      { const isos = Array.from({ length: days }, (_, i) => addDaysISO(today, -i)), vals = await Promise.all(isos.map((iso) => env.CLASS_KV.get('outlog:' + iso))); isos.forEach((iso, i) => { const l = vals[i] ? JSON.parse(vals[i]) : null; if (l && l.length) logs[iso] = l; }); }
      { const tl = await outRead(env, today); if (tl.length) logs[today] = tl; else delete logs[today]; }   // 오늘 것은 Durable Object(즉시 반영)에서
      return json({ today, logs, now: Date.now() });
    }
    if (url.pathname === '/api/out/self' && (request.method === 'GET' || request.method === 'POST')) {   // 자습 중 이탈: 학생이 자기 폰·패드에서 직접 '나가요 / 돌아왔어요' 체크 (본인 것만)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !isStu(me0)) return json({ error: 'forbidden' }, 403);
      const today = env.TODAY_OVERRIDE || kstISO(), list = await outRead(env, today);
      const mine = () => list.filter((e) => e.n === me0.n), open = () => mine().find((e) => !e.back) || null;
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({})), now = Date.now();
        if (await limited(env, 'rl:self:' + me0.n, 12)) return json({ error: 'too_many' }, 429);
        if (b.op === 'out') {
          if (open()) return json({ error: 'already' }, 409);
          const base = b.reason === '기타' ? '기타' : '📖 밖에서 공부', why = String(b.why || '').replace(/\s+/g, ' ').trim().slice(0, 25), reason = (why ? base + ' · ' + why : base).slice(0, 40);
          list.push({ id: (now % 1e8) * 100 + (list.length % 100), n: me0.n, name: me0.name, reason, out: now, back: null, by: me0.name + ' (본인)' });
        } else if (b.op === 'back') { const e = open(); if (!e) return json({ error: 'not_out' }, 409); e.back = now; }
        else return json({ error: 'bad' }, 400);
        await outWrite(env, today, list);
      }
      return json({ ok: true, today, now: Date.now(), out: open(), history: mine().slice(-8) });
    }
    if (url.pathname === '/api/jongrye' && (request.method === 'GET' || request.method === 'POST')) {   // 오늘·지난 종례 안내사항: 누구나 조회, 관리자·교사·전자칠판만 작성(실시간 칠판 반영)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const today = env.TODAY_OVERRIDE || kstISO();
      if (request.method === 'POST') {
        if (!(me0.role === 'teacher' || me0.role === 'board' || me0.admin)) return json({ error: 'forbidden' }, 403);
        const b = await request.json().catch(() => ({}));
        const date = typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : today;
        const text = String(b.text || '').replace(/\r\n/g, '\n').trim().slice(0, 800);
        const key = 'jongrye:' + date;
        let rec = null;
        if (b.summarize) {   // 조회/종례 끝: 저장된 말씀을 학생용 요약(글머리)으로 정리해 같은 기록에 붙임
          const cur = JSON.parse(await env.CLASS_KV.get(key) || 'null');
          if (!cur || !cur.text) return json({ ok: true, today, date, rec: cur || null });
          let lines = [];
          if (cur.text.replace(/\s+/g, '').length < 20) lines = cur.text.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6);   // 너무 짧으면 그대로
          else if (env.AI) {
            try {
              const r = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', { max_tokens: 400, temperature: 0.2, messages: [
                { role: 'system', content: '너는 학교 담임 선생님의 조회·종례 말씀(음성 받아쓰기라 오타가 있을 수 있음)을 학생들이 볼 안내로 요약한다.\n규칙: 1) 말씀에 있는 내용만 쓰고 절대 지어내지 않는다. 2) 날짜·시간·과목·제출물·준비물·장소는 반드시 유지한다. 3) 잡담·반복·불필요한 말은 뺀다. 4) 핵심만 3~6줄, 한 줄 50자 이내, 간결하게. 5) 한국어. 6) 각 줄은 "- "로 시작하고 다른 설명은 쓰지 않는다.' },
                { role: 'user', content: cur.text.slice(0, 1200) }] });
              lines = parseSummary(r && (r.response || r.result || ''));
            } catch (e) { lines = []; }
          }
          let how = 'ai';
          if (!lines.length) { lines = ruleSummary(cur.text); how = 'rule'; }   // AI가 안 될 때도 요약 기록은 남김
          if (!lines.length) return json({ error: 'ai_fail', rec: cur }, 502);
          const kind = b.kind === 'jo' ? 'jo' : 'jong', hist = Array.isArray(cur.hist) ? cur.hist.slice(-6) : [];
          hist.push({ kind, text: cur.text, summary: { lines, at: Date.now(), how }, at: Date.now() });   // 끝낸 조회/종례는 기록 칸으로 옮기고, 진행 중 안내사항은 비워 다음(종례)을 새로 시작
          rec = { text: '', by: me0.name, at: Date.now(), hist };
          await env.CLASS_KV.put(key, JSON.stringify(rec), { expirationTtl: 180 * 86400 });
          if (date === today && env.BOARD) {
            const stub = env.BOARD.get(env.BOARD.idFromName('main'));
            await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'kcmd', cmd: 'jongryesync', args: { date, rec }, me: { n: me0.n, name: me0.name, role: me0.role || 'student', admin: !!me0.admin } }) });
          }
          return json({ ok: true, today, date, rec });
        }
        const prev = JSON.parse(await env.CLASS_KV.get(key) || 'null'), keepHist = prev && Array.isArray(prev.hist) && prev.hist.length ? prev.hist : null;   // 끝낸 조회/종례 기록은 유지
        if (!text && !keepHist) await env.CLASS_KV.delete(key);
        else { rec = { text, by: me0.name, at: Date.now(), ...(keepHist ? { hist: keepHist } : {}) }; await env.CLASS_KV.put(key, JSON.stringify(rec), { expirationTtl: 180 * 86400 }); }
        if (date === today && env.BOARD) {
          const stub = env.BOARD.get(env.BOARD.idFromName('main'));
          await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'kcmd', cmd: 'jongryesync', args: { date, rec }, me: { n: me0.n, name: me0.name, role: me0.role || 'student', admin: !!me0.admin } }) });
        }
        return json({ ok: true, today, date, rec });
      }
      const days = Math.min(45, Math.max(1, parseInt(url.searchParams.get('days'), 10) || 30)), logs = {};
      const isos = Array.from({ length: days }, (_, i) => addDaysISO(today, -i)), vals = await Promise.all(isos.map((iso) => env.CLASS_KV.get('jongrye:' + iso)));   // 병렬 조회(순차 45번이던 것을 한 번에)
      isos.forEach((iso, i) => { const r = vals[i] ? JSON.parse(vals[i]) : null; if (r && (r.text || (r.hist && r.hist.length))) logs[iso] = r; });
      return json({ ok: true, today, logs });
    }
    if (url.pathname === '/api/dday' && (request.method === 'GET' || request.method === 'POST')) {   // 디데이 목록: 로그인한 누구나 조회, 교사·관리자·전자칠판만 추가/삭제
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      let list = JSON.parse(await env.CLASS_KV.get('dday') || '[]');
      if (request.method === 'POST') {
        if (!(me0.role === 'teacher' || me0.role === 'board' || me0.admin)) return json({ error: 'forbidden' }, 403);
        const b = await request.json().catch(() => ({}));
        if (b.op === 'del') { list = list.filter((x) => x.id !== String(b.id)); }
        else {
          const label = String(b.label || '').replace(/\s+/g, ' ').trim().slice(0, 20), date = String(b.date || ''), time = /^\d{2}:\d{2}$/.test(String(b.time || '')) ? String(b.time) : '00:00', emoji = String(b.emoji || '').slice(0, 4);
          if (!label || !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) return json({ error: 'bad' }, 400);
          if (list.length >= 20) return json({ error: 'too_many' }, 400);
          list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label, date, time, emoji, by: me0.name });
        }
        await env.CLASS_KV.put('dday', JSON.stringify(list));
      }
      return json({ ok: true, list });
    }
    if (url.pathname === '/api/vote' && (request.method === 'GET' || request.method === 'POST')) {   // 📊 실시간 1초 퀵 투표: 누구나 조회·투표, 교사·관리자·전자칠판이 시작·마감·종료
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
      const op = request.method === 'GET' ? 'vote_get' : (body.action === 'cast' ? 'vote_cast' : 'vote_ctl');
      const stub = env.BOARD.get(env.BOARD.idFromName('class26'));
      const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ ...body, op, me: { n: me0.n, name: me0.name, role: me0.role, admin: !!me0.admin } }) });
      return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/cheer/pub' && (request.method === 'GET' || request.method === 'POST')) {   // 💌 로그인 없이 응원 쓰기/보기 (선생님께 링크만 드리면 됨). 지우기는 불가, 같은 기기는 10분에 5개까지
      let list = JSON.parse(await env.CLASS_KV.get('cheer') || '[]');
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({}));
        const text = String(b.text || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3000), from = String(b.from || '').replace(/\s+/g, ' ').trim().slice(0, 30);
        if (!text || !from) return json({ error: 'bad' }, 400);
        if (/https?:\/\/|www\.|\.(com|net|kr|io)\b/i.test(text)) return json({ error: 'link' }, 400);   // 로그인 없이 쓰는 곳이라 링크는 막음
        if (list.some((x) => x.text === text && Date.now() - x.at < 600000)) return json({ error: 'dup' }, 409);
        const ipb = new TextEncoder().encode((request.headers.get('cf-connecting-ip') || 'x') + 'cheer'), ip = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', ipb))).slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('');
        if (list.filter((x) => x.ip === ip && Date.now() - x.at < 600000).length >= 5) return json({ error: 'slow' }, 429);
        list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, from, n: -1, ip, at: Date.now(), hue: Math.floor(Math.random() * 360), teacher: false });
        if (list.length > 150) list = list.slice(-150);
        await env.CLASS_KV.put('cheer', JSON.stringify(list));
      }
      const qid = url.searchParams.get('id') || '', qfrom = (url.searchParams.get('from') || '').trim().toLowerCase();   // 편지 링크용: 글 하나(id) 또는 보낸 사람 이름(일부)으로 골라 보기
      if (qid) list = list.filter((x) => x.id === qid); else if (qfrom) list = list.filter((x) => String(x.from || '').toLowerCase().includes(qfrom));
      return json({ ok: true, list: list.map((x) => ({ id: x.id, text: x.text, from: x.from, at: x.at, hue: x.hue, teacher: !!x.teacher })) });
    }
    if (url.pathname === '/api/cheer' && (request.method === 'GET' || request.method === 'POST')) {   // 💌 기말고사 응원 한마디: 로그인한 누구나 쓰기·보기, 본인 글 또는 교사·관리자·칠판은 삭제
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      let list = JSON.parse(await env.CLASS_KV.get('cheer') || '[]');
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({})), mgr = !!(me0.role === 'teacher' || me0.role === 'board' || me0.admin);
        if (b.op === 'del') { const t = list.find((x) => x.id === String(b.id)); if (t && (mgr || t.n === me0.n)) list = list.filter((x) => x.id !== t.id); else if (t) return json({ error: 'forbidden' }, 403); }
        else {
          const text = String(b.text || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3000), from = String(b.from || '').replace(/\s+/g, ' ').trim().slice(0, 30) || me0.name;
          if (!text) return json({ error: 'bad' }, 400);
          if (list.some((x) => x.n === me0.n && x.text === text && Date.now() - x.at < 600000)) return json({ error: 'dup' }, 409);   // 같은 글을 10분 안에 또 올리는 것 막기
          const mine = list.filter((x) => x.n === me0.n && Date.now() - x.at < 600000).length;
          if (mine >= 5 && !mgr) return json({ error: 'slow' }, 429);   // 10분에 5개까지(도배 방지)
          list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, from, n: me0.n, at: Date.now(), hue: Math.floor(Math.random() * 360), teacher: !!(me0.role === 'teacher') });
          if (list.length > 150) list = list.slice(-150);
        }
        await env.CLASS_KV.put('cheer', JSON.stringify(list));
      }
      return json({ ok: true, list: list.map((x) => ({ id: x.id, text: x.text, from: x.from, at: x.at, hue: x.hue, teacher: !!x.teacher, mine: x.n === me0.n })), me: me0.name });
    }
    if (url.pathname === '/api/annimg' && (request.method === 'GET' || request.method === 'POST')) {   // 📷 사진 공지: 교사·관리자가 올린 사진(작게 줄인 JPEG)을 3일간 보관, 로그인한 사람(칠판 포함)이 볼 수 있음
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      if (request.method === 'GET') {
        const id = url.searchParams.get('id') || ''; if (!/^[a-z0-9]{6,24}$/.test(id)) return json({ error: 'bad' }, 400);
        const v = await env.CLASS_KV.get('annimg:' + id); if (!v) return json({ error: 'not_found' }, 404);
        const bin = Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' } });
      }
      if (!(me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403);
      const b = await request.json().catch(() => ({})), m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.data || ''));
      if (!m || m[1].length > 900000) return json({ error: 'bad' }, 400);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await env.CLASS_KV.put('annimg:' + id, m[1], { expirationTtl: 15 * 86400 });   // 게시 공지는 최대 14일 게시되므로 그보다 길게 보관
      return json({ ok: true, id });
    }
    if (url.pathname === '/api/seats' && (request.method === 'GET' || request.method === 'POST')) {   // 🪑 칠판 자리 배치를 서버에도 저장(칠판 기기를 초기화해도 복구)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !(me0.role === 'board' || me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403);
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({})), sx = b.seats;
        if (!Array.isArray(sx) || sx.length !== 3 || !sx.every((c) => Array.isArray(c) && c.length <= 8 && c.every((r) => Array.isArray(r) && r.length === 2 && r.every((n) => n === null || (typeof n === 'string' && n.length <= 12))))) return json({ error: 'bad' }, 400);
        const rec = { seats: sx, at: Date.now(), by: me0.name }; await env.CLASS_KV.put('seats', JSON.stringify(rec)); return json({ ok: true, ...rec });
      }
      return json({ ok: true, ...(JSON.parse(await env.CLASS_KV.get('seats') || 'null') || {}) });
    }
    if (url.pathname === '/api/export' && request.method === 'GET') {   // 💾 관리자 백업: 응원·랭킹·디데이·자리·청소 기록·시험 데이터를 한 번에 JSON 으로 (명단·비밀번호는 제외)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !me0.admin) return json({ error: 'forbidden' }, 403);
      const g = async (k) => JSON.parse((await env.CLASS_KV.get(k)) || 'null');
      const today = env.TODAY_OVERRIDE || kstISO(), logs = {};
      for (let i = 0; i < 30; i++) { const iso = addDaysISO(today, -i), l = await g('cleanlog:' + iso); if (l && Object.keys(l).length) logs[iso] = l; }
      const out = { exportedAt: new Date().toISOString(), data: await g('data'), cheer: await g('cheer'), dday: await g('dday'), seats: await g('seats'), rank: { circle: await g('rank:circle'), seq: await g('rank:seq'), brick: await g('rank:brick'), swipe: await g('rank:swipe') }, cleanlog: logs };
      return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="class26-backup-' + today + '.json"', 'cache-control': 'no-store' } });
    }
    // ---- 🗂 학급 정보(한마디·생일·1인 1역) · 🖼 학급 앨범 · 📊 우리 반 기록 ----
    if (url.pathname === '/api/classinfo' || url.pathname === '/api/album' || url.pathname === '/api/summary') {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const mgr = !!(me0.role === 'teacher' || me0.admin), g = async (k) => JSON.parse((await env.CLASS_KV.get(k)) || 'null');
      const clean = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
      if (url.pathname === '/api/classinfo') {
        if (request.method === 'POST') {
          if (!mgr) return json({ error: 'forbidden' }, 403);
          const b = await request.json().catch(() => ({})), cur = (await g('classinfo')) || {};
          if (b.quote !== undefined) cur.quote = clean(b.quote, 120);
          if (Array.isArray(b.birthdays)) cur.birthdays = b.birthdays.slice(0, 40).map((x) => ({ name: clean(x && x.name, 12), md: /^\d{1,2}-\d{1,2}$/.test(String(x && x.md)) ? String(x.md).split('-').map((n) => n.padStart(2, '0')).join('-') : '' })).filter((x) => x.name && x.md);
          if (Array.isArray(b.roles)) cur.roles = b.roles.slice(0, 30).map((x) => ({ role: clean(x && x.role, 16), who: (Array.isArray(x && x.who) ? x.who : []).slice(0, 6).map((n) => clean(n, 8)).filter(Boolean) })).filter((x) => x.role);
          cur.at = Date.now(); await env.CLASS_KV.put('classinfo', JSON.stringify(cur)); return json({ ok: true, ...cur });
        }
        return json({ ok: true, ...((await g('classinfo')) || {}) });
      }
      if (url.pathname === '/api/album') {
        const list = (await g('albumlist')) || [];
        if (request.method === 'GET') {
          const img = url.searchParams.get('img');
          if (img) { if (!/^[a-z0-9]{6,24}$/.test(img)) return json({ error: 'bad' }, 400); const v = await env.CLASS_KV.get('album:' + img); if (!v) return json({ error: 'not_found' }, 404); return new Response(Uint8Array.from(atob(v), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' } }); }
          return json({ ok: true, list });
        }
        if (!mgr) return json({ error: 'forbidden' }, 403);
        const b = await request.json().catch(() => ({}));
        if (b.op === 'del') { const id = String(b.id || ''); if (list.some((x) => x.id === id)) { await env.CLASS_KV.delete('album:' + id); const nl = list.filter((x) => x.id !== id); await env.CLASS_KV.put('albumlist', JSON.stringify(nl)); return json({ ok: true, list: nl }); } return json({ ok: true, list }); }
        const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.data || ''));
        if (!m || m[1].length > 900000) return json({ error: 'bad' }, 400);
        if (list.length >= 60) return json({ error: 'full' }, 400);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        await env.CLASS_KV.put('album:' + id, m[1]); list.unshift({ id, cap: clean(b.cap, 40), at: Date.now(), by: me0.name }); await env.CLASS_KV.put('albumlist', JSON.stringify(list));
        return json({ ok: true, id, list });
      }
      // 📊 우리 반 기록: 지금까지 서버에 남아 있는 것만 모아서 보여 줌
      const today = env.TODAY_OVERRIDE || kstISO(), cl = { days: 0, check: 0 };
      for (let i = 0; i < 90; i++) { const l = await g('cleanlog:' + addDaysISO(today, -i)); if (l) { const names = Object.keys(l).filter((n) => !n.startsWith('chk:')); if (names.length) { cl.days++; cl.check += names.length; } } }
      const rk = async (k) => ((await g('rank:' + k)) || [])[0] || null, cheer = (await g('cheer')) || [], album = (await g('albumlist')) || [], ci = (await g('classinfo')) || {};
      return json({ ok: true, today, cheer: { count: cheer.length, teacher: cheer.filter((x) => x.teacher).length }, clean: cl, rank: { circle: await rk('circle'), seq: await rk('seq'), brick: await rk('brick'), swipe: await rk('swipe') }, album: album.length, birthdays: (ci.birthdays || []).length, students: roster.filter((x) => isStu(x)).length });
    }
    if (url.pathname === '/api/stt' && request.method === 'POST') {   // 받아쓰기(고정밀): 전자칠판이 보낸 짧은 음성 조각 → 글자 (Workers AI Whisper). 소리는 저장하지 않음
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0 || !(me0.role === 'board' || me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403);
      if (!env.AI) return json({ error: 'no_ai' }, 501);
      const buf = new Uint8Array(await request.arrayBuffer());
      if (buf.length < 600 || buf.length > 1.6e6) return json({ error: 'size' }, 400);
      try {
        let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        // 프롬프트(initial_prompt)에 단어를 넣으면 조용하거나 잡음일 때 그 단어를 그대로 되풀이하는 일이 있어서 넣지 않음. 대신 무음 구간 제거·반복 억제 옵션을 켬
        const base = { audio: btoa(bin), language: 'ko' };
        let r; try { r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { ...base, vad_filter: true, condition_on_previous_text: false, no_speech_threshold: 0.6, compression_ratio_threshold: 2.2 }); }
        catch (e1) { r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', base); }   // 옵션을 못 받는 경우 기본으로 다시
        let text = String((r && r.text) || '').replace(/\s+/g, ' ').trim();
        if (text.length < 40 && /(시청해 ?주셔서|구독|좋아요|알림 ?설정|자막|한글자막|번역|MBC|SBS|KBS|뉴스입니다|다음 영상|이 영상|영상 시청|^감사합니다\.?$|^아\.?$|^음\.?$)/.test(text)) text = '';   // 조용할 때 Whisper가 지어내는 대표 문구 제거   // 무음에서 Whisper가 지어내는 문구 제거
        { const w = text.split(' ').filter(Boolean); if (w.length >= 4) { const u = new Set(w); if (u.size / w.length < 0.5) text = ''; } }   // 같은 말만 반복되는 문장은 환각으로 보고 버림
        { const sents = text.split(/(?<=[.?!])\s+/).filter(Boolean); if (sents.length >= 3 && new Set(sents).size === 1) text = ''; }
        return json({ ok: true, text });
      } catch (e) { return json({ error: 'ai_fail', msg: String(e && e.message || e).slice(0, 120) }, 502); }
    }
    if ((url.pathname === '/api/rank/circle' || url.pathname === '/api/rank/seq' || url.pathname === '/api/rank/brick' || url.pathname === '/api/rank/swipe') && (request.method === 'GET' || request.method === 'POST')) {
      const rk = url.pathname === '/api/rank/seq' ? 'seq' : url.pathname === '/api/rank/brick' ? 'brick' : url.pathname === '/api/rank/swipe' ? 'swipe' : 'circle', rkMax = rk === 'seq' ? 99 : rk === 'brick' ? 999999 : rk === 'swipe' ? 9999 : 100;   // 원 그리기 랭킹: 최고 기록을 깰 때마다 이름과 함께 기록 (로그인한 누구나 조회·기록, 초기화는 교사·관리자)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      let list = JSON.parse(await env.CLASS_KV.get('rank:' + rk) || '[]');
      if (request.method === 'POST') {
        const b = await request.json().catch(() => ({}));
        if (b.op === 'reset') { if (!(me0.role === 'teacher' || me0.admin)) return json({ error: 'forbidden' }, 403); list = []; await env.CLASS_KV.put('rank:' + rk, '[]'); return json({ ok: true, list }); }
        const acc = rk === 'seq' || rk === 'brick' || rk === 'swipe' ? Math.round(Number(b.acc)) : Math.round(Number(b.acc) * 10) / 10, name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 10);
        if (!name || !(acc > 0 && acc <= rkMax)) return json({ error: 'bad' }, 400);
        if (list.length >= 20 && acc <= list[19].acc) return json({ error: 'not_record', list }, 409);   // 20등 안에 드는 기록까지 보관(5등에서 밀려도 아래 순위로 계속 보임)
        list.unshift({ name, acc, at: Date.now() }); list.sort((a, b) => b.acc - a.acc || b.at - a.at); list = list.slice(0, 20);
        await env.CLASS_KV.put('rank:' + rk, JSON.stringify(list));
        return json({ ok: true, list });
      }
      return json({ ok: true, list });
    }
    if (url.pathname === '/api/tft/ws' && request.headers.get('Upgrade') === 'websocket' && env.BOARD) {   // 실시간 연결 (HTTP 폴링 대신)
      const tok = await verifyToken(env, url.searchParams.get('t') || '', 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const me0 = await findUser(env, tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const dispName = me0.role === 'other' && me0.cls ? me0.cls + ' ' + me0.name : me0.name;
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      return stub.fetch('https://board/?op=tft_ws&n=' + encodeURIComponent(me0.n) + '&name=' + encodeURIComponent(dispName) + '&power=' + ((me0.admin || me0.role === 'teacher' || me0.role === 'board') ? 1 : 0), { headers: { Upgrade: 'websocket' } });
    }
    if (url.pathname === '/api/tft/room' && request.method === 'POST' && env.BOARD) {   // 수강신청 체스 방: 대기실·라운드 진행·상대 배정 (Durable Object 메모리, 같은 시드로 겨루기)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const me0 = await findUser(env, tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const dispName = me0.role === 'other' && me0.cls ? me0.cls + ' ' + me0.name : me0.name;
      const body = await request.json().catch(() => ({})), stub = env.BOARD.get(env.BOARD.idFromName('main'));
      const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'tft', me: { n: me0.n, name: dispName, power: !!(me0.admin || me0.role === 'teacher' || me0.role === 'board') }, body }) });
      return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } });
    }
    if (url.pathname === '/api/pins' && request.method === 'POST') {   // 일정을 내 알림장에 담기/빼기
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      if (tok.w >= 1000) return json({ error: 'forbidden' }, 403);
      const b = await request.json().catch(() => ({})), data = JSON.parse(await env.CLASS_KV.get('data') || '{}');
      const ok = typeof b.key === 'string' && (data.events || []).some((e) => e.date && e.date + '|' + e.title === b.key);
      if (!ok) return json({ error: 'bad' }, 400);
      let pins = JSON.parse(await env.CLASS_KV.get('pins:' + tok.w) || '[]').filter((x) => x !== b.key);
      if (b.on) pins.push(b.key);
      pins = pins.slice(-40);
      await env.CLASS_KV.put('pins:' + tok.w, JSON.stringify(pins));
      return json({ ok: true, pins });
    }
    if (url.pathname === '/api/tt/ws' && env.BOARD) {   // 맞드라이브 탁구 실시간 WebSocket (방 생성/참가/관전)
      if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'upgrade_required' }, 426);
      const qtok = url.searchParams.get('token') || '';
      const tok = await verifyToken(env, qtok, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const me0 = await findUser(env, tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const dispName = me0.role === 'other' && me0.cls ? me0.cls + ' ' + me0.name : (me0.name || '학생');
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      const du = new URL('https://board/');
      du.searchParams.set('op', 'tt_ws');
      du.searchParams.set('n', String(me0.n));
      du.searchParams.set('name', dispName);
      du.searchParams.set('role', me0.role === 'other' ? 'student' : (me0.role || 'student'));
      return stub.fetch(du.toString(), { headers: request.headers });
    }
    if (url.pathname.startsWith('/api/unrailed/') && env.BOARD) {
      const urCors = {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type, Authorization',
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store'
      };
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: urCors });
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      if (url.pathname === '/api/unrailed/state' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'ur_post', data: body }) });
        return new Response(await r.text(), { status: r.status, headers: urCors });
      }
      if (url.pathname === '/api/unrailed/rooms' && request.method === 'GET') {
        const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'ur_list' }) });
        return new Response(await r.text(), { status: r.status, headers: urCors });
      }
      if (url.pathname === '/api/unrailed/room' && request.method === 'GET') {
        const code = url.searchParams.get('code') || '';
        const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'ur_get', code }) });
        return new Response(await r.text(), { status: r.status, headers: urCors });
      }
    }
    if (url.pathname === '/api/tt/rooms' && request.method === 'GET' && env.BOARD) {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'tt_rooms' }) });
      return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if ((url.pathname.startsWith('/api/board/') || url.pathname.startsWith('/api/kiosk/') || url.pathname.startsWith('/api/ca/')) && env.BOARD) {   // 수업 의견 보드 · 전자칠판 리모컨 · 교실 알림
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), me0 = roster.find((x) => x.n === tok.w);
      if (!me0) return json({ error: 'unauthorized' }, 401);
      const meObj = { n: me0.n, name: me0.name, role: me0.role === 'teacher' ? 'teacher' : me0.role === 'board' ? 'board' : 'student', admin: !!me0.admin };
      const stub = env.BOARD.get(env.BOARD.idFromName('main'));
      if (url.pathname.startsWith('/api/ca/')) {
        const sub = url.pathname.slice('/api/ca/'.length);
        if (sub === 'ext-photo' && request.method === 'GET') {
          return stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ op: 'ca_ext_photo', path: url.searchParams.get('path') || '', me: meObj }) });
        }
        const allowed = { state: 'GET', call: 'POST', post: 'POST', ext: 'POST' };
        if (!allowed[sub] || request.method !== allowed[sub]) return json({ error: 'not_found' }, 404);
        const body = request.method === 'POST' ? await request.json().catch(() => ({})) : { sync: url.searchParams.get('sync') === '1', force: url.searchParams.get('force') === '1' };
        const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ ...body, op: 'ca_' + sub, me: meObj }) });
        return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
      }
      const isK = url.pathname.startsWith('/api/kiosk/'), act = isK ? 'k' + url.pathname.slice('/api/kiosk/'.length) : url.pathname.slice('/api/board/'.length), body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
      if (!(isK ? ['kcmd', 'kpoll', 'kstate', 'khist'] : ['state', 'post', 'ctl']).includes(act)) return json({ error: 'not_found' }, 404);
      if (isK && request.method !== 'POST') return json({ error: 'not_found' }, 404);
      const r = await stub.fetch('https://board/', { method: 'POST', body: JSON.stringify({ ...body, op: act, me: meObj }) });
      return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/push/key' && request.method === 'GET') return json({ key: env.VAPID_PUBLIC || '' });
    if (url.pathname.startsWith('/api/push/') && request.method === 'POST') {   // 푸시 알림 구독 관리 (로그인한 학생만)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const b = await request.json().catch(() => ({})), key = 'push:' + tok.w, rec = JSON.parse(await env.CLASS_KV.get(key) || '{"subs":[]}'), act = url.pathname.slice('/api/push/'.length);
      if (act === 'subscribe') {
        const s = b.sub;
        if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 600 || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return json({ error: 'bad' }, 400);
        rec.subs = (rec.subs || []).filter((x) => x.endpoint !== s.endpoint);
        rec.subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, at: Date.now() });
        rec.subs = rec.subs.slice(-3); delete rec.off; rec.everOn = true;   // 한 번이라도 켠 적이 있으면 이후 끄는 건 자유
        await env.CLASS_KV.put(key, JSON.stringify(rec));
        return json({ ok: true });
      }
      if (act === 'status') return json({ ok: true, subs: (rec.subs || []).length, opts: { daily: true, eve: true, ...PUSH_DEFAULT, ...(rec.opts || {}) } });
      if (act === 'opts') {
        rec.opts = { daily: true, eve: true, ...PUSH_DEFAULT, ...(rec.opts || {}) };
        for (const k of ['daily', 'eve']) if (typeof b[k] === 'boolean') rec.opts[k] = b[k];
        for (const k of ['dailyAt', 'eveAt']) if (validAt(k, b[k])) { rec.opts[k] = b[k]; if (rec.last) delete rec.last[k.replace('At', '')]; }   // 시각을 바꾸면 오늘 분을 다시 받을 수 있게
        await env.CLASS_KV.put(key, JSON.stringify(rec));
        return json({ ok: true, opts: rec.opts });
      }
      if (act === 'unsubscribe') { rec.subs = (rec.subs || []).filter((x) => x.endpoint !== b.endpoint); await env.CLASS_KV.put(key, JSON.stringify(rec)); return json({ ok: true }); }
      if (act === 'test') {
        let ok = 0;
        for (const s of rec.subs || []) if ((await sendPush(s, { title: '🔔 알림 테스트', body: '이렇게 알림이 와요! 매일 아침 오늘의 알림장을 보내 드릴게요.', tag: 'test', url: '/#home' }, env)) === true) ok++;
        return json({ ok: true, delivered: ok, subs: (rec.subs || []).length });
      }
      return json({ error: 'not_found' }, 404);
    }
    if (url.pathname === '/api/msg-read' && request.method === 'POST') {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const b = await request.json().catch(() => ({}));
      const ms = JSON.parse(await env.CLASS_KV.get('msg:' + tok.w) || '[]');
      for (const m of ms) if (b.all || m.id === b.id) m.read = true;
      await env.CLASS_KV.put('msg:' + tok.w, JSON.stringify(ms));
      return json({ ok: true });
    }
    if (url.pathname === '/api/tutorial-done' && request.method === 'POST') {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      await env.CLASS_KV.delete('tut:' + tok.w);
      return json({ ok: true });
    }
    if (url.pathname === '/api/teacherkeys' && request.method === 'GET') {
      // 교사 공개키 목록 (학생이 성적 사본을 선생님 전용으로 암호화할 때 씀. 공개키라 노출돼도 안전)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!await verifyToken(env, auth, 'full')) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]'), keys = [];
      for (const t of roster.filter((x) => x.role === 'teacher' && !x.noGrades)) {   // noGrades 표시된 교사 계정은 학생 성적 사본을 받을(복호화할) 키 목록에서 제외
        const rec = JSON.parse(await env.CLASS_KV.get('tkey:' + t.n) || 'null');
        if (rec && rec.pub) keys.push({ n: t.n, pub: rec.pub });
      }
      return json({ keys });
    }
    if (url.pathname === '/api/share' && request.method === 'PUT') {
      // 학생의 점수·내신·선택과목 사본: 학생 기기에서 교사 공개키로 암호화한 것만 저장 (서버는 못 읽음)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const text = await request.text();
      if (text.length > 40000) return json({ error: 'too_big' }, 413);
      let b; try { b = JSON.parse(text); } catch { return json({ error: 'bad' }, 400); }
      if (typeof b.iv !== 'string' || typeof b.data !== 'string' || !b.keys || typeof b.keys !== 'object') return json({ error: 'bad' }, 400);
      await env.CLASS_KV.put('share:' + tok.w, JSON.stringify({ iv: b.iv, data: b.data, keys: b.keys, at: Date.now() }));
      return json({ ok: true });
    }
    if (url.pathname.startsWith('/api/admin/')) {
      // 관리자(운영자 학생 계정) 전용: 가입 현황 · 학생이 보낸 선택과목 · 업로드 파일. 암호화된 성적·내신은 볼 수 없음
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      const me = roster.find((x) => x.n === tok.w);
      if (!me || !me.admin) return json({ error: 'forbidden' }, 403);
      const sub = url.pathname.slice('/api/admin/'.length);
      if (request.method === 'POST') ctx.waitUntil(audit(env, me.name, sub));
      if (sub === 'prep' && request.method === 'POST') return savePrep(env, await request.json().catch(() => ({})), me.name);
      if (sub === 'daily' && request.method === 'POST') return saveDaily(env, await request.json().catch(() => ({})), me.name);
      if (sub === 'setting' && request.method === 'POST') {   // 알림 필수 켜기/끄기
        const b1 = await request.json().catch(() => ({})), dd = JSON.parse(await env.CLASS_KV.get('data') || '{}');
        if (typeof b1.pushRequired === 'boolean') dd.pushRequired = b1.pushRequired;
        await env.CLASS_KV.put('data', JSON.stringify(dd));
        return json({ ok: true, pushRequired: dd.pushRequired !== false });
      }
      if (sub === 'push-now' && request.method === 'POST') { const b0 = await request.json().catch(() => ({})); return json({ ok: true, ...(await dailyPush(env, b0.kind === 'eve' ? 'eve' : 'daily', true)) }); }   // 지금 알림장 푸시 보내기(테스트·재발송)
      if (sub === 'overview' && request.method === 'GET') {
        const names = async (prefix) => (await env.CLASS_KV.list({ prefix })).keys;
        const [pw, sh, off, subs, ups] = await Promise.all([names('pw:'), names('share:'), names('official:'), names('submit:'), names('upload:')]);
        const num = (k, pre) => parseInt(k.name.slice(pre.length), 10);
        const active = new Set(pw.map((k) => num(k, 'pw:'))), shared = new Set(sh.map((k) => num(k, 'share:'))), official = new Set(off.map((k) => num(k, 'official:')));
        const subCount = {}; subs.forEach((k) => { const n = parseInt(k.name.split(':')[1], 10); subCount[n] = (subCount[n] || 0) + 1; });
        const students = roster.filter(isStu).map((x) => ({ n: x.n, name: x.name, active: active.has(x.n), shared: shared.has(x.n), official: official.has(x.n), subs: subCount[x.n] || 0 }));
        const teachers = roster.filter((x) => x.role === 'teacher').map((x) => ({ name: x.name, loggedIn: active.has(x.n) }));
        const submissions = [];
        for (const k of subs) { const v = await env.CLASS_KV.get(k.name); if (v) submissions.push({ key: k.name, ...JSON.parse(v) }); }
        submissions.sort((a, b) => b.at - a.at);
        return json({ students, teachers, submissions, uploads: ups.map((k) => ({ key: k.name, ...(k.metadata || {}) })), at: Date.now() });
      }
      if (sub === 'file' && request.method === 'GET') {
        const key = url.searchParams.get('key') || '';
        const isUp = key.startsWith('upload:'), kvKey = isUp ? key : 'submitfile:' + key.replace(/^submit:/, '');
        if (!isUp && !key.startsWith('submit:')) return json({ error: 'bad' }, 400);
        const r = await env.CLASS_KV.getWithMetadata(kvKey, 'arrayBuffer');
        if (!r.value) return json({ error: 'not_found' }, 404);
        const md = r.metadata || {};
        return new Response(r.value, { headers: { 'content-type': md.type || 'application/octet-stream', 'content-disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(md.name || 'file'), 'cache-control': 'no-store' } });
      }
      let b = {}; if (request.method === 'POST') { try { b = await request.json(); } catch { return json({ error: 'bad' }, 400); } }
      if (sub === 'official' && request.method === 'POST') {
        if (!Array.isArray(b.rows) || b.rows.length > 100) return json({ error: 'bad' }, 400);
        return json({ ok: true, saved: await saveOfficial(env, roster, b.rows) });
      }
      if (sub === 'submission-delete' && request.method === 'POST') {
        const key = String(b.key || '').replace(/^submit:/, '');
        await env.CLASS_KV.delete('submit:' + key); await env.CLASS_KV.delete('submitfile:' + key);
        return json({ ok: true });
      }
      return json({ error: 'not_found' }, 404);
    }
    if (url.pathname.startsWith('/api/teacher/')) {
      // 교사 전용: 학생 현황 · 비밀번호 초기화 · 일정/공지 관리
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      const tok = await verifyToken(env, auth, 'full');
      if (!tok) return json({ error: 'unauthorized' }, 401);
      const roster = JSON.parse(await env.CLASS_KV.get('roster') || '[]');
      const me = roster.find((x) => x.n === tok.w);
      if (!me || me.role !== 'teacher') return json({ error: 'forbidden' }, 403);
      const sub = url.pathname.slice('/api/teacher/'.length);
      if (sub === 'students' && request.method === 'GET') {
        const keys = await env.CLASS_KV.list({ prefix: 'pw:' });
        const active = new Set(keys.keys.map((k) => parseInt(k.name.slice(3), 10)));
        const sh = await env.CLASS_KV.list({ prefix: 'share:' }), shared = new Set(sh.keys.map((k) => parseInt(k.name.slice(6), 10)));
        return json({ students: roster.filter(isStu).map((x) => ({ n: x.n, name: x.name, active: active.has(x.n), shared: shared.has(x.n) })) });
      }
      if (sub === 'upload' && request.method === 'POST') {   // 아무 형식의 파일이나 보관 (운영자가 읽어서 반영할 수 있게)
        const buf = await request.arrayBuffer();
        if (buf.byteLength === 0 || buf.byteLength > 8 * 1024 * 1024) return json({ error: 'size' }, 413);
        const name = decodeURIComponent(request.headers.get('x-filename') || 'file').replace(/[^\w.\-가-힣 ()]/g, '_').slice(0, 80);
        const key = 'upload:' + Date.now() + ':' + name;
        await env.CLASS_KV.put(key, buf, { metadata: { name, type: request.headers.get('content-type') || '', size: buf.byteLength, by: me.name, at: Date.now() } });
        return json({ ok: true, key });
      }
      if (sub === 'uploads' && request.method === 'GET') {
        const list = await env.CLASS_KV.list({ prefix: 'upload:' });
        return json({ uploads: list.keys.map((k) => ({ key: k.name, ...(k.metadata || {}) })) });
      }
      let b = {}; if (request.method === 'POST') { try { b = await request.json(); } catch { return json({ error: 'bad' }, 400); } }
      if (sub === 'mykey' && request.method === 'GET') return json(JSON.parse(await env.CLASS_KV.get('tkey:' + me.n) || 'null') || {});
      if (sub === 'keys' && request.method === 'POST') {   // 교사 키쌍: 공개키(JWK) + 교사 비밀번호로 잠근 비밀키
        if (!b.pub || !b.priv || typeof b.priv.iv !== 'string' || typeof b.priv.data !== 'string') return json({ error: 'bad' }, 400);
        await env.CLASS_KV.put('tkey:' + me.n, JSON.stringify({ pub: b.pub, priv: b.priv }));
        return json({ ok: true });
      }
      if (sub === 'official' && request.method === 'POST') {
        // 학교 기준 선택과목 명단: [{n, el2:[과목], blocks:{과목:'A'}}]  (암호화하지 않고 저장: 학생 본인과 교사만 쓰는 학교 명단 정보)
        if (!Array.isArray(b.rows) || b.rows.length > 100) return json({ error: 'bad' }, 400);
        const valid = new Set(roster.filter(isStu).map((x) => x.n));
        let saved = 0;
        for (const r of b.rows) {
          if (!valid.has(r.n) || !Array.isArray(r.el2) || r.el2.length > 10) continue;
          const el2 = r.el2.map((x) => String(x).slice(0, 40)), blocks = {};
          for (const [k, v] of Object.entries(r.blocks || {})) if (el2.includes(k) && /^[A-E]$/.test(v)) blocks[k] = v;
          await env.CLASS_KV.put('official:' + r.n, JSON.stringify({ el2, blocks, at: Date.now() })); saved++;
        }
        return json({ ok: true, saved });
      }
      if (sub === 'official' && request.method === 'GET') {
        const out = {}; const list = await env.CLASS_KV.list({ prefix: 'official:' });
        for (const k of list.keys) { const v = await env.CLASS_KV.get(k.name); if (v) out[k.name.slice(9)] = JSON.parse(v); }
        return json({ official: out });
      }
      if (sub === 'official-clear' && request.method === 'POST') {
        const list = await env.CLASS_KV.list({ prefix: 'official:' });
        for (const k of list.keys) await env.CLASS_KV.delete(k.name);
        return json({ ok: true });
      }
      if (sub === 'submissions' && request.method === 'GET') {
        const list = await env.CLASS_KV.list({ prefix: 'submit:' }), out = [];
        for (const k of list.keys) { const v = await env.CLASS_KV.get(k.name); if (v) out.push({ key: k.name, ...JSON.parse(v) }); }
        out.sort((x, y) => y.at - x.at);
        return json({ submissions: out });
      }
      if (sub === 'submission-file' && request.method === 'GET') {
        const key = (url.searchParams.get('key') || '').replace(/^submit:/, '');
        const r = await env.CLASS_KV.getWithMetadata('submitfile:' + key, 'arrayBuffer');
        if (!r.value) return json({ error: 'not_found' }, 404);
        const md = r.metadata || {};
        return new Response(r.value, { headers: { 'content-type': md.type || 'application/octet-stream', 'content-disposition': 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(md.name || 'file'), 'cache-control': 'no-store' } });
      }
      if (sub === 'submission-delete' && request.method === 'POST') {
        const key = String(b.key || '').replace(/^submit:/, '');
        await env.CLASS_KV.delete('submit:' + key); await env.CLASS_KV.delete('submitfile:' + key);
        return json({ ok: true });
      }
      if (sub === 'rewrap' && request.method === 'POST') {   // 교사 열쇠 교체 후, 학생 사본의 감싼 열쇠만 새 공개키로 바꿈 (사본 내용은 그대로)
        const st = JSON.parse(await env.CLASS_KV.get('share:' + b.n) || 'null');
        if (!st || typeof b.key !== 'string') return json({ error: 'not_found' }, 404);
        st.keys = st.keys && typeof st.keys === 'object' ? st.keys : {}; st.keys[String(me.n)] = b.key;
        await env.CLASS_KV.put('share:' + b.n, JSON.stringify(st));
        return json({ ok: true });
      }
      if (sub === 'shares' && request.method === 'GET') {
        const out = {};
        const list = await env.CLASS_KV.list({ prefix: 'share:' });
        for (const k of list.keys) { const v = await env.CLASS_KV.get(k.name); if (v) out[k.name.slice(6)] = JSON.parse(v); }
        return json({ shares: out });
      }
      if (sub === 'preview' && request.method === 'GET') {   // 학생 화면 미리보기 (읽기 전용: 그 학생이 보는 공통 데이터만, 암호화된 점수·선택과목은 볼 수 없음)
        const st = roster.find((x) => x.n === parseInt(url.searchParams.get('n'), 10) && isStu(x));
        if (!st) return json({ error: 'not_found' }, 404);
        return json(await personalized(env, st));
      }
      if (sub === 'reset' && request.method === 'POST') {
        const st = roster.find((x) => x.n === b.n && isStu(x));
        if (!st) return json({ error: 'not_found' }, 404);
        await env.CLASS_KV.delete('pw:' + st.n); await env.CLASS_KV.delete('sc:' + st.n); await env.CLASS_KV.delete('share:' + st.n);   // 비밀번호 초기화(암호화 점수는 키가 바뀌어 복구 불가라 같이 삭제)
        await env.CLASS_KV.delete('rl:n:' + st.n);
        return json({ ok: true });
      }
      if (sub === 'prep' && request.method === 'POST') return savePrep(env, b, '선생님');
      if (sub === 'daily' && request.method === 'POST') return saveDaily(env, b, '선생님');
      if (sub === 'content' && request.method === 'POST') {
        const data = JSON.parse(await env.CLASS_KV.get('data') || '{}');
        const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
        const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
        const goodUrl = (v) => { try { return new URL(v).protocol === 'https:'; } catch { return false; } };
        const kind = b.kind === 'notice' ? 'notices' : 'events';
        data[kind] = Array.isArray(data[kind]) ? data[kind] : [];
        if (b.op === 'add') {
          const e = { title: str(b.title, 80) };
          if (!e.title) return json({ error: 'title' }, 400);
          if (kind === 'events') {
            if (!isDate(b.date)) return json({ error: 'date' }, 400);
            e.date = b.date; if (isDate(b.end) && b.end > b.date) e.end = b.end;
            if (str(b.note, 120)) e.note = str(b.note, 120);
          } else if (str(b.text, 200)) e.text = str(b.text, 200);
          if (b.link && goodUrl(b.link)) e.link = { url: b.link, label: str(b.linkLabel, 20) || '열기' };
          data[kind].push(e);
        } else if (b.op === 'delete') {
          const t = str(b.title, 80);
          data[kind] = data[kind].filter((e) => !(e.title === t && (kind === 'notices' || e.date === b.date)));
        } else return json({ error: 'op' }, 400);
        await env.CLASS_KV.put('data', JSON.stringify(data));
        return json({ ok: true });
      }
      return json({ error: 'not_found' }, 404);
    }
    if (url.pathname === '/api/boardcuts' && request.method === 'GET') {   // 전자칠판 등급컷 탭: 합계 컷(board.json)을 우리 서버가 대신 전달 (학교망에서 github.io 직접 접속이 막혀도 되도록)
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!await verifyToken(env, auth, 'full')) return json({ error: 'unauthorized' }, 401);
      const fresh = url.searchParams.get('fresh') === '1';
      const base = env.BOARD_URL || BOARD_URL;
      const target = fresh ? base + (base.includes('?') ? '&' : '?') + '_t=' + Date.now() : base;
      const fetchOpts = fresh ? { cache: 'no-store', cf: { cacheTtl: 0 } } : { cf: { cacheTtl: 30, cacheEverything: true } };
      let body = null;
      try {
        const r = await fetch(target, fetchOpts);
        if (r.ok) {
          body = await r.text();
          JSON.parse(body);
          if (body !== lastBoardCutsBody) {
            const prev = lastBoardCutsBody !== null ? lastBoardCutsBody : await env.CLASS_KV.get('boardcuts');
            if (body !== prev) await env.CLASS_KV.put('boardcuts', body);
            lastBoardCutsBody = body;
          }
        }
      } catch { body = null; }
      if (!body) body = await env.CLASS_KV.get('boardcuts');
      if (!body) return json({ error: 'unavailable' }, 503);
      return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/cuts' && request.method === 'GET') {
      const auth = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!await verifyToken(env, auth, 'full')) return json({ error: 'unauthorized' }, 401);
      const fresh = url.searchParams.get('fresh') === '1';
      const base = env.CUTS_URL || CUTS_URL;
      const target = fresh ? base + (base.includes('?') ? '&' : '?') + '_t=' + Date.now() : base;
      const fetchOpts = fresh ? { cache: 'no-store', cf: { cacheTtl: 0 } } : { cf: { cacheTtl: 30, cacheEverything: true } };
      let body = null;
      try {
        const r = await fetch(target, fetchOpts);
        if (r.ok) {
          body = await r.text();
          JSON.parse(body);
          if (body !== lastCutsBody) {
            const prev = lastCutsBody !== null ? lastCutsBody : await env.CLASS_KV.get('cuts');
            if (body !== prev) await env.CLASS_KV.put('cuts', body);
            lastCutsBody = body;
          }
        }
      } catch { body = null; }
      if (!body) body = await env.CLASS_KV.get('cuts'); // 원본에 못 닿으면 마지막으로 가져온 사본
      if (!body) return json({ error: 'unavailable' }, 503);
      return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    // 카카오톡·메신저 링크 미리보기용 이미지/아이콘 (로그인 없이 공개)
    if (url.pathname === '/og.jpg')
      return new Response(OG, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/icon.png' || url.pathname === '/apple-touch-icon.png' || url.pathname === '/favicon.ico')
      return new Response(ICON, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/fonts/galmuri-1.woff2' || url.pathname === '/fonts/galmuri-bold-1.woff2')
      return new Response(url.pathname.indexOf('bold') > 0 ? GALB : GAL, { headers: { 'content-type': 'font/woff2', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/fonts/pretendard-1.woff2')
      return new Response(FONT, { headers: { 'content-type': 'font/woff2', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/app' || url.pathname === '/app/apk' || url.pathname === '/app/version') {   // 전자칠판 앱(APK): GitHub가 막힌 학교망에서도 받도록 우리 서버가 대신 전달
      const REL = 'https://github.com/bldoijoa01-lab/2-6/releases/download/board-apk/';
      try {
        if (url.pathname === '/app/version') { const vr = await fetch(REL + 'version.txt'); return new Response(vr.ok ? (await vr.text()).trim() : '', { status: vr.ok ? 200 : 502, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } }); }
        const ar = await fetch(REL + 'class26-board.apk');
        if (!ar.ok) return Response.redirect(REL + 'class26-board.apk', 302);
        return new Response(ar.body, { headers: { 'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename="class26-board.apk"', 'cache-control': 'no-store' } });
      } catch (e) { return Response.redirect(REL + 'class26-board.apk', 302); }
    }
    if (url.pathname === '/api/version') return new Response(JSON.stringify({ v: BUILD }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });   // 새 버전 배포 확인용
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    if (url.pathname === '/game') return Response.redirect(url.origin + '/game/' + url.search, 302);
    if (url.pathname === '/cheer-og.jpg') {   // 카톡·메신저 링크 미리보기 이미지
      const bin = Uint8Array.from(atob(OG_CHEER), (c) => c.charCodeAt(0));
      return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
    }
    if (url.pathname === '/cheer' && ASSETS['/cheer.html']) {   // 링크 미리보기(OG)는 글자만 읽는 크롤러도 보도록 서버에서 head에 넣어 줌
      const letter = url.searchParams.has('from') || url.searchParams.has('id');
      const ttl = letter ? '💌 선생님이 편지를 보내셨어요' : '💌 2학년 6반 기말고사 응원', desc = letter ? '2학년 6반 친구들에게 · 눌러서 편지를 읽어 보세요' : '시험 보는 우리 반에게 응원 한마디를 남겨요', img = url.origin + '/cheer-og.jpg';
      const meta = `<meta property="og:url" content="${url.origin}${url.pathname}${url.search.replace(/&/g, '&amp;')}"><meta property="og:locale" content="ko_KR"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:secure_url" content="${img}"><meta property="og:type" content="website"><meta property="og:site_name" content="2-6 알림장"><meta property="og:title" content="${ttl}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${ttl}"><meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${img}"><meta name="description" content="${desc}">`;
      const body = ASSETS['/cheer.html'].body.replace('<title>2-6 기말고사 응원</title>', `<title>${ttl}</title>`).replace(/(<meta charset="?utf-8"?>)/i, '$1' + meta);   // charset 다음에 넣어야 앞쪽 1KB 안에서 인코딩을 먼저 읽는 크롤러도 안전
      return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    const a = ASSETS[url.pathname === '/' ? '/index.html' : url.pathname === '/cheer' ? '/cheer.html' : url.pathname === '/year' ? '/year.html' : url.pathname === '/ghost' ? '/ghost.html' : url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname];
    if (!a) return new Response('Not found', { status: 404 });
    const isImmut = url.pathname === '/three.min.js' || (url.searchParams.has('v') && a.type.indexOf('text/html') !== 0);
    const cc = url.pathname === '/game/subjects.json' ? 'public, max-age=300, stale-while-revalidate=3600' : (isImmut ? 'public, max-age=31536000, immutable' : 'no-cache');
    const et = '"' + BUILD + '"';   // 배포 버전이 같으면 304로 즉시 응답 (매번 수백 KB를 다시 받지 않음)
    if (request.headers.get('if-none-match') === et) return new Response(null, { status: 304, headers: { etag: et, 'cache-control': cc, vary: 'Accept-Encoding' } });
    if (a.type.indexOf('text/html') === 0) return new Response(a.body.replace('<head>', '<head><script>window.BUILD=' + JSON.stringify(BUILD) + '</script>'), { headers: { 'content-type': a.type, 'cache-control': 'no-cache', etag: et, vary: 'Accept-Encoding' } });
    return new Response(a.body, { headers: { 'content-type': a.type, 'cache-control': cc, etag: et, vary: 'Accept-Encoding' } });
  },
};
