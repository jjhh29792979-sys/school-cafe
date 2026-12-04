// 공통 기능: 저장, 설정, 서버 통신(데모 모드 포함), 화면 비율, 설정 창, 크게 보기
const LS = {
  get(k, d) { try { const v = localStorage.getItem('cafe_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cafe_' + k, JSON.stringify(v)); } catch (e) { } },
};
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => (Number(n) || 0).toLocaleString('ko-KR') + '원';
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const timeStr = () => new Date().toTimeString().slice(0, 8);

function settings() {
  return Object.assign({
    ratio: '16:10', customW: 2360, customH: 1640, role: 'order', zoom: 2,
    apiUrl: CONFIG.API_URL, qrUrl: CONFIG.QR_IMAGE, sound: true, poll: 4,
  }, LS.get('settings', {}));
}
function saveSettings(s) { LS.set('settings', s); }
const isDemo = () => !settings().apiUrl;

// ───────── 서버 통신 ─────────
async function apiGet(action, params) {
  if (isDemo()) return Demo.get(action, params || {});
  const u = new URL(settings().apiUrl);
  u.searchParams.set('action', action);
  u.searchParams.set('key', CONFIG.API_KEY);
  Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v));
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(u.toString(), { cache: 'no-store', signal: ctl.signal });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '서버 오류');
    return j;
  } finally { clearTimeout(tm); }
}
async function apiPost(action, data) {
  if (isDemo()) return Demo.post(action, data);
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 20000);
  try {
    // text/plain 으로 보내야 Apps Script 와 사전 요청(CORS) 문제 없이 통신됩니다.
    const r = await fetch(settings().apiUrl, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action, key: CONFIG.API_KEY }, data)), signal: ctl.signal,
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '서버 오류');
    return j;
  } finally { clearTimeout(tm); }
}

// 데모 모드: API_URL 이 비어 있으면 이 기기 안(localStorage)에 저장 → 같은 기기의 다른 탭에서 주방 화면 확인 가능
const Demo = {
  load() { return LS.get('demo', { cnt: {}, orders: [] }); },
  save(d) { LS.set('demo', d); },
  get(action) {
    if (action === 'ping') return { ok: true, demo: true };
    if (action === 'menu') return { ok: true, menu: DEFAULT_MENU };
    if (action === 'orders') {
      const t = todayStr(); const os = this.load().orders.filter(o => o.date === t);
      return { ok: true, today: t, orders: os.filter(o => o.make === '대기').sort((a, b) => a.no - b.no),
        done: os.filter(o => o.make === '완료').sort((a, b) => b.no - a.no).slice(0, 40) };
    }
    throw new Error('unknown');
  },
  post(action, d) {
    const db = this.load(); const t = todayStr();
    if (action === 'order') {
      const dup = db.orders.find(o => o.clientId && o.clientId === d.clientId);
      if (dup) return { ok: true, id: dup.id, no: dup.no, dup: true };
      const no = (db.cnt[t] || 0) + 1; db.cnt[t] = no;
      const o = { id: t.replace(/-/g, '') + '-' + no, date: t, no, time: timeStr(), name: d.name, nameImg: d.nameImg,
        pay: d.pay, sub: d.sub, td: d.td, c1000: d.c1000, c2000: d.c2000, cd: d.cd, total: d.total,
        payStatus: d.pay === 'cash' ? '미결제' : '입금대기', make: '대기', clientId: d.clientId,
        lines: d.lines.map(l => Object.assign({}, l, { vend: l.id === 'VEND' })) };
      db.orders.push(o); db.orders = db.orders.slice(-500); this.save(db);
      return { ok: true, id: o.id, no };
    }
    if (action === 'status') {
      const o = db.orders.find(x => x.id === d.id); if (!o) throw new Error('not found');
      if (d.field === 'pay') o.payStatus = d.value === 'paid' ? '결제완료' : (o.pay === 'cash' ? '미결제' : '입금대기');
      if (d.field === 'make') o.make = d.value === 'done' ? '완료' : d.value === 'cancel' ? '취소' : '대기';
      this.save(db); return { ok: true };
    }
    throw new Error('unknown');
  },
};

// ───────── 화면 비율 (가로 1280 기준으로 그리고 기기에 맞춰 확대/축소) ─────────
let STAGE_SCALE = 1, STAGE_W = 1280, STAGE_H = 800;
function fitStage() {
  const s = settings(); const st = $('#stage');
  let ratio;
  if (s.ratio === '16:10') ratio = 16 / 10;
  else if (s.ratio === '4:3') ratio = 4 / 3;
  else if (s.ratio === 'custom') ratio = (Number(s.customW) || 16) / (Number(s.customH) || 10);
  else ratio = window.innerWidth / window.innerHeight;
  ratio = Math.min(Math.max(ratio, 1.2), 2.2);
  STAGE_W = 1280; STAGE_H = Math.round(1280 / ratio);
  st.style.width = STAGE_W + 'px'; st.style.height = STAGE_H + 'px';
  STAGE_SCALE = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  st.style.transform = `translate(-50%,-50%) scale(${STAGE_SCALE})`;
  document.documentElement.style.setProperty('--stage-h', STAGE_H + 'px');
  if (typeof Zoom !== 'undefined') { Zoom.clamp(); Zoom.apply(); }
}
window.addEventListener('resize', fitStage);

// ───────── 알림 ─────────
function toast(msg, ms) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; $('#stage').appendChild(t); }
  t.innerHTML = msg; t.classList.add('show');
  clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), ms || 2500);
}
let AUDIO = null;
function beep() {
  if (!settings().sound) return;
  try {
    AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((d, i) => {
      const o = AUDIO.createOscillator(), g = AUDIO.createGain();
      o.frequency.value = i ? 1320 : 880; o.connect(g); g.connect(AUDIO.destination);
      g.gain.setValueAtTime(0.25, AUDIO.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, AUDIO.currentTime + d + 0.16);
      o.start(AUDIO.currentTime + d); o.stop(AUDIO.currentTime + d + 0.17);
    });
  } catch (e) { }
}

// ───────── 새 버전 자동 반영 ─────────
function startVersionCheck(isIdle) {
  setInterval(async () => {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const j = await r.json();
      if (j.version && j.version !== CONFIG.VERSION && isIdle()) location.reload();
    } catch (e) { }
  }, 5 * 60 * 1000);
}

// ───────── 길게 누르기 (설정 진입) ─────────
function longPress(el, ms, fn) {
  let tm = null;
  const start = e => { tm = setTimeout(() => { tm = null; fn(); }, ms); };
  const stop = () => { if (tm) clearTimeout(tm); tm = null; };
  el.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => el.addEventListener(t, stop));
}

// ───────── 설정 창 ─────────
function openSettings(extraButtons) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay'; wrap.style.zIndex = 900;
  wrap.innerHTML = `<div class="dialog" style="width:460px">
    <div class="h2">관리자 비밀번호</div>
    <input id="pinIn" type="password" inputmode="numeric" class="field" style="margin:18px 0" placeholder="비밀번호">
    <div class="row-btn"><button class="btn sec" data-x="close">닫기</button><button class="btn pri" data-x="ok">확인</button></div></div>`;
  $('#stage').appendChild(wrap);
  setTimeout(() => $('#pinIn', wrap).focus(), 50);
  wrap.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'close') wrap.remove();
    if (x.dataset.x === 'ok') {
      if ($('#pinIn', wrap).value === CONFIG.ADMIN_PIN) { wrap.remove(); settingsForm(extraButtons); }
      else toast('비밀번호가 맞지 않아요');
    }
  });
}
function settingsForm(extraButtons) {
  const s = settings();
  const seg = (name, opts, val) => `<div class="seg">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  const wrap = document.createElement('div');
  wrap.className = 'overlay'; wrap.style.zIndex = 900;
  wrap.innerHTML = `<div class="dialog settings">
    <div class="h2">설정 <small>이 기기에만 저장됩니다 · 버전 ${CONFIG.VERSION}${isDemo() ? ' · 데모 모드' : ''}</small></div>
    <div class="srow"><div><b>화면 비율</b><small>갤럭시탭 16:10 · 아이패드 4:3 · 직접 입력</small></div>
      ${seg('ratio', [['auto', '자동'], ['16:10', '16:10 갤럭시탭'], ['4:3', '4:3 아이패드'], ['custom', '직접 입력']], s.ratio)}</div>
    <div class="srow"><div><b>직접 입력</b><small>화면 가로 × 세로 (아이패드 기종마다 달라요)</small></div>
      <div><input class="field sm" id="cw" type="number" value="${esc(s.customW)}"> × <input class="field sm" id="ch" type="number" value="${esc(s.customH)}"></div></div>
    <div class="srow"><div><b>기기 역할</b><small>이 태블릿의 용도</small></div>${seg('role', [['order', '주문 패드'], ['kitchen', '주문 확인 패드']], s.role)}</div>
    <div class="srow"><div><b>크게 보기 배율</b><small>손님이 '크게 보기'를 누르면</small></div>${seg('zoom', [['1.5', '1.5배'], ['2', '2배']], s.zoom)}</div>
    <div class="srow"><div><b>새 주문 알림음</b><small>주문 확인 패드</small></div>${seg('sound', [['1', '켜기'], ['0', '끄기']], s.sound ? '1' : '0')}</div>
    <div class="srow"><div><b>주문 확인 주기</b><small>초 (3~10 권장)</small></div><input class="field sm" id="poll" type="number" value="${esc(s.poll)}"></div>
    <div class="srow"><div><b>계좌 QR 이미지 주소</b><small>기본 qr.png (GitHub에 올린 파일)</small></div><input class="field" id="qr" value="${esc(s.qrUrl)}"></div>
    <div class="srow"><div><b>서버 주소 (Apps Script)</b><small>비우면 데모 모드</small></div><input class="field" id="api" value="${esc(s.apiUrl)}"></div>
    <div class="row-btn" style="margin-top:16px">
      <button class="btn sec" data-x="test">연결 시험</button>${extraButtons || ''}
      <span style="flex:1"></span><button class="btn sec" data-x="close">닫기</button><button class="btn pri" data-x="save">저장</button></div></div>`;
  $('#stage').appendChild(wrap);
  const read = () => {
    const v = n => ($(`input[name=${n}]:checked`, wrap) || {}).value;
    return Object.assign(settings(), {
      ratio: v('ratio'), role: v('role'), zoom: Number(v('zoom')), sound: v('sound') === '1',
      customW: Number($('#cw', wrap).value) || 2360, customH: Number($('#ch', wrap).value) || 1640,
      poll: Math.max(2, Number($('#poll', wrap).value) || 4), qrUrl: $('#qr', wrap).value.trim(), apiUrl: $('#api', wrap).value.trim(),
    });
  };
  wrap.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'close') wrap.remove();
    if (x.dataset.x === 'save') {
      const ns = read(); const roleChanged = ns.role !== settings().role; saveSettings(ns);
      if (roleChanged) location.href = ns.role === 'kitchen' ? 'kitchen.html' : 'order.html'; else location.reload();
    }
    if (x.dataset.x === 'test') {
      const old = settings(); saveSettings(read());
      try { const r = await apiGet('ping'); toast(r.demo ? '데모 모드로 동작 중이에요' : '서버 연결 성공 ✓'); }
      catch (err) { toast('연결 실패: ' + esc(err.message)); }
      saveSettings(old);
    }
    if (window.onSettingsButton) window.onSettingsButton(x.dataset.x, wrap);
  });
}

// ───────── 크게 보기 (확대 + 끌어서 이동 + 두 손가락 확대) ─────────
const Zoom = {
  s: 1, tx: 0, ty: 0, el: null, ptrs: new Map(), moved: false, start: null,
  init(el) {
    this.el = el;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => this.up(e)));
    // 끌어서 움직인 직후의 터치는 '누르기'로 처리하지 않음
    el.addEventListener('click', e => { if (this.moved) { e.stopPropagation(); e.preventDefault(); this.moved = false; } }, true);
  },
  set(s, cx, cy) {
    const ns = Math.min(3, Math.max(1, s));
    cx = cx == null ? STAGE_W / 2 : cx; cy = cy == null ? STAGE_H / 2 : cy;
    // (cx,cy) 지점을 기준으로 확대
    this.tx = cx - (cx - this.tx) * ns / this.s; this.ty = cy - (cy - this.ty) * ns / this.s; this.s = ns;
    this.clamp(); this.apply();
  },
  reset() { this.s = 1; this.tx = 0; this.ty = 0; this.apply(); },
  clamp() {
    this.tx = Math.min(0, Math.max(STAGE_W - STAGE_W * this.s, this.tx));
    this.ty = Math.min(0, Math.max(STAGE_H - STAGE_H * this.s, this.ty));
  },
  apply() {
    if (!this.el) return;
    this.el.style.transform = `translate(${this.tx}px,${this.ty}px) scale(${this.s})`;
    const on = this.s > 1.01;
    document.body.classList.toggle('zoomed', on);
    $$('[data-zoomv]').forEach(b => b.classList.toggle('on', on && Math.abs(Number(b.dataset.zoomv) - this.s) < 0.05));
    const r = $('#mm-rect');
    if (r) { r.style.left = (-this.tx / this.s / STAGE_W * 100) + '%'; r.style.top = (-this.ty / this.s / STAGE_H * 100) + '%';
      r.style.width = (100 / this.s) + '%'; r.style.height = (100 / this.s) + '%'; }
  },
  local(e) { const b = $('#stage').getBoundingClientRect(); return { x: (e.clientX - b.left) / STAGE_SCALE, y: (e.clientY - b.top) / STAGE_SCALE }; },
  down(e) {
    this.ptrs.set(e.pointerId, this.local(e));
    if (this.ptrs.size === 1) { this.moved = false; this.start = { p: this.local(e), tx: this.tx, ty: this.ty }; }
    if (this.ptrs.size === 2) {
      const [a, b] = [...this.ptrs.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: this.s };
    }
  },
  move(e) {
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.set(e.pointerId, this.local(e));
    if (this.ptrs.size === 2 && this.pinch) {
      const [a, b] = [...this.ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.set(this.pinch.s * d / this.pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.moved = true; return;
    }
    if (this.s <= 1.01 || !this.start) return;
    const p = this.local(e); const dx = p.x - this.start.p.x, dy = p.y - this.start.p.y;
    if (!this.moved && Math.hypot(dx, dy) < 12) return;   // 조금 움직인 건 '누르기'로 봄
    this.moved = true;
    this.tx = this.start.tx + dx; this.ty = this.start.ty + dy; this.clamp(); this.apply();
  },
  up(e) {
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size < 2) this.pinch = null;
    if (this.ptrs.size === 1) { const p = [...this.ptrs.values()][0]; this.start = { p, tx: this.tx, ty: this.ty }; }
    if (this.ptrs.size === 0) setTimeout(() => { this.moved = false; }, 0);
  },
};
