// 오늘의 알림장 자동 작성 + 급식(NEIS) 파싱 + 푸시 알림 문구. 서버(index.js)와 Node 테스트가 같이 씀.
const WD = '일월화수목금토';
export const kstISO = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export const addDaysISO = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
export const fmtKo = (iso) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}(${WD[new Date(iso + 'T00:00:00Z').getUTCDay()]})`;
const DUE = /수행|제출|신청|마감|과제|보고서|발표|퀴즈|확인서/;
const RANK = { pin: -1, time: 0, hw: 1, notice: 2, prep: 3 };
export const pinKey = (e) => e.date + '|' + e.title;
// 등교하지 않는 날(수능일 등): 일정에 noSchool:true 를 붙이면 일과·시간표를 보여주지 않음
export const noSchoolEvent = (data, iso) => (data.events || []).find((e) => e.noSchool && e.date <= iso && iso <= (e.end || e.date)) || null;

// 내가 알림장에 담은 일정(pins: 'YYYY-MM-DD|제목' 배열): 시작 7일 전부터 당일(기간 일정은 끝날까지) 알려 줌
export function pinnedItems({ data, me, iso, pins }) {
  const set = new Set(pins || []), out = [];
  for (const e of data.events || []) {
    if (!e.date || !set.has(pinKey(e)) || (Array.isArray(e.audience) && !e.audience.includes(me.name)) || (e.dorm && !me.dorm)) continue;
    const s = e.date, end = e.end || e.date, d = diff(s, iso), note = e.note ? ' · ' + e.note : '';
    if (s <= iso && iso <= end) out.push({ k: 'pin', t: `오늘 ${e.title}${note}${end > s ? ` (${fmtKo(s)}~${fmtKo(end)})` : ''}`, s, e: end });
    else if (d === 1) out.push({ k: 'pin', t: `내일 ${e.title}${note}`, s, e: end });
    else if (d >= 2 && d <= 7) out.push({ k: 'pin', t: `${d}일 뒤(${fmtKo(s)}) ${e.title}${note}`, s, e: end });
  }
  return out;
}

// 캘린더에만 두는 일정(calOnly: 퇴사·입사 등)의 오늘·내일 분. 직접 쓴 알림장에도 기본으로 붙이기 위해 따로 뽑음
export function calOnlyItems({ data, me, iso }) {
  const out = [];
  for (const e of data.events || []) {
    if (!e.calOnly || !e.date || (e.dorm && !me.dorm) || (Array.isArray(e.audience) && !e.audience.includes(me.name))) continue;
    const s = e.date, end = e.end || e.date, d = diff(s, iso);
    if (s <= iso && iso <= end) out.push({ k: 'notice', t: `오늘 ${e.title}`, s, e: end });
    else if (d === 1) out.push({ k: 'notice', t: `내일 ${e.title}`, s, e: end });
  }
  return out;
}

// 이달 청소배정표(data.clean)에서 내 당번: 평일에만, 수능일 같은 무등교일 제외
export function cleanItems({ data, me, iso }) {
  const c = data.clean; if (!c || !Array.isArray(c.zones)) return [];
  const dow = new Date(iso + 'T00:00:00Z').getUTCDay();
  if (dow < 1 || dow > 5 || (c.from && iso < c.from) || (c.until && iso > c.until) || noSchoolEvent(data, iso)) return [];
  const strip = (s) => String(s || '').replace(/\(\d+\)/g, '').trim(), out = [];
  for (const z of c.zones) for (const r of z.rows || []) {
    const place = (strip(z.zone) + ' ' + strip(r.task)).trim();
    if ((r.who || []).includes(me.name)) { const mates = r.who.filter((x) => x !== me.name); out.push({ k: 'time', t: `🧹 오늘 청소: ${place}${mates.length ? ` (함께: ${mates.join('·')})` : ''}` }); }
    else if (r.handover === me.name) out.push({ k: 'time', t: `🧹 청소 인수인계 담당: ${place} (${r.who.join('·')})` });
  }
  return out;
}

// 오늘 날짜(iso) 기준으로 일정·기말고사·원반 이동·특별실을 문장으로 만든다. me: {n, name}, official: 학교 명단 {el2, blocks} 또는 null
export function buildAutoDaily({ data, me, iso, official, pins }) {
  const items = pinnedItems({ data, me, iso, pins });
  const ns = noSchoolEvent(data, iso);
  if (ns) items.push({ k: 'time', t: `오늘은 ${ns.title.replace(/\(.*\)/, '')}이라 학교에 안 가요 🙌` });
  const pinSet = new Set(pins || []);
  const events = (data.events || []).filter((e) => (!Array.isArray(e.audience) || e.audience.includes(me.name)) && (!e.dorm || me.dorm));
  for (const e of events) {
    if (!e.date || /기말고사/.test(e.title) || pinSet.has(pinKey(e)) || (e.noSchool && e.date <= iso && iso <= (e.end || e.date))) continue;   // 기말고사는 아래 시험 규칙에서 따로, 담은 일정은 위에서 이미
    const s = e.date, end = e.end || e.date, d = diff(s, iso), note = e.note ? ' · ' + e.note : '';
    if (s <= iso && iso <= end) items.push({ k: DUE.test(e.title) ? 'hw' : 'notice', t: `오늘 ${e.title}${note}${end > s ? ` (${fmtKo(s)}~${fmtKo(end)})` : ''}`, s, e: end });
    else if (d === 1) items.push({ k: DUE.test(e.title) ? 'hw' : 'notice', t: `내일 ${e.title}${note}` });
    else if (d >= 2 && d <= 3 && DUE.test(e.title)) items.push({ k: 'hw', t: `${d}일 뒤(${fmtKo(s)}) ${e.title}${note}` });
  }
  const ex = data.exam, days = (ex && ex.days) || [];
  if (days.length) {
    const first = days[0].date, last = days[days.length - 1].date, d0 = diff(first, iso), today = days.find((x) => x.date === iso), tomorrow = days.find((x) => x.date === addDaysISO(iso, 1));
    if (d0 > 0 && [14, 7, 3, 2, 1].includes(d0)) {
      items.push({ k: 'notice', t: `기말고사 D-${d0} (${fmtKo(first)}~${fmtKo(last)})` });
      if (d0 <= 3 && data.cautions && data.cautions[0]) items.push({ k: 'prep', t: `시험 준비물: ${data.cautions[0].t}` });
    }
    const mine = official && Array.isArray(official.el2) ? official.el2.map((x) => String(x).replace(/\s+/g, '')) : null;
    const examLine = (day) => day.cells.map((c, i) => {
      if (!c || c.k === 'self') return null;
      const name = (ex.periods[i] || {}).name || (i + 1) + '교시';
      if (c.k === 'elective') {
        const hit = mine ? c.t.split('/').map((x) => x.trim()).filter((x) => mine.includes(x.replace(/\s+/g, ''))) : [];
        return hit.length ? `${name} ${hit.join('/')}` : mine ? null : `${name} 선택과목`;
      }
      return `${name} ${c.t}`;
    }).filter(Boolean);
    if (today) { const l = examLine(today); if (l.length) items.push({ k: 'time', t: `오늘 시험: ${l.join(' · ')}` }); }
    else if (tomorrow) { const l = examLine(tomorrow); if (l.length) items.push({ k: 'time', t: `내일 시험: ${l.join(' · ')}` }); }
    const mv = data.move;
    if ((today || tomorrow) && mv && me.n) {
      const when = today ? '오늘' : '내일';
      items.push({ k: 'time', t: me.n <= mv.frontCount ? `${when} 원반 이동: ${mv.moveTime}에 ${mv.otherRoom}로 (앞번호 ${mv.frontCount}명)` : `${when} 시험은 ${mv.moveTime ? mv.moveTime + '에 ' : ''}${mv.ownRoom}로 이동해서 봐요` });
    }
    for (const sp of data.special || []) {
      if (!(sp.members || []).includes(me.name) || !sp.date) continue;
      if (sp.date === iso || sp.date === addDaysISO(iso, 1)) items.push({ k: 'time', t: `${sp.date === iso ? '오늘' : '내일'} 특별실 응시: ${sp.subject} · ${sp.room}` });
    }
  }
  items.push(...cleanItems({ data, me, iso }));
  items.sort((a, b) => RANK[a.k] - RANK[b.k]);
  if (!items.length) return { items: [{ k: 'notice', t: '오늘은 특별한 일정이 없어요 ✌️' }], empty: true };
  items.sort((a, b) => RANK[a.k] - RANK[b.k]);
  return { items: items.slice(0, 8), empty: false };
}

// NEIS 급식 JSON → [{name:'중식', dishes:[...], kcal:'994.6'}]
export function parseMeals(j) {
  const rows = j && j.mealServiceDietInfo && j.mealServiceDietInfo[1] && j.mealServiceDietInfo[1].row;
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    name: r.MMEAL_SC_NM,
    dishes: String(r.DDISH_NM || '').split(/<br\s*\/?>/i).map((s) => s.replace(/\s*\([\d.]+\)\s*$/, '').replace(/&amp;/g, '&').trim()).filter(Boolean),
    kcal: String(r.CAL_INFO || '').replace(/\s*kcal/i, '').trim(),
  }));
}

// 오늘 일정의 안내(info)에 시간표가 있으면(예: "1교시 · 08:30~09:20", "점심 · 12:30~13:20", "청소 · 14:50~15:10", "종례 · 12:20 이후") 그날의 특별 일과로 사용 (분 단위)
const T2M = (h, m) => +h * 60 + +m, HM = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export function daySchedule(data, iso) {
  for (const e of data.events || []) {
    if (!e.info || !e.date || e.date > iso || iso > (e.end || e.date)) continue;
    const rows = [], seen = {}; let lunch = null, clean = null, jong = null, m;
    for (const sec of e.info.sections || []) for (const t of sec.items || []) {
      if ((m = /(\d)교시\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t)) && !seen[m[1]]) { seen[m[1]] = 1; rows.push({ n: +m[1], s: T2M(m[2], m[3]), e: T2M(m[4], m[5]) }); }
      if ((m = /^점심\s*·\s*(\d{1,2}):(\d{2})(?:\s*[~∼\-–]\s*(\d{1,2}):(\d{2}))?/.exec(t)) && !lunch) lunch = { s: T2M(m[1], m[2]), e: m[3] ? T2M(m[3], m[4]) : null };
      if ((m = /^청소\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t)) && !clean) clean = { s: T2M(m[1], m[2]), e: T2M(m[3], m[4]) };
      if ((m = /^종례\s*·\s*(\d{1,2}):(\d{2})\s*이후/.exec(t)) && jong == null) jong = T2M(m[1], m[2]);
    }
    if (rows.length >= 2) { rows.sort((a, b) => a.s - b.s); return { rows, lunch, clean, jong, title: e.title }; }
  }
  return null;
}

// 오늘 일과(주간 시간표) 한 줄 요약. 선택 블록(A~E)은 학교 명단이 있으면 과목으로 바꿔 줌. 오늘 특별 일과가 있으면 그 교시·시각으로
export function timetableLine(data, iso, official) {
  const w = data.weekly, dow = new Date(iso + 'T00:00:00Z').getUTCDay();
  if (!w || dow < 1 || dow > 5 || noSchoolEvent(data, iso)) return '';
  const inv = {}; if (official && official.blocks) for (const [sub, L] of Object.entries(official.blocks)) inv[L] = sub;
  const ds = daySchedule(data, iso), parts = [];
  const nameOf = (r) => { const c = (r.cells || [])[dow - 1]; if (!c) return ''; return c.k === 'block' ? (inv[c.b] || c.b + '선택') : c.t; };
  if (ds) {
    for (const p of ds.rows) { const r = (w.rows || []).find((x) => x.n === p.n), name = r ? nameOf(r) : ''; if (name) parts.push(`${p.n}${name}(${HM(p.s)})`); }
    if (ds.lunch) parts.push(`점심 ${HM(ds.lunch.s)}`);
    if (ds.clean) parts.push(`청소 ${HM(ds.clean.s)}`); else if (ds.jong != null) parts.push(`종례 ${HM(ds.jong)}`);
    return parts.join(' ');
  }
  for (const r of w.rows || []) { const name = nameOf(r); if (name) parts.push(`${r.n}${name}`); }
  return parts.join(' ');
}

// 푸시 알림 제목/본문. 보낼 내용이 하나도 없으면 null (주말 등)
export function pushText({ iso, daily, meals, tt }) {
  const lines = [];
  if (daily && !daily.empty) lines.push(daily.items.slice(0, 3).map((i) => { const t = i.t.split(' · ')[0]; return t.length > 34 ? t.slice(0, 33) + '…' : t; }).join(' · '));   // 알림에는 제목만 짧게
  if (tt) lines.push('🕘 ' + tt);
  const lunch = (meals || []).find((m) => m.name === '중식');
  if (lunch) lines.push('🍚 점심 ' + lunch.dishes.slice(0, 4).join(', '));
  if (!lines.length) return null;
  const body = lines.join('\n');
  return { title: `📒 오늘의 알림장 · ${fmtKo(iso)}`, body: body.length > 230 ? body.slice(0, 227) + '…' : body, tag: 'daily-' + iso };
}

// 전날 저녁 알림: 내일 일정만 (buildAutoDaily를 내일 날짜로 돌려 '오늘 …' 항목만 골라 '내일'로 바꿈). 없으면 null
export function eveningText({ tomorrow, items }) {
  const mine = (items || []).filter((i) => /^오늘 /.test(i.t) && (!i.s || i.s === tomorrow || i.e === tomorrow)).map((i) => ({ ...i, t: i.t.replace(/^오늘 /, '') }));
  if (!mine.length) return null;
  const body = mine.slice(0, 4).map((i) => { const t = i.t.split(' · ')[0]; return '• ' + (t.length > 40 ? t.slice(0, 39) + '…' : t); }).join('\n');
  return { title: `⏰ 내일 일정 · ${fmtKo(tomorrow)}`, body, tag: 'eve-' + tomorrow };
}

// 조회/종례 말씀 요약: AI 응답에서 '- ' 글머리 줄만 뽑아 최대 6줄·줄당 60자로 정리
export function parseSummary(raw) {
  const out = [];
  for (const l of String(raw || '').split(/\r?\n/)) {
    const t = l.replace(/^\s*(?:[-•*·]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim();
    if (!t || t === l.trim() && !/^\s*(?:[-•*·]|\d+[.)])/.test(l)) continue;
    out.push(t.length > 60 ? t.slice(0, 59) + '…' : t);
    if (out.length >= 6) break;
  }
  return out;
}

// AI가 실패했을 때 쓰는 규칙 기반 요약: 문장을 나눠 날짜·제출·시험 등 핵심어가 있는 문장 위주로 최대 6줄
const KEYS = /내일|오늘|까지|제출|시험|수행|평가|준비|지참|청소|마감|신청|발표|월요일|화요일|수요일|목요일|금요일|\d+\s*(?:월|일|시|분|교시)|공지|조용|이동|확인/;
export function ruleSummary(text) {
  const t = String(text || '').replace(/[ \t]+/g, ' ').trim(); if (!t) return [];
  let sents = t.split(/(?<=[.!?。])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  if (sents.length <= 1) sents = t.split(/(?<=(?:니다|세요|어요|아요|해요|죠|네요|예요|이에요|요|다))\s+/).map((x) => x.trim()).filter(Boolean);
  sents = sents.map((x) => x.replace(/^[-•·]\s*/, '')).filter((x) => x.length >= 4);
  const keyed = sents.filter((x) => KEYS.test(x)), pick = (keyed.length ? keyed : sents).slice(0, 6);
  return pick.map((x) => (x.length > 60 ? x.slice(0, 59) + '…' : x));
}
