// 안쪽 주문 확인 패드
const PER_PAGE = 8;
let ORDERS = [], DONE = [], PAGE = 0, SEEN = null, OK = false;
const PENDING_DONE = new Map();   // 제작 완료 후 5초 되돌리기 대기 중
const LOCAL = new Map();          // 서버 반영 전 화면에 먼저 보여 줄 결제 상태

// 쟁반 색: 현금 = 검정(k) / 계좌이체 + 쿠폰 = 회색(g) / 계좌이체만 = 흰색(w)
const hasCoupon = o => (Number(o.c1000) || 0) + (Number(o.c2000) || 0) > 0;
const trayKind = o => o.pay === 'cash' ? 'k' : hasCoupon(o) ? 'g' : 'w';
const payLabel = o => ({ k: '결제 완료', g: '입금·쿠폰 확인', w: '입금 확인' })[trayKind(o)];
const isBlack = o => trayKind(o) !== 'w';
const payStat = o => (LOCAL.has(o.id) ? LOCAL.get(o.id) : o.payStatus);
const isPaid = o => payStat(o) === '결제완료';
const isLater = o => payStat(o) === '하교후결제';

// ───────── 예약 · 하교 후 결제 ─────────
const pad2k = n => String(n).padStart(2, '0');
const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const toM = s => { const [a, b] = String(s || '').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
const resDue = o => !!o.pickup && nowM() >= toM(o.pickup) - 10;        // 예약 10분 전부터
const laterTime = () => nowM() >= toM(settings().laterAt || '14:20');    // 하교 후 결제 알림 시각 이후
// 반짝임 확인(누름)·알림 기록은 이 태블릿에 날짜별로 저장
function ackStore() { const s = LS.get('ack', null); return s && s.date === todayStr() ? s : { date: todayStr(), ack: {}, alerted: {} }; }
function setAck(key) { const s = ackStore(); s.ack[key] = 1; LS.set('ack', s); }
function setAlerted(key) { const s = ackStore(); s.alerted[key] = 1; LS.set('ack', s); }
const acked = key => !!ackStore().ack[key];
const alerted = key => !!ackStore().alerted[key];
function laterDue() {   // 14:20 이후 아직 결제 안 된 하교 후 결제 주문 (대기 + 이미 음료 나간 것)
  if (!laterTime()) return [];
  return ORDERS.concat(DONE.filter(o => o.make === '완료')).filter(o => isLater(o) && !PENDING_DONE.has(o.id));
}
function isFlash(o) {
  return (resDue(o) && !acked('res:' + o.id)) || (laterTime() && isLater(o) && !acked('later:' + o.id));
}

function visible() { return ORDERS.filter(o => !PENDING_DONE.has(o.id)); }
// 판 구성: 예약(10분 전 전)은 맨 끝 8번 칸, 10분 전이 되면 '마지막 주문 앞'(또는 맨 앞)으로, 14:20 이후 하교 후 결제도 함께
function board() {
  const waiting = visible();
  const pending = waiting.filter(o => o.pickup && !resDue(o)).sort((a, b) => toM(a.pickup) - toM(b.pickup) || a.no - b.no);
  const due = waiting.filter(o => o.pickup && resDue(o)).sort((a, b) => toM(a.pickup) - toM(b.pickup) || a.no - b.no);
  const normal = waiting.filter(o => !o.pickup).sort((a, b) => a.no - b.no);
  const laterDone = laterTime() ? DONE.filter(o => o.make === '완료' && isLater(o)).sort((a, b) => a.no - b.no) : [];
  const attention = due.concat(laterDone);
  let main;
  if (settings().resPos === 'front') main = attention.concat(normal);
  else main = normal.length ? normal.slice(0, -1).concat(attention, normal.slice(-1)) : attention;
  return { main, tail: pending, count: waiting.length };
}

// 메뉴판 순서 (같은 메뉴끼리 모으기용). 시트 메뉴를 한 번 받아 두고, 없으면 기본 메뉴
let KMENU = ensureCoupon(LS.get('menu', null) || DEFAULT_MENU);
apiGet('menu').then(r => { if (r && r.menu && r.menu.length) { LS.set('menu', r.menu); KMENU = ensureCoupon(r.menu); render(); } }).catch(() => { });

// 판 1장 = 세로 24줄(위 칸 12줄 + 아래 칸 12줄). 메뉴가 많은 카드는 필요한 줄 수만큼만 아래로 늘어남
const U = 24, HALF = 12;
function unitPx() { const g = $('#grid'); return Math.max(10, (g.clientHeight - 14) / U); }
function colPx() { const g = $('#grid'); return (g.clientWidth - 36 - 14 * 3) / 4; }
// 카드를 몰래 그려 보고 필요한 줄 수를 잼 (최소 12줄, 최대 24줄)
function measureNeeds(list) {
  const need = new Map(); if (!list.length) return need;
  let m = $('#kmeasure');
  if (!m) { m = document.createElement('div'); m.id = 'kmeasure'; m.className = 'k-measure'; $('#stage').appendChild(m); }
  m.style.width = colPx() + 'px';
  m.innerHTML = list.map(o => trayHtml(o, '', false)).join('');
  const u = unitPx();
  [...m.children].forEach((el, i) => { need.set(list[i].id, Math.min(U, Math.max(HALF, Math.ceil((el.offsetHeight + 14) / u)))); });
  m.innerHTML = '';
  return need;
}
function amountHtml(o) {
  const sub = Number(o.sub) || 0, td = Number(o.td) || 0, cd = Number(o.cd) || 0;
  const parts = [];
  if (td) parts.push(`텀블러 −${won(td)}`);
  if (cd) {
    const kinds = [Number(o.c1000) ? `1천×${o.c1000}` : '', Number(o.c2000) ? `2천×${o.c2000}` : ''].filter(Boolean).join(', ');
    parts.push(`쿠폰 −${won(cd)}${kinds ? ` (${kinds})` : ''}`);
  }
  const detail = parts.length ? `<div class="amt-d">원래 ${won(sub)} · ${parts.join(' · ')}</div>` : '';
  return `<div class="amtbox">${detail}<div class="amt-t"><span>${parts.length ? '최종 금액' : '결제 금액'}</span><b>${won(o.total)}</b></div></div>`;
}
function trayHtml(o, style, pend) {
  const kind = trayKind(o); const paid = isPaid(o); const later = isLater(o); const doneAlready = o.make === '완료';
  const payTxt = o.pay === 'cash' ? (hasCoupon(o) ? '현금 · 쿠폰' : '현금') : (hasCoupon(o) ? '계좌이체 · 쿠폰' : '계좌이체');
  const name = o.nameImg && o.nameImg !== 'hand' && !o.name ? `<img src="${o.nameImg}" alt="손글씨 이름">` : esc(o.name || (o.nameImg ? '(손글씨 이름)' : '(이름 없음)'));
  const lines = sortLines(o.lines, KMENU).map(l => l.vend
    ? `<div style="font-size:15px;font-weight:700;margin-top:4px">자판기 계좌이체</div><div class="vend">현금 ${won(l.amount)} 전달</div>`
    : `<div class="ol"><span class="tt ${tempCls(l)}">${esc(isCouponLine(l) ? '쿠폰' : (l.temp || ''))}</span>
        <span>${isCouponLine(l) ? esc(l.temp) + ' ' : ''}${esc(l.name)}${l.shots ? `<span class="sh">샷+${l.shots}</span>` : ''}${l.tumb ? `<span class="tu">텀블러${l.tumb}개</span>` : ''}${l.take ? `<span class="tk">테이크아웃${l.take}</span>` : ''}</span>
        <span class="qq">${l.qty}${unitOf(l)}</span></div>`).join('');
  // 예약 시간 자리: 예약 먼저, 하교 후 결제 다음
  const bdg = (o.pickup ? `<span class="bdg res">⏰ 예약 ${esc(o.pickup)} 수령</span>` : '') + (later ? `<span class="bdg later">🎒 하교 후 결제</span>` : '');
  const payBtn = paid ? `<span class="paid">✓ ${later ? '결제 완료' : payLabel(o)}</span>`
    : `<button class="paybtn" data-k="pay" data-id="${esc(o.id)}">${later ? '결제 완료' : payLabel(o)}</button>`;
  const laterBtn = paid ? '' : `<button class="later-btn" data-k="later" data-id="${esc(o.id)}">${later ? '🎒 해제' : '🎒 하교 후'}</button>`;
  const left = doneAlready ? `<span class="mk" style="opacity:.6">음료 나감</span>` : `<button class="mk" data-k="done" data-id="${esc(o.id)}">제작 완료</button>`;
  return `<div class="tray ${kind}${isFlash(o) ? ' flash' : ''}${pend ? ' pend' : ''}" data-oid="${esc(o.id)}" style="${style || ''}"><div class="hd"><span class="num">${o.no}</span><span class="tm">${esc(String(o.time).slice(0, 5))}</span>${pend ? '<span class="pendtag">예약 대기</span>' : ''} <span class="pay">${payTxt}</span><button class="del" data-k="del" data-id="${esc(o.id)}">삭제</button></div>
    ${bdg ? `<div class="bdgs">${bdg}</div><div class="tapme">👆 카드를 누르면 반짝임이 꺼져요</div>` : ''}
    <div class="nm">${name}</div><div class="lines">${lines}</div>${amountHtml(o)}
    <div class="ft"><div class="ftl">${left}${laterBtn}</div><div>${payBtn}</div></div></div>`;
}

// 4칸 × 2줄 판에 왼쪽→오른쪽, 위→아래로 배치. 긴 주문은 필요한 줄만큼 아래로 늘어나고, 그 아래 칸은 비워 둠
function layoutPages(list, tail, need) {
  const pages = []; let used, cur, items;
  const fresh = () => { used = [0, 0, 0, 0]; cur = 0; items = []; pages.push(items); };
  const nd = o => need.get(o.id) || HALF;
  // i: 0~3 위 칸, 4~7 아래 칸
  const fits = (i, h) => i < 4 ? used[i] === 0 : (used[i - 4] <= HALF && U - Math.max(used[i - 4], HALF) >= h);
  const put = (o, i, h, pend) => {
    const c = i % 4;
    if (i < 4) { items.push({ o, r: 0, c, h, pend }); used[c] = h; }
    else { const r = Math.max(used[c], HALF); items.push({ o, r, c, h: U - r, pend }); used[c] = U; }
  };
  fresh();
  (list || []).forEach(o => {
    const h = nd(o);
    const tryPlace = () => { for (let i = cur; i < 8; i++) if (fits(i, h)) { put(o, i, h); cur = i + 1; return true; } return false; };
    if (!tryPlace()) { fresh(); tryPlace(); }
  });
  // 아직 10분 전이 안 된 예약은 마지막 페이지의 맨 뒤 칸(8번)부터 채움 (빠른 예약이 왼쪽)
  const t = (tail || []).slice(); const rest = [];
  for (let n = t.length - 1; n >= 0; n--) {
    const o = t[n], h = nd(o); let placed = false;
    for (let i = 7; i >= cur; i--) if (fits(i, h)) { put(o, i, h, true); placed = true; break; }
    if (!placed) rest.unshift(o);
  }
  if (rest.length) { fresh(); rest.forEach((o, idx) => { const h = nd(o); for (let i = 8 - rest.length + idx; i < 8; i++) if (fits(i, h)) { put(o, i, h, true); break; } }); }
  return pages;
}

function render() {
  const b = board(); const any = b.main.length + b.tail.length;
  const laid = layoutPages(b.main, b.tail, measureNeeds(b.main.concat(b.tail))); const pages = laid.length;
  PAGE = Math.min(PAGE, pages - 1);
  const slice = any ? laid[PAGE] : [];
  $('#grid').innerHTML = slice.length ? slice.map(it => trayHtml(it.o, `grid-row:${it.r + 1} / span ${it.h};grid-column:${it.c + 1}`, it.pend)).join('') : '<div class="k-empty">대기 중인 주문이 없어요</div>';
  $('#prev').disabled = PAGE === 0; $('#next').disabled = PAGE >= pages - 1;
  const laterN = ORDERS.concat(DONE.filter(o => o.make === '완료')).filter(o => isLater(o)).length;
  $('#kcount').innerHTML = `대기 <b>${b.count}</b>건 · 완료 <b>${DONE.filter(o => o.make === '완료').length + PENDING_DONE.size}</b>건${laterN ? ` <span class="laterchip">🎒 하교 후 결제 ${laterN}건</span>` : ''}`;
  // 다른 페이지에 반짝이는 주문이 있으면 페이지 표시도 알림
  const flashPages = laid.map((p, i) => p.some(it => isFlash(it.o)) ? i : -1).filter(i => i >= 0 && i !== PAGE);
  $('#pageNo').textContent = (PAGE + 1) + ' / ' + pages + (flashPages.length ? ' ⚡' : '');
}

async function poll() {
  try {
    const r = await apiGet('orders');
    ORDERS = normOrders(r.orders); DONE = normOrders(r.done);
    // 서버가 이미 반영한 결제 상태는 지역 표시 정리
    ORDERS.forEach(o => { if (LOCAL.has(o.id) && LOCAL.get(o.id) === o.payStatus) LOCAL.delete(o.id); });
    const ids = new Set(ORDERS.map(o => o.id));
    if (SEEN && ORDERS.some(o => !SEEN.has(o.id))) beep();
    SEEN = ids;
    setConn(true);
    render(); checkAlarms();
  } catch (e) { setConn(false); }
}
function setConn(ok) {
  OK = ok; const c = $('#conn');
  c.textContent = ok ? (isDemo() ? '● 데모 모드' : '● 연결됨') : '● 연결 끊김';
  c.style.color = ok ? '#7be08f' : '#ff8a73';
}

async function setPay(id) {
  LOCAL.set(id, '결제완료'); render();
  try { await apiPost('status', { id, field: 'pay', value: 'paid' }); }
  catch (e) { LOCAL.delete(id); render(); toast('저장하지 못했어요. 다시 눌러 주세요'); }
}
function askDone(id) {
  const o = ORDERS.find(x => x.id === id); if (!o) return;
  if (!isPaid(o) && !isLater(o)) {
    const el = document.createElement('div'); el.className = 'overlay';
    el.innerHTML = `<div class="dialog" style="width:520px"><div class="h2">${o.no}번 · ${esc(o.name || '손글씨 이름')}</div>
      <div style="font-size:19px;margin:12px 0 24px;line-height:1.5">아직 <b style="color:#e0533d">${payLabel(o)}</b> 전이에요.<br>그래도 제작 완료로 넘길까요?</div>
      <div class="row-btn"><button class="btn sec" style="flex:1" data-x="no">취소</button><button class="btn" style="flex:1;background:#151217;color:#fff" data-x="yes">그래도 완료</button></div></div>`;
    $('#stage').appendChild(el);
    el.addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (!x) return; el.remove(); if (x.dataset.x === 'yes') markDone(o); });
  } else markDone(o);
}
function markDone(o) {
  // 5초 동안 되돌리기 가능, 그 뒤 서버에 저장
  const tm = setTimeout(async () => {
    try { await apiPost('status', { id: o.id, field: 'make', value: 'done' }); PENDING_DONE.delete(o.id); poll(); }
    catch (e) { PENDING_DONE.delete(o.id); render(); toast('저장하지 못했어요. 다시 눌러 주세요'); }
  }, 5000);
  PENDING_DONE.set(o.id, tm); render();
  toast(`${o.no}번 제작 완료 <button class="btn" style="height:40px;font-size:16px;background:#ffd84d;color:#151217" id="undoBtn">되돌리기</button>`, 5000);
  const b = $('#undoBtn'); if (b) b.onclick = () => { clearTimeout(PENDING_DONE.get(o.id)); PENDING_DONE.delete(o.id); render(); $('#toast').classList.remove('show'); };
}

async function toggleLater(id) {
  const o = ORDERS.concat(DONE).find(x => x.id === id); if (!o) return;
  const on = !isLater(o);
  // 14:20 이후에 직접 지정한 건 방금 확인한 것이므로 반짝임·알림 없이
  if (on && laterTime()) { setAck('later:' + id); setAlerted('later:' + id); }
  LOCAL.set(id, on ? '하교후결제' : (o.pay === 'cash' ? '미결제' : '입금대기')); render();
  try { await apiPost('status', { id, field: 'later', value: on ? 'on' : 'off' }); toast(on ? `${o.no}번 · 하교 후 결제로 표시했어요` : `${o.no}번 · 하교 후 결제를 해제했어요`); }
  catch (e) { LOCAL.delete(id); render(); toast('저장하지 못했어요. 다시 눌러 주세요'); }
}
function ackCard(id) {
  const o = ORDERS.concat(DONE).find(x => x.id === id); if (!o) return;
  if (resDue(o)) setAck('res:' + id);
  if (isLater(o) && laterTime()) setAck('later:' + id);
  render();
  if (!$$('.tray.flash').length) hideAlarm();
}

// 알림: 소리(째깍째깍/뻐꾸기) + 위쪽 배너. 반짝이는 카드가 남아 있으면 1분마다 다시 (최대 5번)
let RING_COUNT = 0;
function showAlarm(html) {
  let bar = $('#alarmBar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'alarmBar'; $('#stage').appendChild(bar); }
  bar.innerHTML = html + '<button id="alarmClose">닫기</button>';
  $('#alarmClose').onclick = hideAlarm;
  clearTimeout(showAlarm._t); showAlarm._t = setTimeout(hideAlarm, 20000);   // 20초 뒤 자동으로 닫힘 (카드는 계속 반짝임)
}
function hideAlarm() { const b = $('#alarmBar'); if (b) b.remove(); }
function ring() { playAlarm(settings().alarm); }
function checkAlarms() {
  const fresh = [];
  ORDERS.filter(o => resDue(o) && !alerted('res:' + o.id) && !PENDING_DONE.has(o.id)).forEach(o => { setAlerted('res:' + o.id); fresh.push(`⏰ ${o.no}번 ${esc(o.name || '손글씨 이름')} — ${esc(o.pickup)} 수령 예약 (10분 전)`); });
  const lt = laterDue().filter(o => !alerted('later:' + o.id));
  if (lt.length) { lt.forEach(o => setAlerted('later:' + o.id)); fresh.push(`🎒 하교 후 결제 ${lt.length}건 — ${lt.map(o => o.no + '번 ' + esc(o.name || '손글씨')).join(', ')}`); }
  if (fresh.length) { showAlarm(fresh.join('<br>')); RING_COUNT = 0; ring(); render(); }
}
setInterval(() => {   // 1분마다: 아직 아무도 확인 안 한 반짝임이 있으면 다시 울림
  if ($$('.tray.flash').length && RING_COUNT < 5) { RING_COUNT++; ring(); }
}, 60000);

// ───────── 주문 삭제 (사유 + 비밀번호, 시트에는 '삭제'로 남음) ─────────
const DEL_REASONS = ['잘못 주문', '중복 주문', '손님 취소', '개인 사유', '기타'];
function askDelete(o, after) {
  if (!o) return;
  let reason = '';
  const el = document.createElement('div'); el.className = 'overlay'; el.style.zIndex = 700;
  const summary = o.lines.map(l => l.vend ? '자판기 ' + won(l.amount) : `${esc(l.temp)} ${esc(l.name)} ${l.qty}${unitOf(l)}`).join(', ');
  el.innerHTML = `<div class="dialog" style="width:640px">
    <div class="h2" style="color:#c62828">${o.no}번 주문을 정말 삭제하시겠습니까?</div>
    <div class="sub" style="font-size:17px;margin:8px 0 16px">${esc(o.name || '손글씨 이름')} · ${summary} · ${won(o.total)}<br>시트에는 지워지지 않고 <b>'삭제'</b>와 사유가 기록돼요.</div>
    <div style="font-weight:800;margin-bottom:8px">삭제 사유</div>
    <div class="reasons">${DEL_REASONS.map(r => `<button data-r="${r}">${r}</button>`).join('')}</div>
    <input class="field" id="delMemo" maxlength="60" placeholder="자세한 사유 (선택, '기타'는 꼭 적어 주세요)" style="margin-top:10px">
    <div style="font-weight:800;margin:16px 0 8px">비밀번호</div>
    <input class="field" id="delPin" type="password" inputmode="numeric" autocomplete="off" placeholder="삭제 비밀번호">
    <div class="row-btn" style="margin-top:20px"><button class="btn sec" style="flex:1" data-x="no">취소</button><button class="btn" style="flex:1;background:#c62828;color:#fff" data-x="yes">삭제하기</button></div></div>`;
  $('#stage').appendChild(el);
  el.addEventListener('click', async e => {
    const r = e.target.closest('[data-r]');
    if (r) { reason = r.dataset.r; $$('[data-r]', el).forEach(b => b.classList.toggle('on', b === r)); return; }
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'no') { el.remove(); return; }
    const memo = $('#delMemo', el).value.trim(); const pin = $('#delPin', el).value.trim();
    if (!reason) { toast('삭제 사유를 골라 주세요'); return; }
    if (reason === '기타' && !memo) { toast("'기타'는 사유를 적어 주세요"); return; }
    if (!pin) { toast('비밀번호를 넣어 주세요'); return; }
    x.disabled = true;
    try {
      await apiPost('status', { id: o.id, field: 'delete', value: memo ? reason + ' - ' + memo : reason, pin });
      el.remove(); ORDERS = ORDERS.filter(y => y.id !== o.id); DONE = DONE.filter(y => y.id !== o.id); render();
      toast(`${o.no}번 주문을 삭제했어요 (${esc(reason)})`); if (after) after(); poll();
    } catch (err) {
      x.disabled = false;
      toast(/pin/.test(err.message) ? '비밀번호가 맞지 않아요' : '삭제하지 못했어요. 다시 눌러 주세요');
      if (/pin/.test(err.message)) { $('#delPin', el).value = ''; $('#delPin', el).focus(); }
    }
  });
}

function showHistory() {
  openHistory({ date: todayStr(), actions: {
    restore: async o => {
      try { await apiPost('status', { id: o.id, field: 'make', value: 'wait' }); toast(`${o.no}번 주문을 다시 올렸어요`); poll(); }
      catch (err) { toast('복구하지 못했어요'); }
    },
    del: (o, after) => askDelete(o, after),
  } });
}

function init() {
  const PREVIEW = /preview/.test(location.search + location.hash);
  if (!PREVIEW && settings().role !== 'kitchen') { const s = settings(); s.role = 'kitchen'; saveSettings(s); }
  applyTheme({ snow: false }); fitStage();   // 직원 화면은 눈 효과 없이
  const d = new Date(); $('#kdate').textContent = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  $('#grid').addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (!b) { const t = e.target.closest('.tray[data-oid]'); if (t) ackCard(t.dataset.oid); return; }
    if (b.dataset.k === 'later') toggleLater(b.dataset.id);
    if (b.dataset.k === 'pay') setPay(b.dataset.id);
    if (b.dataset.k === 'done') askDone(b.dataset.id);
    if (b.dataset.k === 'del') askDelete(ORDERS.concat(DONE).find(x => x.id === b.dataset.id));
  });
  $('#prev').onclick = () => { PAGE = Math.max(0, PAGE - 1); render(); };
  $('#next').onclick = () => { PAGE++; render(); };
  $('#histBtn').onclick = showHistory;
  $('#startBtn').onclick = () => { $('#startOv').remove(); try { audioOut(); } catch (e) { } beep(); };
  longPress($('#ktitle'), 2000, () => openSettings());
  render(); poll();
  setInterval(poll, Math.max(2, settings().poll) * 1000);
  setInterval(() => { render(); checkAlarms(); }, 30000);
  // 날짜가 바뀌면 새로고침 (주문번호 1번부터)
  setInterval(() => { const n = new Date(); if (n.getDate() !== d.getDate()) location.reload(); }, 60000);
  startVersionCheck(() => visible().length === 0);
}
init();
