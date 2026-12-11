// 주문 패드
let MENU = ensureCoupon(LS.get('menu', null) || DEFAULT_MENU);
const SHOT = CONFIG.SHOT_PRICE, TD = CONFIG.TUMBLER_DISCOUNT;
const TEMP_TXT = { HOT: '핫', ICE: '아이스', '': '' };

const S = {};
function resetState() {
  Object.assign(S, { screen: 'menu', cat: cats()[0], lines: [], c: {}, name: '', nameImg: '', hand: false, pickup: '', pick: null,
    pay: null, opt: null, vendAmt: 0, done: null, confirmHome: false });
}
// 신메뉴로 체크한 메뉴가 있으면 맨 앞에 '신메뉴' 칸이 생김 (없으면 안 보임)
const NEW_CAT = '신메뉴';
function cats() { const o = []; MENU.forEach(m => { if (!o.includes(m.cat)) o.push(m.cat); }); return MENU.some(m => m.isNew) ? [NEW_CAT].concat(o) : o; }
const catItems = c => c === NEW_CAT ? MENU.filter(m => m.isNew) : MENU.filter(m => m.cat === c);
const byId = id => MENU.find(m => m.id === id);
const hasVend = () => S.lines.some(l => l.vend);
const hasDrinks = () => S.lines.some(l => !l.vend);
const lineAmt = l => l.vend ? l.price : l.qty * (l.price + l.shots * SHOT);
const qtyUnit = l => unitOf(l);
const canTake = m => !!m && m.id !== 'VEND' && m.temp !== 'NONE' && m.temp !== 'COUPON';   // 테이크아웃 잔은 음료만

function totals() {
  let drinks = 0, vend = 0, td = 0;
  S.lines.forEach(l => {
    if (l.vend) vend += l.price; else drinks += lineAmt(l);
    if (l.tumbOk) td += Math.min(l.tumb, l.qty) * TD;
  });
  const cd = CONFIG.COUPONS.reduce((s, v) => s + (S.c[v] || 0) * v, 0);
  return { sub: drinks + vend, drinks, vend, td, cd, over: td + cd > drinks, total: vend + Math.max(0, drinks - td - cd) };
}

// ───────── 화면 그리기 ─────────
function render() {
  const z = $('#zoomwrap');
  let h = '';
  document.body.classList.toggle('on-menu', S.screen === 'menu'); document.body.classList.toggle('on-done', S.screen === 'done');
  if (S.screen === 'menu') h = menuScr();
  else if (S.screen === 'discount') h = discountScr();
  else if (S.screen === 'name') h = nameScr();
  else if (S.screen === 'pay') h = payScr();
  else if (S.screen === 'confirm') h = confirmScr();
  else if (S.screen === 'qr') h = qrScr();
  else if (S.screen === 'vend') h = vendScr();
  else if (S.screen === 'done') h = doneScr();
  if (S.opt) h += optModal();
  if (S.pick) h += pickModal();
  if (S.confirmHome) h += `<div class="overlay"><div class="dialog" style="width:520px"><div class="h2">처음으로 돌아갈까요?</div>
    <div class="sub" style="margin:12px 0 24px;font-size:18px">담은 메뉴와 입력한 내용이 모두 지워져요.</div>
    <div class="row-btn"><button class="btn sec" style="flex:1" data-a="home-no">계속 주문</button><button class="btn pri" style="flex:1" data-a="home-yes">처음으로</button></div></div></div>`;
  z.innerHTML = h;
  if (S.screen === 'name') bindName();
}

function sideBar() {
  return `<div class="side"><div class="logo lp" id="logo">CAFE <span class="cafe-nm">쉼표</span><small>학교 카페 주문</small></div>
    <div class="tabs ${cats().length > 9 ? 'many' : ''}">${cats().map(c => `<button class="tab ${c === S.cat ? 'on' : ''} ${c === NEW_CAT ? 'newtab' : ''}" data-a="cat" data-v="${esc(c)}">${c === NEW_CAT ? '✨ ' : ''}${esc(c)}</button>`).join('')}</div>
    <div class="xbadge"><div>${'Merry'.split('').map(ch => `<b>${ch}</b>`).join('')}</div><div>${'Christmas'.split('').map(ch => `<b>${ch}</b>`).join('')}</div></div>
    ${currentThemeId() === 'ocean' ? summerBadge() : ''}
    <button class="zoombtn" data-a="zoom">🔍 크게 보기</button></div>`;
}
function badges(m) {
  if (m.temp === 'HOT_ICE') return '<span class="b hot">HOT</span><span class="b ice">ICE</span>';
  if (m.temp === 'ICE_ONLY') return '<span class="b ice">ICE ONLY</span>';
  if (m.temp === 'HOT_ONLY') return '<span class="b hot">HOT</span>';
  if (m.temp === 'COUPON') return '';   // 쿠폰은 가격 자리에 1,000 · 2,000원
  return '';
}
function menuScr() {
  const items = catItems(S.cat);
  return `<div class="scr">${sideBar()}
    <div class="main"><div class="h1">${S.cat === NEW_CAT ? '✨ ' : ''}${esc(S.cat)}</div>
      <div class="sub">메뉴를 누르면 온도와 개수를 고를 수 있어요 · 개인 텀블러 1잔당 ${won(TD)} 할인 (에스프레소·샷 제외)</div>
      <div class="grid">${items.map(m => `<button class="card ${isSold(m.id) ? 'sold' : ''}" data-a="menu" data-v="${esc(m.id)}">${isSold(m.id) ? '<div class="soldtag">품절</div>' : ''}${m.isNew ? '<span class="newrib">NEW</span>' : ''}
        <div class="n">${esc(m.name)}</div>${m.note ? `<div class="note" ${m.id === 'VEND' ? 'style="color:#6d6380;font-weight:600"' : ''}>${esc(m.note)}</div>` : ''}
        <div class="p">${m.id === 'VEND' ? '금액 직접 입력' : m.temp === 'COUPON' ? '1,000 · 2,000원' : won(m.price)}</div><div class="badges">${badges(m)}</div></button>`).join('')}</div></div>
    ${cartPanel()}</div>`;
}
function lineHtml(l, i, withX) {
  const temp = l.vend ? '<span class="t none">자판기</span>' : l.temp ? `<span class="t ${tempCls(l)}">${isCouponLine(l) ? '쿠폰' : l.temp}</span>` : '<span class="t none">기타</span>';
  const edit = withX && !l.vend;   // 장바구니 줄을 누르면 옵션 창에서 고치기
  return `<div class="line${edit ? ' edit' : ''}" ${edit ? `data-a="line-edit" data-v="${i}"` : ''}>${temp}<div><b>${isCouponLine(l) ? esc(l.temp) + ' ' : ''}${esc(l.name)}</b>${l.shots ? `<span class="sh">샷+${l.shots}</span>` : ''}${l.tumb ? `<span class="tumb">텀블러${l.tumb}개</span>` : ''}${l.take ? `<span class="take">테이크아웃${l.take}</span>` : ''}${edit ? '<div class="edhint">눌러서 고치기 ✎</div>' : ''}</div>
    <div>${withX && !l.vend
      ? `<div class="stp"><button data-a="line-dec" data-v="${i}" ${l.qty <= 1 ? 'disabled' : ''} aria-label="한 개 빼기">−</button><b>${l.qty}</b><button data-a="line-inc" data-v="${i}" ${l.qty >= 20 ? 'disabled' : ''} aria-label="한 개 더하기">+</button></div>`
      : `<div class="q">${l.vend ? '' : l.qty + qtyUnit(l)}</div>`}<div class="a">${won(lineAmt(l))}</div></div>
    ${withX ? `<button class="x" data-a="line-x" data-v="${i}">✕</button>` : '<span></span>'}</div>`;
}
function sumHtml(t, big) {
  const cups = S.lines.filter(l => !l.vend).reduce((s, l) => s + l.qty, 0);
  return `<div class="sum" ${big ? 'style="font-size:19px"' : ''}><div><span>주문 금액</span><span>${won(t.sub)}</span></div>
    ${t.td ? `<div><span>텀블러 할인</span><span>−${won(t.td)}</span></div>` : ''}
    ${CONFIG.COUPONS.filter(v => S.c[v]).map(v => `<div><span>쿠폰 ${won(v)} × ${S.c[v]}</span><span>−${won(v * S.c[v])}</span></div>`).join('')}
    <div class="tot" ${big ? 'style="font-size:30px"' : ''}><span>결제 금액</span><span>${won(t.total)}</span></div>
    ${t.over ? '<div class="warn">할인이 음료 금액보다 많아 음료는 0원으로 계산돼요</div>' : ''}</div>`;
}
function cartPanel() {
  const t = totals(); const n = S.lines.filter(l => !l.vend).reduce((s, l) => s + l.qty, 0);
  return `<div class="cart"><h3 class="cart-hd"><span>장바구니 <span style="font-size:15px;color:#7a6f8a">${n ? n + '개' : ''}</span></span><button class="recent-btn" data-a="recent">🧾 이전 주문 내역</button></h3>
    <div class="list">${S.lines.length ? S.lines.map((l, i) => lineHtml(l, i, true)).join('') : '<div class="empty">메뉴를 눌러<br>담아 주세요</div>'}</div>
    ${sumHtml(t)}
    <div class="row-btn" style="margin-top:12px"><button class="btn sec" style="width:110px;font-size:18px" data-a="clear" ${S.lines.length ? '' : 'disabled'}>전체삭제</button>
    <button class="btn pri" style="flex:1" data-a="menu-next" ${S.lines.length ? '' : 'disabled'}>다음</button></div></div>`;
}
function flow(on) {
  const names = hasDrinks() ? ['메뉴', '할인', '이름', '결제 수단', '확인'] : ['메뉴', '이름', '확인'];
  const idx = { menu: 1, vend: 1, discount: 2, name: hasDrinks() ? 3 : 2, pay: 4, confirm: hasDrinks() ? 5 : 3, qr: hasDrinks() ? 5 : 3 }[on];
  return `<div class="flow">${names.map((n, i) => `<div class="fs ${i + 1 === idx ? 'on' : i + 1 < idx ? 'ok' : ''}"><b>${i + 1}</b>${n}</div>${i < names.length - 1 ? '<span class="arr">›</span>' : ''}`).join('')}
    <button class="home" data-a="home">처음으로</button></div>`;
}
function orderSummary() {
  return `<div class="panel col" style="width:420px"><div class="h2" style="font-size:20px;margin-bottom:4px">주문 내역</div>
    <div style="flex:1;overflow:auto">${S.lines.map((l, i) => lineHtml(l, i, false)).join('')}</div>${sumHtml(totals())}</div>`;
}
function stepper(act, v, val, sm) {
  return `<span class="step ${sm ? 'sm' : ''}"><button data-a="${act}" data-v="${v}" data-d="-1">−</button><span>${val}</span><button data-a="${act}" data-v="${v}" data-d="1">+</button></span>`;
}

function discountScr() {
  const t = totals(); const tumbN = S.lines.reduce((s, l) => s + (l.tumbOk ? Math.min(l.tumb, l.qty) : 0), 0);
  return `<div class="scr">${flow('discount')}<div class="body">
    <div class="panel col" style="flex:1"><div class="h1">할인을 선택해 주세요</div><div class="sub">쿠폰이 없으면 바로 '다음'을 누르세요</div>
      ${CONFIG.COUPONS.map(v => `<div class="prow" style="padding:22px 0"><div class="k" style="font-size:24px">쿠폰 ${won(v)}권</div>${stepper('coupon', v, S.c[v] || 0)}</div>`).join('')}
      <div class="prow" style="padding:22px 0"><div class="k" style="font-size:24px">텀블러 할인<small>메뉴 담을 때 체크한 잔 수로 자동 계산 · 1잔당 ${won(TD)}</small></div>
        <div style="font-size:22px;font-weight:900" class="P">${tumbN}개 · −${won(t.td)}</div></div>
      <div style="margin-top:16px;background:#fff6e0;border-radius:14px;padding:14px 18px;font-size:16px;font-weight:700;color:#8a5a00">쿠폰은 음료 받을 때 직원에게 보여 주세요</div>
      <div class="row-btn" style="margin-top:auto"><button class="btn sec" style="width:200px" data-a="go" data-v="menu">이전</button><button class="btn pri" style="flex:1" data-a="go" data-v="name">다음</button></div></div>
    ${orderSummary()}</div></div>`;
}

function nameScr() {
  const top = `<div class="h1">${S.hand ? '성함을 펜으로 써 주세요' : '주문자 성함을 입력해 주세요'}</div><div class="sub">음료가 나오면 성함으로 불러 드려요</div>`;
  const body = S.hand
    ? `<div style="position:relative;margin-top:16px"><canvas id="handCv" width="1000" height="320"></canvas>
        <button class="btn sec" style="position:absolute;right:14px;top:14px;height:44px;font-size:16px" data-a="hand-clear">지우기</button></div>`
    : `<div style="display:flex;gap:16px;margin-top:18px"><input id="nameBox" maxlength="20" autocomplete="off" value="${esc(S.name)}" placeholder="여기를 눌러 입력">
        <button class="handbtn" data-a="hand-on"><span style="font-size:22px">✎</span>손글씨로 쓰기</button></div>
        <div class="sub" style="margin-top:14px">입력칸을 누르면 키보드가 올라와요</div>`;
  const resv = S.pickup
    ? `<div class="resv on"><span>⏰ <b>${esc(S.pickup)}</b>에 받으러 올게요</span><button class="btn sec" style="height:48px;font-size:16px" data-a="pick-open">시간 바꾸기</button><button class="btn sec" style="height:48px;font-size:16px" data-a="pick-clear">예약 취소</button></div>`
    : `<button class="resv" data-a="pick-open"><span style="font-size:24px">⏰</span><span><b>음료 수령 예약</b><small>지금 주문하고 나중에 받으러 올 때 눌러요</small></span></button>`;
  return `<div class="scr">${flow('name')}<div class="body"><div class="panel col" style="flex:1">${top}${body}${resv}
    <div class="row-btn" style="margin-top:auto">${S.hand ? '<button class="btn sec" style="width:240px;font-size:18px" data-a="hand-off">⌨ 키보드로 입력</button>' : ''}
      <span style="flex:1"></span><button class="btn sec" style="width:180px" data-a="go" data-v="${hasDrinks() ? 'discount' : 'menu'}">이전</button>
      <button class="btn pri" style="width:300px" data-a="name-next">다음</button></div></div></div></div>`;
}
let HAND_DRAWN = false;
function bindName() {
  const inp = $('#nameBox');
  if (inp) inp.addEventListener('input', () => { S.name = inp.value; });
  const cv = $('#handCv'); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d1530';
  HAND_DRAWN = false;
  if (S.nameImg) { const im = new Image(); im.onload = () => { ctx.drawImage(im, 0, 0, 1000, 320); HAND_DRAWN = true; }; im.src = S.nameImg; }
  let drawing = false;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { e.stopPropagation(); drawing = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y); ctx.stroke(); HAND_DRAWN = true; });
  cv.addEventListener('pointermove', e => { e.stopPropagation(); if (!drawing) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { e.stopPropagation(); drawing = false; }));
}
function exportHand() {
  const cv = $('#handCv'); if (!cv || !HAND_DRAWN) return '';
  const o = document.createElement('canvas'); o.width = 300; o.height = 96;
  o.getContext('2d').drawImage(cv, 0, 0, 300, 96);
  return o.toDataURL('image/png');
}

function payScr() {
  const t = totals();
  return `<div class="scr">${flow('pay')}<div class="body"><div class="col" style="flex:1">
    <div class="h1">결제 방법을 골라 주세요</div><div class="sub">결제 금액 <b class="P" style="font-size:20px">${won(t.total)}</b></div>
    <div style="display:flex;gap:24px;margin-top:20px">
      <button class="paycard cash" data-a="pay" data-v="cash"><svg width="110" height="70" viewBox="0 0 120 80"><rect x="4" y="10" width="112" height="60" rx="8" fill="#1d1530"/><circle cx="60" cy="40" r="16" fill="#fff"/></svg><b>현금</b><span>음료를 받을 때<br>현금을 내 주세요</span></button>
      <button class="paycard tr" data-a="pay" data-v="transfer"><svg style="color:var(--p)" width="80" height="80" viewBox="0 0 90 90"><rect x="5" y="5" width="80" height="80" rx="10" fill="none" stroke="currentColor" stroke-width="7"/><rect x="20" y="20" width="18" height="18" fill="currentColor"/><rect x="52" y="20" width="18" height="18" fill="currentColor"/><rect x="20" y="52" width="18" height="18" fill="currentColor"/><rect x="54" y="54" width="10" height="10" fill="currentColor"/></svg><b>계좌이체</b><span>QR을 찍어<br>${esc(CONFIG.ACCOUNT_BANK)}로 이체해 주세요</span></button></div>
    <div style="margin-top:auto"><button class="btn sec" style="width:200px" data-a="go" data-v="name">이전</button></div></div>
    ${orderSummary()}</div></div>`;
}

function nameView() {
  return S.nameImg && !S.name.trim() ? `<img src="${S.nameImg}" style="height:44px;vertical-align:middle">` : `<b style="font-size:22px">${esc(S.name)}</b>`;
}
function confirmScr() {
  const t = totals();
  const rows = S.lines.map((l, i) => `<tr><td>${l.vend ? '<span class="t none">자판기</span>' : l.temp ? `<span class="t ${tempCls(l)}">${isCouponLine(l) ? '쿠폰' : l.temp}</span>` : '<span class="t none">기타</span>'}</td>
    <td style="font-weight:800">${isCouponLine(l) ? esc(l.temp) + ' ' : ''}${esc(l.name)}${l.shots ? `<span class="sh">샷+${l.shots}</span>` : ''}</td>
    <td>${!l.vend && l.tumbOk   // 확인 화면에서도 텀블러 개수 바로 고치기
      ? `<div class="tstp"><button data-a="line-tdec" data-v="${i}" ${l.tumb <= 0 ? 'disabled' : ''} aria-label="텀블러 한 개 빼기">−</button><b>${l.tumb}</b><button data-a="line-tinc" data-v="${i}" ${l.tumb + (l.take || 0) >= l.qty ? 'disabled' : ''} aria-label="텀블러 한 개 더하기">+</button></div>`
      : '<span style="color:#bbb">—</span>'}</td>
    <td>${!l.vend && l.takeOk   // 테이크아웃 잔 (텀블러 + 테이크아웃 ≤ 잔 수)
      ? `<div class="tstp tkstp"><button data-a="line-kdec" data-v="${i}" ${(l.take || 0) <= 0 ? 'disabled' : ''} aria-label="테이크아웃 한 잔 빼기">−</button><b>${l.take || 0}</b><button data-a="line-kinc" data-v="${i}" ${l.tumb + (l.take || 0) >= l.qty ? 'disabled' : ''} aria-label="테이크아웃 한 잔 더하기">+</button></div>`
      : '<span style="color:#bbb">—</span>'}</td>
    <td style="font-weight:900">${l.vend ? '' : l.qty + qtyUnit(l)}</td><td style="text-align:right">${won(lineAmt(l))}</td></tr>`).join('');
  return `<div class="scr">${flow('confirm')}<div class="body">
    <div class="panel col" style="flex:1"><div class="h1">주문 내용을 확인해 주세요</div><div class="sub">맞으면 '주문하기'를 눌러 주세요</div>
      <div style="flex:1;overflow:auto;margin-top:10px"><table class="ct"><tr><th>온도</th><th>메뉴</th><th>텀블러 <span style="font-weight:500;font-size:13px;color:#7a6f8a">(1개 −${won(TD)})</span></th><th>테이크아웃</th><th>수량</th><th style="text-align:right">금액</th></tr>${rows}</table></div>
      <div style="display:flex;gap:30px;margin-top:16px;font-size:18px;align-items:center"><div>주문자 ${nameView()}</div><div>결제 <b style="font-size:22px" class="P">${S.pay === 'cash' ? '현금' : '계좌이체'}</b></div>${S.pickup ? `<div>수령 예약 <b style="font-size:22px;color:#b26a00">⏰ ${esc(S.pickup)}</b></div>` : ''}</div></div>
    <div class="col" style="width:400px"><div class="panel">${sumHtml(t, true)}</div>
      <button class="btn pri big" style="margin-top:auto;height:90px" data-a="order">주문하기</button>
      <button class="btn sec" style="margin-top:12px" data-a="go" data-v="${hasVend() ? 'name' : 'pay'}">이전으로</button></div></div></div>`;
}
function qrScr() {
  const t = totals(); const s = settings(); const d = S.done || {};
  return `<div class="scr">${flow('qr')}<div class="qr-ok">✅ 주문이 들어갔어요 · 주문번호 <b>${d.no || (d.failed ? '보내는 중' : '…')}</b> · 음료를 바로 만들기 시작해요</div><div class="body" style="align-items:center;justify-content:center;gap:40px;padding-top:70px">
    <div class="panel" style="width:430px;height:460px;display:flex;align-items:center;justify-content:center;flex-direction:column">
      <img src="${esc(s.qrUrl)}" style="width:340px;height:340px;object-fit:contain" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
      <div style="display:none;font-size:18px;color:#7a6f8a;text-align:center;line-height:1.6">QR 이미지가 아직 없어요<br>오른쪽 계좌번호로 보내 주세요</div></div>
    <div style="width:540px"><div class="h1" style="font-size:36px">QR을 찍어 이체해 주세요</div>
      <div class="sub" style="font-size:19px;margin:8px 0 22px">휴대폰 카메라로 QR을 찍거나 아래 계좌로 보내 주세요</div>
      <div class="panel" style="border:3px solid var(--p)"><div style="font-size:17px;color:#6d6380">${esc(CONFIG.ACCOUNT_BANK)}</div>
        <div style="font-size:38px;font-weight:900;letter-spacing:1px">${esc(CONFIG.ACCOUNT_NO)}</div>
        <div style="display:flex;justify-content:space-between;margin-top:12px;font-size:22px;align-items:baseline"><span>보낼 금액</span><b class="P" style="font-size:32px">${won(d.total != null ? d.total : t.total)}</b></div></div>
      <button class="btn pri big" style="width:100%;margin-top:22px" data-a="transferred">이체했어요</button>
      <div class="sub" style="margin-top:12px;font-size:16px;text-align:center">현금으로 바꾸고 싶으면 카운터에 말해 주세요</div></div></div></div>`;
}
function vendScr() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];
  return `<div class="scr">${flow('vend')}<div class="body" style="gap:40px">
    <div class="col" style="flex:1"><div class="h1" style="font-size:36px">자판기 계좌이체</div>
      <div class="sub" style="font-size:19px;margin:8px 0 24px;line-height:1.5">필요한 금액을 계좌이체하면<br>같은 금액을 현금으로 드려요</div>
      <div class="panel" style="border:3px solid var(--p);display:flex;justify-content:space-between;align-items:center"><span style="font-size:20px;font-weight:700">이체할 금액</span><span style="font-size:52px;font-weight:900" class="P">${won(S.vendAmt)}</span></div>
      <div class="row-btn" style="margin-top:16px">${[1000, 5000, 10000].map(v => `<button class="btn sec" style="flex:1" data-a="vend-add" data-v="${v}">+${v.toLocaleString()}</button>`).join('')}
        <button class="btn sec" style="width:120px;font-size:18px" data-a="vend-reset">초기화</button></div>
      <div class="sub" style="margin-top:18px">결제 방법은 계좌이체로 고정돼요 · 할인 적용 없음</div>
      <div style="margin-top:auto"><button class="btn sec" style="width:200px" data-a="go" data-v="menu">메뉴로</button></div></div>
    <div class="col" style="width:420px"><div class="panel" style="background:var(--pl)"><div class="keypad">${keys.map(k => `<button data-a="vend-key" data-v="${k}">${k}</button>`).join('')}</div></div>
      <button class="btn pri big" style="margin-top:auto" data-a="vend-ok" ${S.vendAmt > 0 ? '' : 'disabled'}>장바구니에 담기</button></div></div></div>`;
}
function doneScr() {
  const d = S.done; const t = d.t;
  const notes = [];
  if (d.pay === 'cash') notes.push('현금은 음료 받을 때 내 주세요');
  if (d.coupons) notes.push('쿠폰도 함께 보여 주세요');
  if (d.vend) notes.push(`직원에게 현금 ${won(d.vend)}을 받아 가세요`);
  const who = d.name ? `<b>${esc(d.name)}</b>님을` : '성함으로';
  if (d.pickup) notes.unshift(`⏰ ${esc(d.pickup)}에 받으러 오세요`);
  return `<div class="scr done-scr">
    <div style="font-size:30px;font-weight:700;color:#e3d2f7">${d.no ? '주문이 접수됐어요' : d.failed ? '주문을 보내는 중이에요' : '주문을 보내고 있어요…'}</div>
    <div style="font-size:26px;margin-top:26px">주문번호</div><div class="num">${d.no || '…'}</div>
    <div style="font-size:26px;margin-top:16px">${d.failed && !d.no ? '인터넷이 잠시 끊겼어요. 자동으로 다시 보내요.<br>직원에게 성함을 말씀해 주세요.' : `${d.pickup ? `<b>${esc(d.pickup)}</b>에 맞춰 음료를 준비해 둘게요` : `음료가 나오면 ${who} 불러 드릴게요`}`}</div>
    ${notes.length ? `<div style="margin-top:30px;background:rgba(255,255,255,.14);padding:14px 26px;border-radius:16px;font-size:21px">${notes.join(' · ')}</div>` : ''}
    <button style="position:absolute;bottom:28px;font-size:18px;color:#d8c4f0" data-a="home-yes"><span id="cd"></span> · <u>지금 처음으로</u></button></div>`;
}

// ───────── 음료 수령 예약 시간 고르기 ─────────
const pad2 = n => String(n).padStart(2, '0');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const hm = m => pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
const toMin = s => { const [a, b] = String(s).split(':').map(Number); return a * 60 + b; };
function openPick() {
  const base = S.pickup ? toMin(S.pickup) : Math.ceil((nowMin() + 30) / 5) * 5;
  S.pick = { m: Math.min(base, 23 * 60 + 55) };
}
function pickModal() {
  const m = S.pick.m, past = m <= nowMin();
  const quick = [['+30분', nowMin() + 30], ['+1시간', nowMin() + 60], ['점심 12:30', 750], ['하교 후 14:30', 870]];
  return `<div class="overlay"><div class="modal" style="width:680px">
    <div class="h1">몇 시에 받으러 오실 건가요?</div><div class="sub">예약 시간 10분 전부터 음료를 준비해요</div>
    <div class="pickbig ${past ? 'bad' : ''}">${hm(m)}</div>
    <div style="display:flex;gap:30px;justify-content:center">
      <div style="text-align:center"><div class="sub" style="margin-bottom:6px">시</div>${stepper('pick-h', 0, pad2(Math.floor(m / 60)))}</div>
      <div style="text-align:center"><div class="sub" style="margin-bottom:6px">분 (5분 단위)</div>${stepper('pick-m', 0, pad2(m % 60))}</div></div>
    <div class="row-btn" style="margin-top:18px;flex-wrap:wrap">${quick.map(([t, v]) => `<button class="btn sec" style="flex:1;font-size:17px" data-a="pick-set" data-v="${Math.ceil(v / 5) * 5}">${t}</button>`).join('')}</div>
    <div style="height:28px;margin-top:10px;color:#e0533d;font-weight:800;text-align:center">${past ? '지금보다 뒤의 시간을 골라 주세요' : ''}</div>
    <div class="row-btn"><button class="btn sec" style="width:200px" data-a="pick-cancel">취소</button><button class="btn pri" style="flex:1" data-a="pick-ok" ${past ? 'disabled' : ''}>${hm(m)}에 받으러 올게요</button></div></div></div>`;
}

// ───────── 옵션 창 ─────────
function openOpt(m) {
  const temp = m.temp === 'ICE_ONLY' ? 'ICE' : m.temp === 'HOT_ONLY' ? 'HOT' : m.temp === 'NONE' ? '' : null;
  S.opt = { id: m.id, temp, cups: [{ shots: 0, tumb: false, take: false }] };
}
// 온도 글자 (쿠폰은 '1,000원권'처럼 종류)
function optTempTxt(m, o) { return m.temp === 'COUPON' ? (o.temp ? won(o.temp) + '권' : '') : (TEMP_TXT[o.temp || ''] || ''); }
function optGroups(m, o) {
  const g = {};
  o.cups.forEach(c => { const k = c.shots; g[k] = g[k] || { shots: k, qty: 0, tumb: 0, take: 0 }; g[k].qty++; if (c.tumb) g[k].tumb++; if (c.take) g[k].take++; });
  return Object.values(g).sort((a, b) => b.shots - a.shots);
}
function optModal() {
  const o = S.opt, m = byId(o.id); if (!m) return '';
  const CP = m.temp === 'COUPON';
  const unit = CP ? '장' : m.temp === 'NONE' ? '개' : '잔';
  const price = CP ? (Number(o.temp) || m.price) : m.price;
  let tempRow = '';
  if (m.temp === 'HOT_ICE') tempRow = `<button class="tb hot ${o.temp === 'HOT' ? 'on' : ''}" data-a="opt-temp" data-v="HOT">HOT 핫</button><button class="tb ice ${o.temp === 'ICE' ? 'on' : ''}" data-a="opt-temp" data-v="ICE">ICE 아이스</button>`;
  else if (m.temp === 'ICE_ONLY') tempRow = '<div class="tb ice on fixed" style="display:flex;align-items:center;justify-content:center">ICE ONLY · 아이스로만 제공돼요</div>';
  else if (m.temp === 'HOT_ONLY') tempRow = '<div class="tb hot on fixed" style="display:flex;align-items:center;justify-content:center">HOT · 따뜻하게만 제공돼요</div>';
  else if (CP) tempRow = CONFIG.COUPONS.map(v => `<button class="tb cp ${String(o.temp) === String(v) ? 'on' : ''}" data-a="opt-temp" data-v="${v}">${won(v)}권</button>`).join('');
  const TK = canTake(m);   // 테이크아웃 잔 (음료만)
  const perCup = m.shot || m.tumb || TK;
  const cupRows = perCup ? o.cups.map((c, i) => `<tr><td style="width:110px">${i + 1}${unit}째</td>
      <td>${m.shot ? `<span style="font-size:15px;color:#7a6f8a;margin-right:10px">샷 추가</span>${stepper('cup-shot', i, c.shots, true)}` : ''}</td>
      <td style="text-align:right;white-space:nowrap">${m.tumb ? `<button class="chk ${c.tumb ? 'on' : ''}" data-a="cup-tumb" data-v="${i}"><i>${c.tumb ? '✓' : ''}</i>텀블러 사용</button>` : ''}${TK ? `<button class="chk tkchk ${c.take ? 'on' : ''}" data-a="cup-take" data-v="${i}"><i>${c.take ? '✓' : ''}</i>테이크아웃</button>` : ''}</td></tr>`).join('') : '';
  const groups = optGroups(m, o);
  const tTxt = optTempTxt(m, o);
  const total = o.cups.reduce((s, c) => s + price + c.shots * SHOT - (m.tumb && c.tumb ? TD : 0), 0);
  const ready = (m.temp !== 'HOT_ICE' && !CP) || o.temp;
  return `<div class="overlay"><div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="h1">${esc(m.name)}</div><div style="font-size:22px;font-weight:800" class="P">${CP ? (o.temp ? won(price) : '1,000 · 2,000원') : won(m.price)}</div></div>
    ${m.note ? `<div style="margin-top:6px;font-size:17px;font-weight:800;color:var(--hot)">${esc(m.note)}</div>` : ''}
    <div class="scroll">
    ${tempRow ? `<div class="prow" style="padding:12px 0"><div class="k">${CP ? '종류' : '온도'}</div><div class="temp">${tempRow}</div></div>` : ''}
    <div class="prow" style="padding:12px 0"><div class="k">수량</div>${stepper('opt-qty', 0, o.cups.length)}</div>
    ${perCup ? `<div style="font-size:15px;font-weight:800;color:var(--p);margin-top:10px">${unit}마다 고르기 <span style="font-weight:500;color:#7a6f8a">${m.shot ? `· 샷 1개 +${won(SHOT)} ` : ''}${m.tumb ? `· 텀블러 1개 −${won(TD)}` : ''}</span></div><table class="cups">${cupRows}</table>` : ''}
    <div class="preview"><b>담기면</b><br>${groups.map(g => `${tTxt ? tTxt + ' · ' : ''}${esc(m.name)}${g.shots ? `<span class="sh">샷+${g.shots}</span>` : ''}${g.tumb ? `<span class="tumb">텀블러${g.tumb}개</span>` : ''}${g.take ? `<span class="take">테이크아웃${g.take}</span>` : ''} · ${g.qty}${unit}`).join('<br>')}</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 14px"><span style="font-size:16px;color:#e0533d;font-weight:700">${ready ? '' : CP ? '쿠폰 종류를 골라 주세요' : '온도를 골라 주세요'}</span><span style="font-size:30px;font-weight:900">${won(total)}</span></div>
    <div class="row-btn"><button class="btn sec" style="width:200px" data-a="opt-cancel">취소</button><button class="btn pri" style="flex:1" data-a="opt-add" ${ready ? '' : 'disabled'}>${o.edit ? '고친 내용으로 바꾸기' : '장바구니 담기'}</button></div></div></div>`;
}
// 장바구니 줄 → 옵션 창 (온도·잔 수·잔마다 샷/텀블러를 그대로 채워서)
function editLine(i) {
  const l = S.lines[i]; if (!l || l.vend) return; const m = byId(l.id); if (!m) return;
  const back = { '핫': 'HOT', '아이스': 'ICE' };
  const temp = m.temp === 'COUPON' ? String(l.price) : (back[l.temp] != null ? back[l.temp] : (l.temp ? null : ''));
  const tb = l.tumb || 0, tk = l.take || 0;
  const cups = Array.from({ length: l.qty }, (_, k) => ({ shots: l.shots || 0, tumb: k < tb, take: k >= tb && k < tb + tk }));
  S.opt = { id: m.id, temp, cups, edit: l.key };
}
function addOpt() {
  const o = S.opt, m = byId(o.id);
  if (o.edit) { const at = S.lines.findIndex(l => l.key === o.edit); if (at >= 0) S.lines.splice(at, 1); }   // 고치기: 원래 줄을 빼고 새로 담기
  const temp = optTempTxt(m, o);
  const price = m.temp === 'COUPON' ? (Number(o.temp) || m.price) : m.price;
  optGroups(m, o).forEach(g => {
    const key = m.id + '|' + temp + '|' + g.shots;
    const ex = S.lines.find(l => l.key === key);
    if (ex) { ex.qty += g.qty; ex.tumb += g.tumb; ex.take = (ex.take || 0) + g.take; }
    else S.lines.push({ key, id: m.id, name: m.name, temp, shots: g.shots, qty: g.qty, tumb: g.tumb, take: g.take, price, tumbOk: !!m.tumb, takeOk: canTake(m), vend: false });
    S.lines = sortLines(S.lines, MENU);   // 같은 메뉴끼리 모으기
  });
  S.opt = null;
}

// ───────── 버튼 처리 ─────────
function onAction(a, v, d, el) {
  const T = Number(d);
  switch (a) {
    case 'cat': S.cat = v; break;
    case 'menu': { const m = byId(v); if (!m) return; if (isSold(m.id)) { toast(`${m.name}은(는) 오늘 품절이에요`); return; } if (m.id === 'VEND') { S.vendAmt = 0; S.screen = 'vend'; } else openOpt(m); break; }
    case 'opt-temp': S.opt.temp = v; break;
    case 'opt-qty': { const c = S.opt.cups; if (T > 0) c.push({ shots: 0, tumb: false, take: false }); else if (c.length > 1) c.pop(); break; }
    case 'cup-shot': { const c = S.opt.cups[Number(v)]; c.shots = Math.max(0, Math.min(9, c.shots + T)); break; }
    case 'cup-tumb': { const c = S.opt.cups[Number(v)]; c.tumb = !c.tumb; if (c.tumb) c.take = false; break; }   // 한 잔은 텀블러 또는 테이크아웃 중 하나
    case 'cup-take': { const c = S.opt.cups[Number(v)]; c.take = !c.take; if (c.take) c.tumb = false; break; }
    case 'line-edit': editLine(Number(v)); break;
    case 'line-tinc': { const l = S.lines[Number(v)]; if (l && l.tumbOk && l.tumb + (l.take || 0) < l.qty) l.tumb++; break; }   // 확인 화면 텀블러 + (텀블러+테이크아웃 ≤ 잔 수)
    case 'line-kinc': { const l = S.lines[Number(v)]; if (l && l.takeOk && l.tumb + (l.take || 0) < l.qty) l.take = (l.take || 0) + 1; break; }   // 확인 화면 테이크아웃 +
    case 'line-kdec': { const l = S.lines[Number(v)]; if (l && l.take > 0) l.take--; break; }
    case 'line-tdec': { const l = S.lines[Number(v)]; if (l && l.tumb > 0) l.tumb--; break; }                   // 확인 화면 텀블러 −
    case 'opt-cancel': S.opt = null; break;
    case 'opt-add': addOpt(); break;
    case 'line-x': S.lines.splice(Number(v), 1); break;
    case 'line-inc': { const l = S.lines[Number(v)]; if (l && !l.vend && l.qty < 20) l.qty++; break; }      // 장바구니에서 수량 +
    case 'line-dec': { const l = S.lines[Number(v)]; if (l && !l.vend && l.qty > 1) { l.qty--; l.tumb = Math.min(l.tumb, l.qty); l.take = Math.min(l.take || 0, l.qty - l.tumb); } break; }  // 수량 − (텀블러 개수도 넘지 않게)
    case 'clear': S.lines = []; S.c = {}; break;
    case 'menu-next': if (!S.lines.length) return; S.screen = hasDrinks() ? 'discount' : 'name'; break;
    case 'coupon': S.c[v] = Math.max(0, (S.c[v] || 0) + T); break;
    case 'go': if (S.screen === 'name' && S.hand) S.nameImg = exportHand() || S.nameImg; S.screen = v; break;
    case 'home': if (!S.lines.length && S.screen === 'menu') return; S.confirmHome = true; break;
    case 'home-no': S.confirmHome = false; break;
    case 'home-yes': goHome(); return;
    case 'hand-on': S.hand = true; break;
    case 'pick-open': if (S.hand) S.nameImg = exportHand() || S.nameImg; openPick(); break;
    case 'pick-clear': if (S.hand) S.nameImg = exportHand() || S.nameImg; S.pickup = ''; break;
    case 'pick-h': S.pick.m = Math.max(0, Math.min(23 * 60 + 55, S.pick.m + T * 60)); break;
    case 'pick-m': S.pick.m = Math.max(0, Math.min(23 * 60 + 55, S.pick.m + T * 5)); break;
    case 'pick-set': S.pick.m = Math.min(23 * 60 + 55, Number(v)); break;
    case 'pick-cancel': S.pick = null; break;
    case 'pick-ok': if (S.pick.m > nowMin()) S.pickup = hm(S.pick.m); S.pick = null; break;
    case 'hand-off': S.nameImg = ''; S.hand = false; break;
    case 'hand-clear': { const cv = $('#handCv'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); HAND_DRAWN = false; S.nameImg = ''; return; }
    case 'name-next': {
      if (S.hand) { S.nameImg = exportHand(); if (!S.nameImg) { toast('성함을 써 주세요'); return; } S.name = ''; }
      else { S.name = ($('#nameBox') || {}).value || S.name; S.nameImg = ''; if (!S.name.trim()) { toast('성함을 입력해 주세요'); return; } }
      if (hasVend()) { S.pay = 'transfer'; S.screen = 'confirm'; } else S.screen = 'pay';
      break;
    }
    case 'pay': S.pay = v; S.screen = 'confirm'; break;
    case 'order': { const bad = S.lines.filter(l => isSold(l.id)); if (bad.length) { toast(`${bad.map(l => l.name).join(', ')} 품절이에요. 장바구니에서 빼 주세요`); S.screen = 'menu'; break; } submit(); return; }   // 계좌이체도 '주문하기'를 누르는 순간 주문이 들어감 → 그다음 QR 화면
    case 'recent': showRecent(); return;
    case 'transferred': S.screen = 'done'; if (S.done) S.done.at = Date.now(); Zoom.reset(); break;   // 주문은 이미 들어갔고, 주문번호 화면으로
    case 'to-cash': S.pay = 'cash'; S.screen = 'confirm'; break;
    case 'vend-key': {
      let s = String(S.vendAmt || '');
      if (v === '⌫') s = s.slice(0, -1); else s = (s + v).replace(/^0+/, '');
      S.vendAmt = Math.min(1000000, Number(s) || 0); break;
    }
    case 'vend-add': S.vendAmt = Math.min(1000000, S.vendAmt + Number(v)); break;
    case 'vend-reset': S.vendAmt = 0; break;
    case 'vend-ok': {
      if (!S.vendAmt) return;
      const ex = S.lines.find(l => l.vend);
      if (ex) ex.price += S.vendAmt;
      else S.lines.push({ key: 'VEND', id: 'VEND', name: '자판기 계좌이체', temp: '', shots: 0, qty: 1, tumb: 0, price: S.vendAmt, tumbOk: false, vend: true });
      S.lines = sortLines(S.lines, MENU);
      S.vendAmt = 0; S.screen = 'menu'; break;
    }
    case 'zoom': Zoom.set(settings().zoom, 0, 0); return;
    default: return;
  }
  render();
}

function goHome() { resetState(); Zoom.reset(); closeIdle(); render(); }

// ───────── 주문 보내기 (실패하면 저장해 두고 자동 재전송) ─────────
function payload() {
  const t = totals();
  return {
    clientId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), pickup: S.pickup || '',
    name: S.name.trim(), nameImg: S.name.trim() ? '' : S.nameImg, pay: S.pay,
    sub: t.sub, td: t.td, c1000: S.c[1000] || 0, c2000: S.c[2000] || 0, cd: t.cd, total: t.total, version: APP_VERSION,
    lines: S.lines.map(l => ({ id: l.id, name: takeName(l), take: l.take || 0, temp: l.temp, shots: l.shots, qty: l.qty, tumb: l.tumbOk ? Math.min(l.tumb, l.qty) : 0,
      unit: l.vend ? l.price : l.price + l.shots * SHOT, amount: lineAmt(l) })),
  };
}
async function submit() {
  const p = payload(); const t = totals();
  S.done = { clientId: p.clientId, no: null, failed: false, pay: p.pay, coupons: p.c1000 + p.c2000, vend: t.vend, name: p.name, pickup: p.pickup, at: Date.now(), total: t.total };
  S.screen = p.pay === 'transfer' ? 'qr' : 'done'; Zoom.reset(); render();
  try {
    const r = await apiPost('order', p);
    if (S.done && S.done.clientId === p.clientId) { S.done.no = r.no; if (S.screen === 'done') S.done.at = Date.now(); render(); }
  } catch (e) {
    const q = LS.get('queue', []); q.push(p); LS.set('queue', q);
    if (S.done && S.done.clientId === p.clientId) { S.done.failed = true; render(); }
  }
}
let FLUSHING = false;
async function flushQueue() {
  if (FLUSHING) return; const q = LS.get('queue', []); if (!q.length) return;
  FLUSHING = true;
  try {
    while (q.length) {
      const p = q[0];
      const r = await apiPost('order', p);
      q.shift(); LS.set('queue', q);
      if (S.done && S.done.clientId === p.clientId) { S.done.no = r.no; S.done.at = Date.now(); render(); }
    }
  } catch (e) { } finally { FLUSHING = false; }
}

// ───────── 자리 비움 처리 ─────────
let LAST_TOUCH = Date.now(), IDLE_OPEN = null;
function closeIdle() { if (IDLE_OPEN) { IDLE_OPEN.el.remove(); IDLE_OPEN = null; } }
function tick() {
  const now = Date.now();
  if (S.screen === 'done') {
    const limit = S.done.no ? 10000 : 30000;
    const left = Math.ceil((limit - (now - S.done.at)) / 1000);
    const cd = $('#cd'); if (cd) cd.textContent = left > 0 ? `${left}초 뒤 처음 화면으로` : '';
    if (left <= 0 && (S.done.no || !LS.get('queue', []).some(p => p.clientId === S.done.clientId) || now - S.done.at > 60000)) goHome();
    return;
  }
  const busy = S.screen !== 'menu' || S.lines.length || S.opt;
  if (!busy) { closeIdle(); return; }
  // 보통 1분, 계좌이체 QR 화면은 이체하는 데 시간이 걸리니 5분 동안 기다림
  const idleMs = S.screen === 'qr' ? 5 * 60 * 1000 : 60000;
  if (!IDLE_OPEN && now - LAST_TOUCH > idleMs) {
    const el = document.createElement('div'); el.className = 'overlay'; el.style.zIndex = 800;
    el.innerHTML = `<div class="dialog" style="width:540px;text-align:center"><div class="h2">계속 주문하시겠어요?</div>
      <div class="sub" style="font-size:18px;margin:12px 0 24px"><b id="idleN">15</b>초 뒤 처음 화면으로 돌아가요</div>
      <button class="btn pri big" style="width:100%">계속 주문할게요</button></div>`;
    el.querySelector('button').addEventListener('click', () => { LAST_TOUCH = Date.now(); closeIdle(); });
    $('#stage').appendChild(el); IDLE_OPEN = { el, at: now };
  }
  if (IDLE_OPEN) {
    const left = 15 - Math.floor((now - IDLE_OPEN.at) / 1000);
    const n = $('#idleN'); if (n) n.textContent = Math.max(0, left);
    if (left <= 0) goHome();
  }
}

// ───────── 시작 ─────────
async function loadMenu() {
  try {
    const r = await apiGet('menu');
    if (r.menu && r.menu.length) {
      LS.set('menu', r.menu); MENU = ensureCoupon(r.menu); if (r.soldout) setSold(r.soldout);
      if (!cats().includes(S.cat)) S.cat = cats()[0];
      if (S.screen === 'menu' && !S.opt) render();
    }
  } catch (e) { toast('메뉴를 불러오지 못해 저장된 메뉴로 보여요'); }
}
// 이전 주문 내역: 오늘 주문 중 최근 3개 (주문번호·이름 일부·메뉴·상태)
function maskName(n) { n = String(n || ''); if (n.length <= 1) return n; if (n.length === 2) return n[0] + '○'; return n[0] + '○'.repeat(n.length - 2) + n[n.length - 1]; }
async function showRecent() {
  const w = document.createElement('div'); w.className = 'overlay'; w.style.zIndex = 900;
  const box = list => `<div class="dialog recent-box" style="width:680px"><div class="h2">🧾 이전 주문 내역 <span class="sub" style="font-size:15px">오늘 최근 3개</span></div>
    ${list === null ? '<p class="sub" style="padding:24px 0;text-align:center">불러오는 중…</p>' : list.length ? list.map(o => {
      const st = o.make === '완료' ? ['done', '완료'] : o.make === '삭제' || o.make === '취소' ? ['del', '취소됨'] : ['make', '만드는 중'];
      return `<div class="rc"><div class="rc-no">${o.no}</div><div class="rc-body"><div class="rc-top"><b>${o.nameImg && !o.name ? '손글씨 이름' : esc(maskName(o.name))}</b><span class="sub">${esc(String(o.time || '').slice(0, 5))}${o.pickup ? ' · ⏰ ' + esc(o.pickup) + ' 예약' : ''}</span></div>
        <div class="rc-lines">${normLine && o.lines ? o.lines.map(normLine).map(l => esc(lineText ? lineText(l) : l.name)).join(' · ') : ''}</div></div>
        <div class="rc-st ${st[0]}">${st[1]}</div></div>`; }).join('') : '<p class="sub" style="padding:24px 0;text-align:center">오늘 주문이 아직 없어요</p>'}
    <div class="sub" style="margin:10px 0 14px;font-size:14px">이름은 가운데를 가렸어요 · 주문을 바꾸거나 취소하려면 카운터에 말해 주세요</div>
    <button class="btn pri big" style="width:100%" data-x="close">닫기</button></div>`;
  w.innerHTML = box(null); $('#stage').appendChild(w);
  w.addEventListener('click', e => { if (e.target.closest('[data-x=close]') || e.target === w) w.remove(); });
  try {
    const r = await apiGet('orders');
    const all = (r.orders || []).concat(r.done || []).filter(o => o.make !== '삭제').sort((a, b) => b.no - a.no).slice(0, 3);
    if (w.isConnected) w.innerHTML = box(all);
  } catch (e) { if (w.isConnected) w.innerHTML = box([]); }
}
// 관리자 품절 관리 창을 닫으면 화면 다시 그리기
function onSoldChange() { render(); }
// 메뉴가 바뀌면(가격·추가·삭제) 다시 받기 · 장바구니에 담긴 가격은 담을 때 가격 그대로
function onMenuChange() { loadMenu(); }
function init() {
  const PREVIEW = /preview/.test(location.search + location.hash);
  if (settings().role === 'kitchen' && !PREVIEW) { location.href = 'kitchen.html'; return; }
  applyTheme(); fitStage(); resetState();
  const z = $('#zoomwrap'); Zoom.init(z);
  z.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    onAction(b.dataset.a, b.dataset.v, b.dataset.d, b);
  });
  $('#zoombar').addEventListener('click', e => { const b = e.target.closest('[data-zoomv]'); if (!b) return; const v = Number(b.dataset.zoomv); if (v <= 1) Zoom.reset(); else Zoom.set(v); });
  $('#stage').addEventListener('pointerdown', () => { LAST_TOUCH = Date.now(); }, true);
  // 로고 2초 길게 누르기 → 설정
  z.addEventListener('pointerdown', e => {
    const logo = e.target.closest('#logo');
    if (!logo) return;
    lpHold(logo, 2000);                   // 누르는 동안 깜빡임
    const tm = setTimeout(() => { lpDone(logo); openSettings('<button class="btn sec" data-x="reload-menu">메뉴 다시 불러오기</button>'); }, 2000);
    const stop = () => { clearTimeout(tm); lpStop(logo); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); };
    window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
  });
  window.onSettingsButton = async (x) => { if (x === 'reload-menu') { await loadMenu(); toast('메뉴를 다시 불러왔어요'); } };
  render(); loadMenu();
  setInterval(tick, 1000);
  setInterval(flushQueue, 7000);
  setInterval(() => { if (S.screen === 'menu' && !S.lines.length && !S.opt) loadMenu(); }, 10 * 60 * 1000);
  // 품절은 20초마다 확인 (다른 패드에서 바꿔도 금방 반영)
  setInterval(async () => { if (await refreshSold() && S.screen === 'menu' && !S.opt) render(); }, 20000);
  refreshSold().then(ch => { if (ch) render(); });
  startVersionCheck(() => S.screen === 'menu' && !S.lines.length && !S.opt);
}
init();
