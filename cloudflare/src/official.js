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
  return d;
}
