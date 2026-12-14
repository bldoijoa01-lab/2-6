// Headless balance simulator for 수강신청 체스 (4v4 randomized squads)
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(resolve(__dir, '../public/game/subjects.json'), 'utf8'));
const N = Math.max(10, Number(process.argv[2]) || 600);

const COST_OVERRIDE = {
  '체육': 1, '음악': 1, '기술･가정': 2, '진로와 직업': 1, '일본어': 1, '문학': 2, '공통국어': 2, '통합과학': 2,
  '스포츠 문화': 2, '음악 연주와 창작': 2, '인간과 심리': 2, '보건': 2, '중국어 회화': 2, '문학과 영상': 2,
  '미적분Ⅱ': 4, '전자기와 양자': 4, '화학 반응의 세계': 4, '생물의 유전': 4, '행성우주과학': 4, '데이터 과학': 4,
  '융합과학 탐구': 5, '매체 의사소통': 5, '경제 수학': 5, '주제 탐구 독서': 5, '수학과제 탐구': 5, '심화 영어': 5, '인공지능 기초': 5, '역사로 탐구하는 현대 세계': 5
};

function subjectCost(s) {
  if (COST_OVERRIDE[s.name]) return COST_OVERRIDE[s.name];
  if (s.type === '공통') return 1;
  if (s.type === '일반선택') return 2;
  if (s.type === '진로선택') return 3;
  return 4;
}

const RANGED = new Set(['수학', '영어', '예술', '제2외국어']);
const TANK = new Set(['사회', '체육']);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const subjects = (data.subjects || []).map((s) => ({
  name: s.name,
  group: s.group || '교양',
  cost: subjectCost(s),
}));

function makeUnit(s, team, star = 1) {
  const sm = star === 1 ? 1 : star === 2 ? 1.8 : 3.2;
  const cm = 1 + (s.cost - 1) * 0.28;
  const isTank = TANK.has(s.group);
  const isRanged = RANGED.has(s.group);
  const hp = Math.round((isTank ? 720 : 540) * cm * sm);
  const atk = Math.round((isTank ? 46 : 58) * cm * sm);
  return {
    name: s.name,
    group: s.group,
    cost: s.cost,
    team,
    hp,
    maxHp: hp,
    shield: 0,
    atk,
    aspd: isRanged ? 0.85 : 0.78,
    def: isTank ? 34 : 20,
    crit: 0.2,
    mana: 0,
    manaLock: 0,
    cd: 0.3,
    dmgDone: 0,
    alive: true,
  };
}

function hit(src, tgt, raw, rng) {
  const isCrit = rng() < src.crit;
  const mit = 100 / (100 + tgt.def);
  let dmg = Math.max(1, Math.round(raw * (isCrit ? 1.5 : 1) * mit));
  src.dmgDone += dmg;
  if (tgt.shield > 0) {
    const ab = Math.min(tgt.shield, dmg);
    tgt.shield -= ab;
    dmg -= ab;
  }
  tgt.hp -= dmg;
  if (tgt.hp <= 0) {
    tgt.hp = 0;
    tgt.alive = false;
  }
}

function runBattle(rng) {
  const units = [];
  for (let i = 0; i < 4; i++) {
    units.push(makeUnit(subjects[Math.floor(rng() * subjects.length)], 0));
    units.push(makeUnit(subjects[Math.floor(rng() * subjects.length)], 1));
  }
  const dt = 0.1;
  for (let t = 0; t < 35; t += dt) {
    const t0 = units.filter((u) => u.alive && u.team === 0);
    const t1 = units.filter((u) => u.alive && u.team === 1);
    if (!t0.length || !t1.length) break;
    for (const u of units) {
      if (!u.alive) continue;
      if (u.manaLock > 0) u.manaLock -= dt;
      u.cd -= dt;
      if (u.cd > 0) continue;
      u.cd = 1 / u.aspd;
      const enemies = (u.team === 0 ? t1 : t0).filter((e) => e.alive);
      if (!enemies.length) break;
      const tgt = enemies[Math.floor(rng() * enemies.length)];
      if (u.manaLock <= 0) u.mana += 12;
      if (u.mana >= 100) {
        u.mana = 0;
        u.manaLock = 1.0;
        const allies = (u.team === 0 ? t0 : t1).filter((a) => a.alive);
        if (u.group === '사회') {
          allies.forEach((a) => { a.shield += 130; });
        } else if (u.group === '예술') {
          allies.forEach((a) => { a.hp = Math.min(a.maxHp, a.hp + 70); });
        } else if (u.group === '국어' || u.group === '과학' || u.group === '기술가정정보') {
          enemies.slice(0, 3).forEach((e) => hit(u, e, u.atk * 1.5, rng));
        } else {
          hit(u, tgt, u.atk * 2.2, rng);
        }
      } else {
        hit(u, tgt, u.atk, rng);
      }
    }
  }
  const a0 = units.some((u) => u.alive && u.team === 0);
  const a1 = units.some((u) => u.alive && u.team === 1);
  const winTeam = a0 && !a1 ? 0 : a1 && !a0 ? 1 : -1;
  return { units, winTeam };
}

const byGroup = {};
const byCost = {};
const rng = mulberry32(20260411);

for (let i = 0; i < N; i++) {
  const { units, winTeam } = runBattle(rng);
  for (const u of units) {
    const g = (byGroup[u.group] ||= { n: 0, w: 0, dmg: 0 });
    g.n++; if (winTeam === u.team) g.w++; g.dmg += u.dmgDone;
    const c = (byCost[u.cost] ||= { n: 0, w: 0, dmg: 0 });
    c.n++; if (winTeam === u.team) c.w++; c.dmg += u.dmgDone;
  }
}

console.log(`=== 수강신청 체스 밸런스 시뮬레이션 (${N}전 4v4) ===`);
console.log('\n[교과별]');
for (const [k, v] of Object.entries(byGroup).sort((a, b) => (b[1].w / b[1].n) - (a[1].w / a[1].n))) {
  console.log(`${k.padEnd(10)} | 표본 ${String(v.n).padStart(4)} | 승률 ${((v.w / v.n) * 100).toFixed(1).padStart(5)}% | 평균피해 ${Math.round(v.dmg / v.n)}`);
}
console.log('\n[코스트별]');
for (const [k, v] of Object.entries(byCost).sort((a, b) => Number(a[0]) - Number(b[0]))) {
  console.log(`${k}코스트    | 표본 ${String(v.n).padStart(4)} | 승률 ${((v.w / v.n) * 100).toFixed(1).padStart(5)}% | 평균피해 ${Math.round(v.dmg / v.n)}`);
}
