// 학교 공식 기말고사 실시 안내(2026-12-07~11)를 사이트 데이터 위에 덧씌움.
// KV 'data' 의 옛 값(시험 시간 08:50 시작, 이동 안내)이 남아 있어도 화면·푸시에는 공식 값이 나가게 함 (KV 원본은 건드리지 않음).
const NEW_TIME = { '1교시 08:50': '1교시 09:10', '2교시 10:05': '2교시 10:30', '3교시 11:20': '3교시 11:50' };
export function applyOfficial(data) {
  if (!data || typeof data !== 'object') return data;
  const d = { ...data };
  if (d.exam && typeof d.exam === 'object') {
    d.exam = { ...d.exam };
    if (Array.isArray(d.exam.periods)) {
      const T = ['09:10~10:00', '10:30~11:20', '11:50~12:40'], PREP = ['준비령 09:00', '준비령 10:25', '준비령 11:45'];
      d.exam.periods = d.exam.periods.map((p, i) => (T[i] ? { ...p, time: T[i], prep: PREP[i] } : p));
    }
    d.exam.endTime = '12:40';
  }
  if (d.move && typeof d.move === 'object') {
    d.move = { ...d.move, otherRoom: '4층 406호(표찰 1-6)', ownRoom: '4층 402호(표찰 2-6)', moveTime: '08:30~08:40',
      rules: ['시험 당일 지정된 시간(08:30~08:40)에 4층 시험실로 전원 이동 (표찰을 보고 찾아가요)', '앞번호 1~13번 → 4층 406호(표찰 1-6, 원래 1-7교실) · 뒷번호 14~31번 → 4층 402호(표찰 2-6, 원래 2-7교실)', '기존 교실 번호가 아니라 교실 문에 새로 붙은 표찰을 보고 이동', '학년 간 혼합학급: 시험실마다 1학년과 우리 반이 함께 시험을 봐요', '늦으면 2층 도서관(고사 본부)에서 점검 후 입실'] };
  }
  if (Array.isArray(d.special)) d.special = d.special.map((s) => { let lb = s.label || ''; Object.keys(NEW_TIME).forEach((k) => { lb = lb.replace(k, NEW_TIME[k]); }); return { ...s, label: lb }; });
  // 12월 청소배정표(2026-12) — 학급 공지 이미지 기준. KV 의 옛 배정표 대신 이 값을 씀
  if (Object.keys(d).length) d.clean = { title: '2학년 6반 12월 청소배정표', from: '2026-12-01', until: '2026-12-31', zones: [
    { zone: '복도(2)', rows: [{ task: '쓸기(1)', who: ['박상범'] }, { task: '닦기(1)', who: ['김서연'] }] },
    { zone: '교실(6)', rows: [{ task: '쓸기(3)', who: ['김관우', '성시윤', '안채빈'] }, { task: '닦기(2)', who: ['김가빈', '신재경'] }, { task: '칠판 주변 정리(1)', who: ['송은준'] }] },
    { zone: '2층 컴퓨터실(2)', note: '김영현 선생님', rows: [{ task: '', who: ['강다연', '김경하'], handover: '최호연' }] },
    { zone: '4층 소강의실B(2)', note: '이선희 선생님', rows: [{ task: '', who: ['김태연', '박윤서'], handover: '한호승' }] },
    { zone: '4층 2학년 자기주도학습실(2)', note: '이선희 선생님', rows: [{ task: '', who: ['오은혁', '박준선'], handover: '유예준' }] }
  ] };
  // 12/20(일) 마감: 세포와 물질대사 추가보고서 — 이미 앱에서 직접 올렸으면 중복으로 넣지 않음
  if (Object.keys(d).length) { const ev = Array.isArray(d.events) ? d.events.slice() : []; if (!ev.some((e) => e && /세포와 물질대사/.test(e.title || ''))) ev.push({ date: '2026-12-20', title: '세포와 물질대사 추가보고서 제출 마감', note: '일요일까지', check: true }); d.events = ev; }
  return d;
}
