// 간단 자동 점검: node test/unit.mjs  (서버를 띄우지 않고 데이터 모듈만 확인)
import assert from 'assert';
import { applyOfficial } from '../src/official.js';
import MEALS from '../src/meals_manual.js';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };
t('공식 시험 시간으로 덮어씀', () => {
  const d = applyOfficial({ exam: { periods: [{ name: '1교시', time: '08:50~09:40' }, { name: '2교시', time: '10:05~10:55' }, { name: '3교시', time: '11:20~12:10' }] }, move: { frontCount: 13, rules: [] }, special: [{ label: '12/10(목) 3교시 11:20', subject: 'x', members: [] }] });
  assert.deepStrictEqual(d.exam.periods.map((p) => p.time), ['09:10~10:00', '10:30~11:20', '11:50~12:40']);
  assert.ok(d.move.ownRoom.includes('402') && d.move.otherRoom.includes('406') && d.move.frontCount === 13);
  assert.ok(d.special[0].label.includes('11:50'));
});
t('원본 데이터는 바뀌지 않음', () => { const src = { exam: { periods: [{ name: '1교시', time: '08:50~09:40' }] } }; applyOfficial(src); assert.strictEqual(src.exam.periods[0].time, '08:50~09:40'); });
t('빈 데이터도 안전', () => { assert.deepStrictEqual(applyOfficial({}), {}); assert.strictEqual(applyOfficial(null), null); });
t('급식표 날짜 형식과 내용', () => {
  Object.keys(MEALS).forEach((iso) => { assert.match(iso, /^2026-12-\d\d$/); MEALS[iso].forEach((m) => { assert.ok(['중식', '석식'].includes(m.name)); assert.ok(m.dishes.length > 0, iso + ' ' + m.name); }); });
  assert.deepStrictEqual(MEALS['2026-12-11'], []);
});
console.log(n + '개 통과');
