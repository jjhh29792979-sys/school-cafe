// 안쪽 주문 확인 패드
const PER_PAGE = 8;
let ORDERS = [], DONE = [], PAGE = 0, SEEN = null, OK = false;
const PENDING_DONE = new Map();   // 제작 완료 후 5초 되돌리기 대기 중
const LOCAL = new Map();          // 서버 반영 전 화면에 먼저 보여 줄 결제 상태

const isBlack = o => o.pay === 'cash' || (o.c1000 + o.c2000) > 0;
const isPaid = o => (LOCAL.has(o.id) ? LOCAL.get(o.id) : o.payStatus) === '결제완료';

function visible() { return ORDERS.filter(o => !PENDING_DONE.has(o.id)); }

function trayHtml(o) {
  const black = isBlack(o); const paid = isPaid(o);
  const payTxt = (o.pay === 'cash' ? '현금' : '계좌이체') + ((o.c1000 + o.c2000) ? ' · 쿠폰' : '') + ' ' + won(o.total);
  const name = o.nameImg && !o.name ? `<img src="${o.nameImg}" alt="손글씨 이름">` : esc(o.name || '(이름 없음)');
  const lines = o.lines.map(l => l.vend
    ? `<div style="font-size:15px;font-weight:700;margin-top:4px">자판기 계좌이체</div><div class="vend">현금 ${won(l.amount)} 전달</div>`
    : `<div class="ol"><span class="tt ${l.temp === '핫' ? 'hot' : 'ice'}">${esc(l.temp || '')}</span>
        <span>${esc(l.name)}${l.shots ? `<span class="sh">샷+${l.shots}</span>` : ''}${l.tumb ? `<span class="tu">텀블러${l.tumb}개</span>` : ''}</span>
        <span class="qq">${l.qty}${l.temp ? '잔' : '개'}</span></div>`).join('');
  const payBtn = paid ? `<span class="paid">✓ ${black ? '결제 완료' : '입금 확인'}</span>`
    : `<button class="paybtn" data-k="pay" data-id="${esc(o.id)}">${black ? '결제 완료' : '입금 확인'}</button>`;
  return `<div class="tray ${black ? 'k' : 'w'}"><div class="hd"><span class="num">${o.no}</span><span class="tm">${esc(String(o.time).slice(0, 5))}</span><span class="pay">${payTxt}</span></div>
    <div class="nm">${name}</div><div class="lines">${lines}</div>
    <div class="ft"><button class="mk" data-k="done" data-id="${esc(o.id)}">제작 완료</button><div>${payBtn}</div></div></div>`;
}

function render() {
  const list = visible();
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  PAGE = Math.min(PAGE, pages - 1);
  const slice = list.slice(PAGE * PER_PAGE, PAGE * PER_PAGE + PER_PAGE);
  $('#grid').innerHTML = slice.length ? slice.map(trayHtml).join('') : '<div class="k-empty">대기 중인 주문이 없어요</div>';
  $('#pageNo').textContent = (PAGE + 1) + ' / ' + pages;
  $('#prev').disabled = PAGE === 0; $('#next').disabled = PAGE >= pages - 1;
  $('#kcount').innerHTML = `대기 <b>${list.length}</b>건 · 완료 <b>${DONE.length + PENDING_DONE.size}</b>건`;
}

async function poll() {
  try {
    const r = await apiGet('orders');
    ORDERS = r.orders || []; DONE = r.done || [];
    // 서버가 이미 반영한 결제 상태는 지역 표시 정리
    ORDERS.forEach(o => { if (LOCAL.has(o.id) && LOCAL.get(o.id) === o.payStatus) LOCAL.delete(o.id); });
    const ids = new Set(ORDERS.map(o => o.id));
    if (SEEN && ORDERS.some(o => !SEEN.has(o.id))) beep();
    SEEN = ids;
    setConn(true);
    render();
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
  if (!isPaid(o)) {
    const el = document.createElement('div'); el.className = 'overlay';
    el.innerHTML = `<div class="dialog" style="width:520px"><div class="h2">${o.no}번 · ${esc(o.name || '손글씨 이름')}</div>
      <div style="font-size:19px;margin:12px 0 24px;line-height:1.5">아직 <b style="color:#e0533d">${isBlack(o) ? '결제 완료' : '입금 확인'}</b> 전이에요.<br>그래도 제작 완료로 넘길까요?</div>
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

function showHistory() {
  const el = document.createElement('div'); el.className = 'overlay';
  const rows = DONE.length ? DONE.map(o => `<div class="hr"><b style="font-size:22px">${o.no}</b><span>${esc(String(o.time).slice(0, 5))}</span>
      <span>${esc(o.name || '손글씨')} · ${o.lines.map(l => l.vend ? '자판기 ' + won(l.amount) : esc(l.temp + ' ' + l.name) + ' ' + l.qty).join(', ')}</span>
      <span>${o.pay === 'cash' ? '현금' : '계좌'} ${won(o.total)}</span><button class="btn sec" style="height:44px;font-size:16px" data-x="restore" data-id="${esc(o.id)}">복구</button></div>`).join('')
    : '<div class="sub" style="padding:30px 0;text-align:center">오늘 완료된 주문이 없어요</div>';
  el.innerHTML = `<div class="dialog hist"><div class="h2">오늘 완료 내역 <small>최근 40건</small></div><div style="margin:10px 0">${rows}</div>
    <div class="row-btn" style="justify-content:flex-end"><button class="btn pri" data-x="close">닫기</button></div></div>`;
  $('#stage').appendChild(el);
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'close') el.remove();
    if (x.dataset.x === 'restore') {
      try { await apiPost('status', { id: x.dataset.id, field: 'make', value: 'wait' }); el.remove(); toast('주문을 다시 올렸어요'); poll(); }
      catch (err) { toast('복구하지 못했어요'); }
    }
  });
}

function init() {
  if (settings().role !== 'kitchen') { const s = settings(); s.role = 'kitchen'; saveSettings(s); }
  fitStage();
  const d = new Date(); $('#kdate').textContent = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  $('#grid').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    if (b.dataset.k === 'pay') setPay(b.dataset.id);
    if (b.dataset.k === 'done') askDone(b.dataset.id);
  });
  $('#prev').onclick = () => { PAGE = Math.max(0, PAGE - 1); render(); };
  $('#next').onclick = () => { PAGE++; render(); };
  $('#histBtn').onclick = showHistory;
  $('#startBtn').onclick = () => { $('#startOv').remove(); beep(); };
  longPress($('#ktitle'), 5000, () => openSettings());
  render(); poll();
  setInterval(poll, Math.max(2, settings().poll) * 1000);
  // 날짜가 바뀌면 새로고침 (주문번호 1번부터)
  setInterval(() => { const n = new Date(); if (n.getDate() !== d.getDate()) location.reload(); }, 60000);
  startVersionCheck(() => visible().length === 0);
}
init();
