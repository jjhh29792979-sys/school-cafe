// 공통 기능: 저장, 설정, 서버 통신(데모 모드 포함), 화면 비율, 테마, 설정 창, 크게 보기
// 화면 버전은 여기서 관리합니다 (config.js 는 건드리지 않아도 됨). 고칠 때 version.json 과 같이 올리세요.
const APP_VERSION = '1.9.6';
// 기본 테마: 'auto' = 날짜에 따라 자동으로 바뀜. 고정하려면 basic / xmas / ocean / spring / sunset / forest 중 하나
const DEFAULT_THEME = 'auto';
// 자동 테마 달력 (월-일, 위에서부터 먼저 맞는 것을 씀). 기간을 바꾸거나 줄을 더해도 됩니다.
const THEME_SCHEDULE = [
  { from: '12-01', to: '12-31', theme: 'xmas' },    // 12월: 크리스마스
  { from: '03-01', to: '04-30', theme: 'spring' },  // 3~4월: 봄 벚꽃
  { from: '05-01', to: '06-30', theme: 'forest' },  // 5~6월: 숲
  { from: '07-01', to: '08-31', theme: 'ocean' },   // 7~8월: 바다
  { from: '09-01', to: '11-30', theme: 'sunset' },  // 9~11월: 노을
  { from: '01-01', to: '02-29', theme: 'basic' },   // 1~2월: 기본 보라
];
function autoTheme(d) {
  d = d || new Date();
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hit = THEME_SCHEDULE.find(x => x.from <= x.to ? (md >= x.from && md <= x.to) : (md >= x.from || md <= x.to));
  return hit && THEMES[hit.theme] ? hit.theme : 'basic';
}
function currentThemeId() {
  const t = settings().theme;
  if (t === 'auto') return autoTheme();
  return THEMES[t] ? t : 'basic';
}

// ───────── 테마 ─────────
// p: 주 색(옆 메뉴·버튼) / pl: 연한 색(보조 버튼) / bg: 바탕 / ac: 포인트(크게 보기 버튼 등) / side: 옆 메뉴 색 / kh: 안쪽 패드 윗줄
const THEMES = {
  basic:  { name: '기본 보라', p: '#5b2a86', pl: '#efe7f7', bg: '#f7f4fb', ac: '#ffd84d', side: '#5b2a86', kh: '#2a1d3d' },
  xmas:   { name: '크리스마스', p: '#c0182b', pl: '#fbe6e8', bg: '#fbf7f0', ac: '#e8b931', side: '#1d5a3a', kh: '#123d27' },
  ocean:  { name: '바다', p: '#0f6e8c', pl: '#dff1f7', bg: '#f2f9fb', ac: '#ffd166', side: '#0f6e8c', kh: '#0b3a4a' },
  spring: { name: '봄 벚꽃', p: '#c9466a', pl: '#fde6ec', bg: '#fff7f9', ac: '#ffe28a', side: '#c9466a', kh: '#5c1f33' },
  sunset: { name: '가을 노을', p: '#d2601a', pl: '#fdeadb', bg: '#fff8f1', ac: '#ffd84d', side: '#d2601a', kh: '#4a2410' },
  forest: { name: '숲', p: '#2f7a4f', pl: '#e3f3e8', bg: '#f5faf6', ac: '#ffd84d', side: '#2f7a4f', kh: '#173d28' },
};
let THEME_OPT = null;
function applyTheme(opt) {
  if (opt !== undefined) THEME_OPT = opt; opt = THEME_OPT;
  const id = currentThemeId(); const t = THEMES[id];
  const r = document.documentElement.style;
  r.setProperty('--p', t.p); r.setProperty('--pl', t.pl); r.setProperty('--bg', t.bg);
  r.setProperty('--ac', t.ac); r.setProperty('--side', t.side); r.setProperty('--kh', t.kh);
  document.body.classList.remove(...Object.keys(THEMES).map(k => 'theme-' + k));
  document.body.classList.add('theme-' + id);
  // 움직이는 장식: on = 기기의 '애니메이션 줄이기'와 상관없이 켜기, auto = 기기 설정 따름, off = 끄기
  const fx = settings().fx || 'on';
  document.body.classList.toggle('fx-on', fx === 'on'); document.body.classList.toggle('fx-off', fx === 'off');
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.side;
  decorate(id, opt);
}

// ───────── 계절 장식 (화면 조작은 막지 않음) ─────────
// 주문 화면: 떨어지는 장식(눈·꽃잎·잎·단풍·물방울) + 크리스마스는 산타 추격, 바다는 물고기 / 직원 화면: 윗줄 아래 장식 띠
const FX = { xmas: 'snow', spring: 'petal', forest: 'leaf', sunset: 'maple', ocean: 'bubble', basic: 'spark' };
const SPR = {
  santa: '<svg viewBox="-18 0 66 52" class="spr"><ellipse cx="18" cy="49" rx="20" ry="2.5" fill="rgba(0,0,0,.18)"/><g class="sack"><path d="M-2 16q-14 4-15 18q0 10 12 10h12q10 0 10-12q-2-12-12-15z" fill="#b9824c"/><path d="M-12 32q6 4 14 1M-8 24q5 3 10 0" stroke="#9a6a3a" stroke-width="1.4" fill="none"/><path d="M-4 14q4-4 8 0l-1 4h-6z" fill="#8a5a2e"/><circle cx="0" cy="10" r="3" fill="#e2492b"/><circle cx="5" cy="11" r="2.4" fill="#3f9a55"/><path d="M2 15L30 33" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round"/></g><rect x="14" y="40" width="7" height="9" rx="2" fill="#2b1d16"/><rect x="27" y="40" width="7" height="9" rx="2" fill="#2b1d16"/><ellipse cx="24" cy="32" rx="13" ry="12" fill="#d6262f"/><rect x="11" y="31" width="26" height="4.5" fill="#2b1d16"/><rect x="21" y="30.5" width="6" height="5.5" rx="1" fill="#f3c33d"/><circle cx="36" cy="27" r="4.2" fill="#d6262f"/><circle cx="39" cy="27" r="2.6" fill="#f6e6d8"/><circle cx="25" cy="17" r="8" fill="#f8d2b4"/><path d="M16 18q9 14 18 0q-2 9-9 10q-7-1-9-10z" fill="#fff"/><circle cx="28" cy="15" r="1.3" fill="#2b1d16"/><circle cx="31" cy="18" r="1.6" fill="#f08a80"/><path d="M15 12q8-12 21-2l-3 3H18z" fill="#d6262f"/><rect x="15" y="11" width="21" height="4" rx="2" fill="#fff"/><circle cx="12" cy="6" r="3.4" fill="#fff"/><path d="M15 12Q11 6 12 6" stroke="#d6262f" stroke-width="4" fill="none"/></svg>',
  deer: '<svg viewBox="0 0 60 50" class="spr"><ellipse cx="28" cy="47" rx="17" ry="2.5" fill="rgba(0,0,0,.18)"/><g stroke="#7a4a26" stroke-width="4" stroke-linecap="round"><path d="M14 30v15M22 31v14M34 31v14M41 30v15"/></g><ellipse cx="28" cy="28" rx="16" ry="9" fill="#a8693b"/><ellipse cx="27" cy="31" rx="9" ry="4.5" fill="#d9a877"/><path d="M12 25q-6-2-6 4" stroke="#a8693b" stroke-width="3" fill="none"/><path d="M40 24l6-10" stroke="#a8693b" stroke-width="7" stroke-linecap="round"/><ellipse cx="49" cy="12" rx="7" ry="5.5" fill="#a8693b"/><circle cx="56" cy="13" r="3" fill="#ff2a3a"/><circle cx="56" cy="13" r="5" fill="rgba(255,60,70,.25)"/><circle cx="49" cy="10" r="1.3" fill="#2b1d16"/><g stroke="#6b4423" stroke-width="2" fill="none" stroke-linecap="round"><path d="M46 7q-3-6 1-9M46 4l-4-2M50 7q2-6 7-6M53 3l1-3"/></g><ellipse cx="44" cy="9" rx="2" ry="3" fill="#8a5530"/></svg>',
  sleigh: '<svg viewBox="0 0 132 56" class="spr"><path d="M40 26L58 30" stroke="#7a4a26" stroke-width="1.5"/><g transform="translate(64 2) scale(.92)"><g stroke="#7a4a26" stroke-width="4" stroke-linecap="round"><path d="M14 30l-6 12M22 31l4 12M34 31l-6 12M41 30l6 12"/></g><ellipse cx="28" cy="28" rx="16" ry="9" fill="#a8693b"/><path d="M40 24l6-10" stroke="#a8693b" stroke-width="7" stroke-linecap="round"/><ellipse cx="49" cy="12" rx="7" ry="5.5" fill="#a8693b"/><circle cx="56" cy="13" r="3" fill="#ff2a3a"/><circle cx="56" cy="13" r="6" fill="rgba(255,60,70,.3)"/><circle cx="49" cy="10" r="1.3" fill="#2b1d16"/><g stroke="#6b4423" stroke-width="2" fill="none" stroke-linecap="round"><path d="M46 7q-3-6 1-9M50 7q2-6 7-6"/></g></g><circle cx="22" cy="14" r="6.5" fill="#f8d2b4"/><path d="M15 15q7 11 14 0q-2 8-7 8q-5 0-7-8z" fill="#fff"/><path d="M14 10q7-10 17-1l-2 2H16z" fill="#d6262f"/><rect x="14" y="9" width="17" height="3.4" rx="1.7" fill="#fff"/><circle cx="12" cy="5" r="3" fill="#fff"/><ellipse cx="22" cy="29" rx="11" ry="8" fill="#d6262f"/><path d="M6 27q-6-10 2-14q8-2 9 8z" fill="#b9824c"/><circle cx="7" cy="12" r="2.4" fill="#e2492b"/><path d="M4 26h40q4 0 4 5v4q0 8-10 8H14Q4 43 4 33z" fill="#b8121f"/><path d="M8 30h34" stroke="#f3c33d" stroke-width="2.5"/><path d="M2 49h44q8 0 8-7" stroke="#f3c33d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M12 43v6M38 43v6" stroke="#f3c33d" stroke-width="3"/><circle cx="2" cy="47" r="2" fill="#f3c33d"/></svg>',
  fish: c => `<svg viewBox="0 0 40 24" class="spr"><path d="M30 12L40 3v18z" fill="${c}"/><ellipse cx="17" cy="12" rx="16" ry="10" fill="${c}"/><circle cx="8" cy="10" r="2.2" fill="#fff"/><circle cx="7.6" cy="10" r="1.1" fill="#103a5a"/><path d="M16 5q4 7 0 14" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"/></svg>`,
};
// ───────── 여름 바다 장식 ─────────
SPR.fruit = { melon: "<svg viewBox='0 0 40 30' class='fr'><path d='M2 4a18 18 0 0 0 36 0z' fill='#3f9a55'/><path d='M5 4a15 15 0 0 0 30 0z' fill='#d8f2c4'/><path d='M7 4a13 13 0 0 0 26 0z' fill='#f0505e'/><g fill='#2b1d16'><ellipse cx='14' cy='9' rx='1.2' ry='2'/><ellipse cx='20' cy='13' rx='1.2' ry='2'/><ellipse cx='26' cy='9' rx='1.2' ry='2'/></g></svg>", lemon: "<svg viewBox='0 0 30 30' class='fr'><circle cx='15' cy='15' r='13' fill='#ffd84d'/><circle cx='15' cy='15' r='10.5' fill='#fff4b0'/><g stroke='#ffd84d' stroke-width='1.6'><path d='M15 5v20M5 15h20M8 8l14 14M22 8L8 22'/></g><circle cx='15' cy='15' r='2' fill='#ffd84d'/></svg>", wedge: "<svg viewBox='0 0 34 34' class='fr'><path d='M3 4h28L17 32z' fill='#3f9a55'/><path d='M6 4h22L17 28z' fill='#d8f2c4'/><path d='M8 6h18L17 25z' fill='#f0505e'/><g fill='#2b1d16'><ellipse cx='13' cy='10' rx='1' ry='1.7'/><ellipse cx='21' cy='10' rx='1' ry='1.7'/><ellipse cx='17' cy='16' rx='1' ry='1.7'/></g></svg>" };
SPR.palm = "<svg viewBox='0 0 130 120' class='spr'><g transform='rotate(-8 20 10)'><path d='M8 6q60-6 108 34q-56-14-108-20z' fill='#2f9a55'/><path d='M8 6q60-6 108 34' stroke='#1e6e3a' stroke-width='2' fill='none'/><path d='M30 8l4 10M50 10l4 12M70 16l2 12M88 24l0 10' stroke='#7fd29a' stroke-width='3' stroke-linecap='round'/></g><g transform='rotate(38 14 10)'><path d='M8 6q56 2 96 40q-52-18-96-26z' fill='#3fb066'/><path d='M8 6q56 2 96 40' stroke='#1e6e3a' stroke-width='2' fill='none'/></g><g transform='rotate(70 10 10)'><path d='M6 6q44 0 76 30q-42-12-76-18z' fill='#2f9a55'/></g><circle cx='112' cy='18' r='13' fill='#ffb347'/><circle cx='112' cy='18' r='10' fill='#ffd27a'/><g stroke='#ffb347' stroke-width='1.4'><path d='M112 9v18M103 18h18M106 12l12 12M118 12l-12 12'/></g></svg>";
SPR.melonSurf = "<svg viewBox='0 0 120 110' class='spr'><ellipse cx='60' cy='100' rx='54' ry='7' fill='#ffd23f' stroke='#e0a800' stroke-width='2'/><path d='M14 100h92' stroke='#fff' stroke-width='2'/><g stroke='#8a2b2b' stroke-width='4' stroke-linecap='round'><path d='M48 80l-6 16M70 80l6 16'/></g><path d='M38 96h10M72 96h10' stroke='#e2492b' stroke-width='5' stroke-linecap='round'/><path d='M60 6L22 78q38 14 76 0z' fill='#3f9a55'/><path d='M60 12L27 74q33 11 66 0z' fill='#d8f2c4'/><path d='M60 16L31 70q29 9 58 0z' fill='#f0505e'/><g fill='#2b1d16'><ellipse cx='48' cy='58' rx='1.8' ry='3'/><ellipse cx='72' cy='58' rx='1.8' ry='3'/><ellipse cx='60' cy='64' rx='1.8' ry='3'/><ellipse cx='54' cy='46' rx='1.6' ry='2.6'/></g><g fill='#151217'><circle cx='50' cy='34' r='8'/><circle cx='70' cy='34' r='8'/></g><path d='M42 33h36' stroke='#151217' stroke-width='3'/><circle cx='47' cy='31' r='2.2' fill='rgba(255,255,255,.6)'/><circle cx='67' cy='31' r='2.2' fill='rgba(255,255,255,.6)'/><path d='M54 46q6 5 12 0' stroke='#2b1d16' stroke-width='2.4' fill='none' stroke-linecap='round'/><circle cx='45' cy='45' r='3' fill='#ff9aa8'/><circle cx='75' cy='45' r='3' fill='#ff9aa8'/><path d='M30 60q-12 2-16 14' stroke='#8a2b2b' stroke-width='4' fill='none' stroke-linecap='round'/><path d='M90 58q12 0 18 10' stroke='#8a2b2b' stroke-width='4' fill='none' stroke-linecap='round'/></svg>";
SPR.ring = "<svg viewBox='0 0 100 70' class='spr'><defs><linearGradient id='rg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#7fd4ff'/><stop offset='.55' stop-color='#ff8fc8'/><stop offset='1' stop-color='#ff4d9a'/></linearGradient></defs><ellipse cx='50' cy='38' rx='46' ry='28' fill='url(#rg)'/><ellipse cx='50' cy='32' rx='18' ry='9' fill='#bfe9ff'/><ellipse cx='50' cy='34' rx='18' ry='8' fill='#5ab8e8' opacity='.6'/><ellipse cx='26' cy='26' rx='9' ry='4' fill='#fff' opacity='.55' transform='rotate(-20 26 26)'/></svg>";
SPR.pop = "<svg viewBox='0 0 30 54' class='pop'><rect x='13' y='36' width='4' height='16' rx='2' fill='#d9a877'/><path d='M3 12a12 12 0 0 1 24 0v22a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z' fill='#ff6f91'/><path d='M3 28h24v6a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z' fill='#9be38f'/><g fill='#2b1d16'><circle cx='10' cy='16' r='1.3'/><circle cx='18' cy='12' r='1.3'/><circle cx='20' cy='22' r='1.3'/><circle cx='12' cy='24' r='1.3'/></g></svg>";
SPR.star = "<svg viewBox='0 0 30 30' class='hstar'><path d='M15 2l3.6 8.4 9 .8-6.8 6 2 8.8L15 21.4 7.2 26l2-8.8-6.8-6 9-.8z' fill='#ffcf3f' stroke='#f0a800' stroke-width='1'/></svg>";
// 과일 가랜드: 줄은 배경, 과일은 하나씩 흔들림 (줄 모양에 맞춰 높이 계산)
function summerTop(small) {
  const kinds = ['melon', 'lemon', 'wedge', 'lemon', 'melon'], n = small ? 30 : 26, step = small ? 44 : 44;
  let h = '';
  for (let i = 0; i < n; i++) {
    const x = i * step + 22, u = (x % 220) / 220, y = 3 + 16 * (1 - Math.pow(2 * u - 1, 2));
    h += `<i class="fruit" style="left:${x}px;top:${y}px;animation-delay:${-(i * 0.37).toFixed(2)}s">${SPR.fruit[kinds[i % 5]]}</i>`;
  }
  return `<div class="bunt"><b class="str"></b>${h}</div>`;
}
function summerWord(w) { const cs = ['#ff6f91', '#ffb347', '#3cb8f6', '#3fb066', '#ff4d6d', '#f3a712']; return w.split('').map((ch, i) => `<b style="color:${cs[i % cs.length]}">${ch}</b>`).join(''); }
function summerSea() {
  return `<div class="sea"><i class="w1"></i><i class="w2"></i><div class="surf"><div class="bob">${SPR.melonSurf}</div></div><div class="ring">${SPR.ring}</div><i class="w3"></i><i class="sand"></i></div>`;
}
function summerBadge() { return `<div class="hbadge">${SPR.pop}<div><span>HAPPY</span><span>SUMMER</span></div>${SPR.star}</div>`; }
function santaChase() {
  return `<div class="chase"><div class="rd">${SPR.deer}</div>
    <div class="st">${SPR.santa}<span class="say s1">거기 서~!</span><span class="say s2">잡았다!</span><span class="say s4">보따리에서 썰매 짠!</span><i class="poof"></i></div>
    <div class="sl">${SPR.sleigh}<span class="say s3">메리 크리스마스!</span><i class="trail"></i></div></div>`;
}
function fishSchool() {
  const cs = ['#ffb347', '#ff7a8a', '#7fd4ff', '#ffe066', '#9be38f'];
  return `<div class="school">${cs.map((col, i) => `<div class="fish" style="--d:${14 + i * 3}s;--dl:${-i * 4.3}s;--y:${(i * 37) % 70}%">${SPR.fish(col)}</div>`).join('')}</div>`;
}
function decorate(id, opt) {
  ['snow', 'runner', 'kdeco', 'xdeco'].forEach(x => { const e = document.getElementById(x); if (e) e.remove(); });
  document.body.classList.remove('has-runner', 'has-deco');
  const stage = document.getElementById('stage'); if (!stage) return;
  const kitchen = !!(opt && opt.snow === false);
  if (!kitchen) {
    // 떨어지는(바다는 올라가는) 장식
    const kind = FX[id] || 'spark';
    const s = document.createElement('div'); s.id = 'snow'; s.className = 'fx-' + kind;
    const n = kind === 'snow' ? 28 : kind === 'spark' ? 16 : 18; let h = '';
    for (let i = 0; i < n; i++) {
      const size = (kind === 'snow' ? 4 : 9) + (i * 7) % 8, left = (i * 37) % 100, dur = 9 + (i * 5) % 9, delay = -((i * 3.7) % dur);
      h += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;--r:${(i * 53) % 360}deg${kind === 'spark' ? `;top:${(i * 61) % 92}%` : ''}"></i>`;
    }
    s.innerHTML = h; stage.appendChild(s);
    // 메뉴 화면 위쪽 길: 크리스마스 = 산타가 루돌프를 쫓아감, 바다 = 물고기
    if (id === 'xmas') {
      const r = document.createElement('div'); r.id = 'runner'; r.className = 'lane-' + id;
      r.innerHTML = id === 'xmas' ? santaChase() : fishSchool();
      stage.appendChild(r); document.body.classList.add('has-runner');
    }
    // 크리스마스: 위 가랜드 + 장바구니 위에 매달린 오너먼트
    if (id === 'xmas') {
      const x = document.createElement('div'); x.id = 'xdeco';
      const orn = [['#d6262f', 12], ['#2f7a4f', 28], ['#f3d36b', 18], ['#d6262f', 32], ['#2f7a4f', 20]];
      x.innerHTML = '<div class="gar"></div><div class="orn">' + orn.map((o, i) => `<i style="left:${8 + i * 30}px;height:${o[1]}px;--b:${o[0]};animation-delay:${-i * 0.7}s"></i>`).join('') + '</div>';
      stage.appendChild(x);
    }
    // 여름 바다: 위 과일 가랜드(흔들림) · 야자잎 · SUMMER 글자 · 아래 움직이는 파도 + 서핑하는 수박 + 튜브
    if (id === 'ocean') {
      const x = document.createElement('div'); x.id = 'xdeco'; x.className = 'sum';
      x.innerHTML = summerTop() + `<div class="palm">${SPR.palm}</div><div class="sbadge">${summerWord('SUMMER')}</div>` + summerSea();
      stage.appendChild(x);
    }
  } else {
    // 직원 화면: 윗줄 바로 아래 장식 띠
    // 크리스마스: 따로 띠를 두지 않고 '주문 확인' 윗줄 안에 가랜드·오너먼트·산타를 글자 뒤로 깔기
    const hd = document.querySelector('.k-hd');
    if (id === 'xmas' && hd) {
      const x = document.createElement('div'); x.id = 'kdeco'; x.className = 'khd-deco';
      const orn = [['#d6262f', 10], ['#f3d36b', 22], ['#2f7a4f', 14], ['#d6262f', 26], ['#f3d36b', 12], ['#2f7a4f', 20], ['#d6262f', 16], ['#f3d36b', 24], ['#2f7a4f', 12], ['#d6262f', 20]];
      x.innerHTML = '<i class="gar"></i><div class="orn">' + orn.map((o, i) => `<i style="left:${4 + i * 10}%;height:${o[1]}px;--b:${o[0]};animation-delay:${-i * 0.6}s"></i>`).join('') + '</div>' + santaChase();
      hd.insertBefore(x, hd.firstChild);
      return;
    }
    if (id === 'ocean' && hd) {
      const x = document.createElement('div'); x.id = 'kdeco'; x.className = 'khd-deco khd-sum';
      x.innerHTML = summerTop(true); hd.insertBefore(x, hd.firstChild);
      return;
    }
    const d = document.createElement('div'); d.id = 'kdeco'; d.className = 'kdeco kd-' + id;
    let inner = '';
    if (id === 'xmas') inner = '<i class="bulbs"></i>' + santaChase();
    else if (id === 'ocean') inner = '<i class="waves"></i>' + fishSchool();
    else inner = '<i class="line"></i>' + Array.from({ length: 9 }, (_, i) => `<i class="dr dr-${FX[id] || 'spark'}" style="--d:${16 + (i * 7) % 12}s;--dl:${-i * 2.9}s;--y:${(i * 29) % 60}%;--r:${(i * 47) % 360}deg"></i>`).join('');
    d.innerHTML = inner; stage.appendChild(d); document.body.classList.add('has-deco');
  }
}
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
  const saved = LS.get('settings', {}) || {};
  const s = Object.assign({
    theme: DEFAULT_THEME, fx: 'on', full: 'auto', alarm: 'tick', laterAt: '14:20', resPos: 'beforeLast', ratio: '16:10', customW: 2360, customH: 1640, role: 'order', zoom: 2,
    apiUrl: CONFIG.API_URL, qrUrl: CONFIG.QR_IMAGE, sound: true, poll: 4,
  }, saved);
  // 설정 화면에서 직접 고른 적이 없으면 기본 테마를 따름
  if (!saved.themeSet) s.theme = DEFAULT_THEME;
  return s;
}
function saveSettings(s) { LS.set('settings', s); }
const isDemo = () => !settings().apiUrl;

// 자동 테마: 날짜가 바뀌면 화면 테마도 바뀌도록 30분마다 확인
setInterval(() => { try { if (settings().theme === 'auto' && document.body && !document.body.classList.contains('theme-' + autoTheme())) applyTheme(); } catch (e) { } }, 30 * 60 * 1000);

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
  // 데모 품절: 날짜별 저장, 월요일은 계란 품절로 시작 (서버와 같은 규칙)
  menu() { const db = this.load(); return db.menu || DEFAULT_MENU; },
  soldout() {
    const db = this.load(), k = todayStr(); db.sold = db.sold || {};
    if (!(k in db.sold)) { db.sold = { [k]: new Date().getDay() === 1 ? DEFAULT_MENU.filter(m => m.name.includes('계란')).map(m => m.id) : [] }; this.save(db); }
    return db.sold[k];
  },
  save(d) { LS.set('demo', d); },
  get(action, q) {
    if (action === 'ping') return { ok: true, demo: true };
    if (action === 'menu') return { ok: true, menu: this.menu().filter(m => (q && q.all === '1') || !m.hidden), soldout: this.soldout(), menuVer: this.load().mver || 0 };
    if (action === 'soldout') return { ok: true, soldout: this.soldout(), menuVer: this.load().mver || 0 };
    if (action === 'menuLog') return { ok: true, log: (this.load().mlog || []).slice(-40).reverse() };
    if (action === 'orders') {
      const t = todayStr(); const os = this.load().orders.filter(o => o.date === t);
      return { ok: true, today: t, orders: os.filter(o => o.make === '대기').sort((a, b) => a.no - b.no),
        done: os.filter(o => o.make !== '대기').sort((a, b) => b.no - a.no) };
    }
    if (action === 'history') {
      const dt = arguments[1] && arguments[1].date;
      return { ok: true, date: dt, orders: this.load().orders.filter(o => o.date === dt).sort((a, b) => a.no - b.no) };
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
        payStatus: d.pay === 'cash' ? '미결제' : '입금대기', make: '대기', clientId: d.clientId, pickup: d.pickup || '',
        lines: d.lines.map(l => Object.assign({}, l, { vend: l.id === 'VEND' })) };
      db.orders.push(o); db.orders = db.orders.slice(-500); this.save(db);
      return { ok: true, id: o.id, no };
    }
    if (action === 'mail') return { ok: true, demo: true };
    if (action === 'menuOrder') {
      if (String(d.pin) !== String(CONFIG.DELETE_PIN || '0814')) throw new Error('pin');
      const db2 = this.load(); const menu = (db2.menu || DEFAULT_MENU).slice(); const ids = d.ids || [];
      menu.sort((a, b) => { const ia = ids.indexOf(a.id), ib = ids.indexOf(b.id); return (ia < 0 ? 1e4 : ia) - (ib < 0 ? 1e4 : ib); });
      db2.mlog = db2.mlog || []; const now = new Date(); db2.mlog.push({ date: todayStr(), time: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':00', act: '순서 변경', id: '', name: d.what || '메뉴 순서', before: '', after: d.detail || '' });
      db2.menu = menu; db2.mver = (db2.mver || 0) + 1; this.save(db2); return { ok: true, menu, menuVer: db2.mver };
    }
    if (action === 'menuSave' || action === 'menuDelete' || action === 'menuHide') {
      if (String(d.pin) !== String(CONFIG.DELETE_PIN || '0814')) throw new Error('pin');
      const db2 = this.load(); const menu = (db2.menu || DEFAULT_MENU).map(m => Object.assign({}, m)); db2.mlog = db2.mlog || [];
      const now = new Date(), t = todayStr(), tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':00';
      const txt = m => m ? [m.cat, m.name, won(m.price), m.temp, m.isNew ? '신메뉴' : ''].filter(String).join(' / ') : '';
      if (action === 'menuHide') { const at = menu.findIndex(m => m.id === d.id); if (at < 0) throw new Error('none'); db2.mlog.push({ date: t, time: tm, act: d.hide ? '숨기기' : '다시 판매', id: d.id, name: menu[at].name, before: '판매중: ' + (menu[at].hidden ? 'N' : 'Y'), after: '판매중: ' + (d.hide ? 'N' : 'Y') }); menu[at].hidden = !!d.hide; }
      else if (action === 'menuDelete') { const at = menu.findIndex(m => m.id === d.id); if (at < 0) throw new Error('none'); db2.mlog.push({ date: t, time: tm, act: '삭제', id: d.id, name: menu[at].name, before: txt(menu[at]), after: '' }); menu.splice(at, 1); }
      else {
        const it = Object.assign({}, d.item, { price: Math.max(0, Math.round(Number(d.item.price) || 0)) });
        const at = it.id ? menu.findIndex(m => m.id === it.id) : -1;
        if (at >= 0) { const old = menu[at]; db2.mlog.push({ date: t, time: tm, act: old.price !== it.price && old.name === it.name ? '가격 수정' : '수정', id: it.id, name: it.name, before: txt(old), after: txt(it) }); if (old.cat === it.cat) menu[at] = it; else { menu.splice(at, 1); insertByCat(menu, it); } }
        else { let n = menu.length + 1; while (menu.some(m => m.id === 'M' + String(n).padStart(2, '0'))) n++; it.id = 'M' + String(n).padStart(2, '0'); insertByCat(menu, it); db2.mlog.push({ date: t, time: tm, act: '추가', id: it.id, name: it.name, before: '', after: txt(it) }); }
      }
      db2.menu = menu; db2.mver = (db2.mver || 0) + 1; this.save(db2);
      return { ok: true, menu, menuVer: db2.mver };
    }
    if (action === 'soldout') {
      if (String(d.pin) !== String(CONFIG.DELETE_PIN || '0814')) throw new Error('pin');
      const k = todayStr(); let ids = this.soldout().filter(x => x !== String(d.id)); if (d.on) ids.push(String(d.id));
      const db2 = this.load(); db2.sold = { [k]: ids }; this.save(db2); return { ok: true, soldout: ids };
    }
    if (action === 'status') {
      const o = db.orders.find(x => x.id === d.id); if (!o) throw new Error('not found');
      if (d.field === 'pay') o.payStatus = d.value === 'paid' ? '결제완료' : (o.pay === 'cash' ? '미결제' : '입금대기');
      if (d.field === 'make') o.make = d.value === 'done' ? '완료' : d.value === 'cancel' ? '취소' : '대기';
      if (d.field === 'later') o.payStatus = d.value === 'on' ? '하교후결제' : (o.pay === 'cash' ? '미결제' : '입금대기');
      if (d.field === 'delete') { if (String(d.pin) !== String(CONFIG.DELETE_PIN || '0814')) throw new Error('pin'); o.make = '삭제'; o.delReason = d.value; }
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
      if (j.version && j.version !== APP_VERSION && isIdle()) location.reload();
    } catch (e) { }
  }, 5 * 60 * 1000);
}

// ───────── 길게 누르기 (설정 진입) ─────────
// 메뉴 넣을 자리: 같은 분류의 맨 뒤, 새 분류면 '기타' 바로 앞 (서버 규칙과 같음)
function insertByCat(menu, it) {
  let at = -1; menu.forEach((m, i) => { if (m.cat === it.cat) at = i; });
  if (at < 0) at = menu.findIndex(m => m.cat === '기타') - 1;
  if (at < -1) at = menu.length - 1;
  menu.splice(at + 1, 0, it);
}

// ───────── 전체 화면 (주소창 숨기기) ─────────
// 브라우저는 '사용자가 누를 때'만 전체 화면을 허락해서, 설정이 '첫 터치에 자동'이면 화면을 처음 누르는 순간 켬
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode: fullscreen)').matches;
function goFull() {
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!f) return;
  try { const p = f.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } catch (e) { }
}
function exitFull() { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f && (document.fullscreenElement || document.webkitFullscreenElement)) { try { const p = f.call(document); if (p && p.catch) p.catch(() => { }); } catch (e) { } } }
// (관리자 로고·제목을 길게 누를 때는 건너뜀: 화면 크기가 바뀌면 길게 누르기가 끊겨서)
document.addEventListener('pointerdown', e => { if ((settings().full || 'auto') === 'auto' && !isFull() && !(e.target.closest && e.target.closest('.lp, .overlay'))) goFull(); }, true);   // 설정 창 안에서 누를 때도 건너뜀

// ───────── 품절 (오늘만, 23:59 지나면 자동 해제) ─────────
let SOLD = LS.get('sold', { date: '', ids: [] }).date === todayStr() ? LS.get('sold').ids : [];
const isSold = id => SOLD.includes(String(id));
function setSold(ids) { SOLD = (ids || []).map(String); LS.set('sold', { date: todayStr(), ids: SOLD }); }
let MENU_VER = null;   // 메뉴가 바뀌면(가격·추가·삭제) 숫자가 올라감 → 주문 패드가 메뉴를 다시 받음
async function refreshSold() {
  try {
    const r = await apiGet('soldout');
    if (r && r.soldout) {
      let ch = JSON.stringify(r.soldout) !== JSON.stringify(SOLD); setSold(r.soldout);
      if (r.menuVer != null) { if (MENU_VER !== null && r.menuVer !== MENU_VER && typeof onMenuChange === 'function') { onMenuChange(); ch = true; } MENU_VER = r.menuVer; }
      return ch;
    }
  } catch (e) { } return false;
}
// 관리자 > 메뉴 관리: [메뉴 수정] 가격·이름·분류·옵션 고치기, 추가, 삭제 / [품절 관리] / [변경 기록]
const TEMP_LABEL = { HOT_ICE: '핫·아이스', ICE_ONLY: '아이스만', HOT_ONLY: '핫만', NONE: '온도 없음' };
function openSoldout() { openMenuAdmin('sold'); }
// 관리자가 받은 전체 메뉴(숨김 포함) 중 판매 중인 것만 주문 패드용으로 저장
function keepMenu(all) { LS.set('menu', (all || []).filter(m => !m.hidden)); }
async function openMenuAdmin(mode) {
  mode = mode || 'edit';
  const PIN = CONFIG.DELETE_PIN || CONFIG.ADMIN_PIN || '0814';
  let menu = ensureCoupon(LS.get('menu', null) || DEFAULT_MENU).filter(m => m.id !== 'VEND'), log = [], raw = LS.get('menu', null) || DEFAULT_MENU;
  const load = async () => {
    try { const r = await apiGet('menu', { all: '1' }); if (r.menu && r.menu.length) { raw = r.menu; keepMenu(r.menu); menu = ensureCoupon(r.menu).filter(m => m.id !== 'VEND'); } if (r.soldout) setSold(r.soldout); } catch (e) { await refreshSold(); }
    try { const r = await apiGet('menuLog'); log = r.log || []; } catch (e) { log = []; }
  };
  await load();
  let cats = [...new Set(menu.map(m => m.cat))], cat = cats[0];
  const today = todayStr();
  const priceOf = t => { const m = String(t || '').match(/([\d,]+)원/); return m ? Number(m[1].replace(/,/g, '')) : null; };
  // 오늘 바뀐 내용 표시용: 메뉴 id → { act, oldPrice }
  const marks = () => { const mk = {}; log.filter(l => l.date === today).slice().reverse().forEach(l => { const x = mk[l.id] || (mk[l.id] = { act: l.act, oldPrice: priceOf(l.before) }); if (l.act === '추가') x.act = '추가'; x.last = l.act; }); return mk; };
  const wrap = document.createElement('div'); wrap.className = 'overlay sold-admin'; wrap.style.zIndex = 950;
  const fixed = m => m.id === 'CPN';   // 쿠폰은 화면에서 만든 고정 메뉴라 품절만 가능
  const draw = () => {
    cats = [...new Set(menu.map(m => m.cat))]; if (!cats.includes(cat)) cat = cats[0];
    const mk = marks(), items = menu.filter(m => m.cat === cat);
    const card = m => {
      const x = mk[m.id], sold = isSold(m.id);
      const tag = m.hidden ? '<div class="soldtag hid">숨김</div>' : mode === 'sold' ? (sold ? '<div class="soldtag">품절</div>' : '')
        : x ? (x.act === '추가' ? '<span class="mtag new">오늘 새 메뉴</span>' : `<span class="mtag edit">오늘 수정</span>`) : '';
      const old = mode === 'edit' && x && x.oldPrice != null && x.oldPrice !== m.price && x.act !== '추가' ? `<s class="oldp">${won(x.oldPrice)}</s> → ` : '';
      return `<button class="card ${mode === 'sold' && sold ? 'sold' : ''} ${m.hidden ? 'hidden-m' : ''} ${mode === 'edit' && x ? 'changed' : ''}" data-s="item" data-v="${esc(m.id)}" data-id="${esc(m.id)}">${tag}${m.isNew ? '<span class="newrib">NEW</span>' : ''}${mode === 'edit' && !fixed(m) ? '<i class="dh" data-drag="item" title="끌어서 순서 바꾸기">⠿</i>' : ''}<div class="n">${esc(m.name)}</div>
        <div class="sa-meta">${esc(TEMP_LABEL[m.temp] || (m.temp === 'COUPON' ? '쿠폰 종류' : ''))}${m.shot ? ' · 샷 가능' : ''}${m.tumb ? ' · 텀블러 할인' : ''}${fixed(m) ? ' · 고정 메뉴' : ''}</div>
        <div class="p">${old}${m.temp === 'COUPON' ? '1,000 · 2,000원' : won(m.price)}</div></button>`;
    };
    const deleted = log.filter(l => l.date === today && l.act === '삭제');
    const body = mode === 'log'
      ? `<div class="sa-log">${log.length ? `<table><tr><th>날짜</th><th>시각</th><th>작업</th><th>메뉴</th><th>바꾸기 전</th><th>바꾼 뒤</th></tr>${log.map(l => `<tr class="${l.date === today ? 'today' : ''}"><td>${esc(l.date.slice(5))}</td><td>${esc(l.time.slice(0, 5))}</td><td><b class="act ${l.act === '삭제' ? 'del' : l.act === '추가' || l.act === '다시 판매' ? 'add' : l.act === '숨기기' ? 'hid' : 'mod'}">${esc(l.act)}</b></td><td>${esc(l.name)}</td><td>${esc(l.before)}</td><td>${esc(l.after)}</td></tr>`).join('')}</table>` : '<p class="sub">아직 바꾼 기록이 없어요.</p>'}</div>`
      : `<div class="grid">${items.map(card).join('')}${mode === 'edit' ? `<button class="card addcard" data-s="add"><div class="plus">＋</div><div class="n">${esc(cat)}에 메뉴 추가</div></button>` : ''}</div>
        ${mode === 'edit' && menu.some(m => m.hidden) ? `<div class="sa-foot">숨긴 메뉴(판매 중지): ${menu.filter(m => m.hidden).map(m => esc(m.name) + ' (' + esc(m.cat) + ')').join(', ')}</div>` : ''}
        ${mode === 'edit' && deleted.length ? `<div class="sa-foot">오늘 삭제한 메뉴: ${deleted.map(l => `<s>${esc(l.name)}</s>`).join(', ')}</div>` : ''}
        ${mode === 'sold' ? `<div class="sa-foot">오늘 품절: ${SOLD.length ? menu.filter(m => isSold(m.id)).map(m => esc(m.name)).join(', ') : '없음'}</div>` : ''}`;
    const hint = { edit: '메뉴를 누르면 가격·이름·분류·옵션 수정, 숨기기(판매 중지), 삭제 · <b>⠿ 를 끌면 순서 바꾸기</b>(메뉴·분류) · 바꾸면 메뉴 시트에도 바로 반영 · <b>이미 받은 주문의 가격은 그대로</b>예요', sold: '메뉴를 누르면 품절 / 품절 해제 · 품절은 <b>오늘 23:59</b>에 자동으로 풀려요 · 매주 월요일은 구운 계란이 품절로 시작해요', log: '태블릿에서 바꾼 메뉴 기록 (최근 40개) · 오늘 기록은 노란색 · 시트의 \'메뉴변경기록\' 탭에도 남아요' }[mode];
    wrap.innerHTML = `<div class="sa-box"><div class="sa-side"><div class="sa-logo">메뉴 관리</div>
      ${mode === 'log' ? '' : cats.map(c => `<button class="tab ${c === cat ? 'on' : ''}" data-s="cat" data-v="${esc(c)}" data-cat="${esc(c)}">${mode === 'edit' ? '<i class="dh" data-drag="cat" title="끌어서 분류 순서 바꾸기">⠿</i>' : ''}${esc(c)}${mode === 'sold' && menu.some(m => m.cat === c && isSold(m.id)) ? ' <i class="sa-dot"></i>' : ''}${mode === 'edit' && menu.some(m => m.cat === c && mk[m.id]) ? ' <i class="sa-dot"></i>' : ''}</button>`).join('')}</div>
      <div class="sa-main"><div class="sa-hd"><div style="flex:1;min-width:0">
        <div class="sa-mode">${[['edit', '✏️ 메뉴 수정 · 추가 · 삭제'], ['sold', '🚫 품절 관리'], ['log', '📋 변경 기록']].map(([k, t]) => `<button class="${mode === k ? 'on' : ''}" data-s="mode" data-v="${k}">${t}</button>`).join('')}</div>
        <div class="h1" style="margin-top:12px">${mode === 'log' ? '변경 기록' : esc(cat)}</div><div class="sub">${hint}</div></div>
        <button class="btn pri" data-s="close" style="height:52px;padding:0 26px">닫기</button></div>${body}</div></div>`;
  };
  const dialog = (html, onClick) => { const d = document.createElement('div'); d.className = 'overlay'; d.style.zIndex = 960; d.innerHTML = html; d.addEventListener('click', e => onClick(e, d)); $('#stage').appendChild(d); return d; };
  const askSold = m => {
    const on = !isSold(m.id);
    dialog(`<div class="dialog" style="width:520px;text-align:center"><div class="h2">${esc(m.name)}</div>
      <div style="font-size:22px;font-weight:800;margin:14px 0 6px">${on ? '정말 품절하시겠습니까?' : '품절을 해제하시겠습니까?'}</div>
      <div class="sub" style="margin-bottom:22px">${on ? '금일 23:59분에 품절이 해제됩니다.' : '바로 주문할 수 있게 돼요.'}</div>
      <div style="display:flex;gap:10px"><button class="btn sec big" style="flex:1" data-k="no">아니요</button><button class="btn pri big" style="flex:1" data-k="yes">${on ? '품절하기' : '품절 해제'}</button></div></div>`, async (e, d) => {
      const k = e.target.closest('[data-k]'); if (!k) return;
      if (k.dataset.k === 'yes') {
        try { const r = await apiPost('soldout', { id: m.id, on, pin: PIN }); setSold(r.soldout); toast(on ? `${m.name} · 오늘 품절` : `${m.name} · 품절 해제`); }
        catch (err) { toast(String(err.message) === 'pin' ? '비밀번호가 맞지 않아요' : '저장하지 못했어요. 앱스크립트를 새 버전으로 배포했는지 확인해 주세요'); }
        draw();
      }
      d.remove();
    });
  };
  const edit = m => {
    const isNew = !m; m = m || { id: '', cat, name: '', price: 0, temp: cat === '디저트' || cat === '기타' ? 'NONE' : 'HOT_ICE', shot: !(cat === '디저트' || cat === '기타'), tumb: !(cat === '디저트' || cat === '기타'), note: '' };
    const st = Object.assign({}, m); let newCat = false;
    const html = () => `<div class="dialog medit" style="width:620px"><div class="h2">${isNew ? '메뉴 추가' : '메뉴 수정'}</div>
      <label>이름<input class="field" id="me-name" value="${esc(st.name)}" maxlength="40" placeholder="예: 커피 콩 빵"></label>
      <label>분류${newCat ? `<input class="field" id="me-cat" value="" maxlength="20" placeholder="새 분류 이름 (예: 디저트)">` : `<select class="field" id="me-cat">${cats.map(c => `<option ${c === st.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__new">＋ 새 분류 만들기…</option></select>`}</label>
      <label>가격 <span class="sub">원</span><div class="pr"><button data-k="p-500">−500</button><button data-k="p-100">−100</button><input class="field" id="me-price" type="number" inputmode="numeric" min="0" step="100" value="${st.price}"><button data-k="p100">+100</button><button data-k="p500">+500</button></div>${!isNew && m.price !== st.price ? `<div class="sub">원래 ${won(m.price)} → <b>${won(st.price)}</b></div>` : ''}</label>
      <label>온도<div class="seg2">${Object.keys(TEMP_LABEL).map(k => `<button class="${st.temp === k ? 'on' : ''}" data-k="t" data-v="${k}">${TEMP_LABEL[k]}</button>`).join('')}</div></label>
      <div class="tg2"><button class="${st.shot ? 'on' : ''}" data-k="shot">${st.shot ? '✓' : '　'} 샷 추가 가능</button><button class="${st.tumb ? 'on' : ''}" data-k="tumb">${st.tumb ? '✓' : '　'} 텀블러 할인</button><button class="${st.isNew ? 'on newon' : ''}" data-k="isnew">${st.isNew ? '✓' : '　'} ✨ 신메뉴로 보여 주기</button></div>
      <label>안내 문구 <span class="sub">(없어도 돼요)</span><input class="field" id="me-note" value="${esc(st.note || '')}" maxlength="60" placeholder="예: 1인당 2개 제한"></label>
      <div class="row-btn">${isNew ? '' : `<button class="btn sec" data-k="del" style="color:#c0182b">🗑 삭제</button><button class="btn sec" data-k="hide" style="margin-right:auto">${m.hidden ? '👁 다시 판매' : '🙈 숨기기(판매 중지)'}</button>`}<button class="btn sec" data-k="no">취소</button><button class="btn pri" data-k="save">${isNew ? '추가하기' : '저장하기'}</button></div></div>`;
    const read = d => { st.name = $('#me-name', d).value.trim(); const cv = $('#me-cat', d).value; if (cv !== '__new') st.cat = cv.trim(); st.price = Math.max(0, Math.round(Number($('#me-price', d).value) || 0)); st.note = $('#me-note', d).value.trim(); };
    const d = dialog(html(), async (e, d) => {
      const k = e.target.closest('[data-k]'); if (!k) return; const key = k.dataset.k;
      if (['p-500', 'p-100', 'p100', 'p500', 't', 'shot', 'tumb', 'isnew'].includes(key)) {
        read(d);
        if (key.startsWith('p')) st.price = Math.max(0, st.price + Number(key.slice(1)));
        if (key === 't') st.temp = k.dataset.v;
        if (key === 'shot') st.shot = !st.shot;
        if (key === 'tumb') st.tumb = !st.tumb;
        if (key === 'isnew') st.isNew = !st.isNew;
        $('.dialog', d).outerHTML = html(); bindCat(d); return;
      }
      if (key === 'no') { d.remove(); return; }
      if (key === 'hide') {
        const hide = !m.hidden;
        dialog(`<div class="dialog" style="width:560px;text-align:center"><div class="h2">${esc(m.name)}</div><div style="font-size:22px;font-weight:800;margin:14px 0 6px">${hide ? '판매를 중지하시겠습니까?' : '다시 판매하시겠습니까?'}</div>
          <div class="sub" style="margin-bottom:22px">${hide ? '주문 화면에서 사라져요. 메뉴 시트에는 그대로 남아 있어서(판매중 N) 언제든 다시 판매할 수 있어요.' : '주문 화면에 다시 나와요.'}</div>
          <div style="display:flex;gap:10px"><button class="btn sec big" style="flex:1" data-k="no">아니요</button><button class="btn pri big" style="flex:1" data-k="yes">${hide ? '숨기기' : '다시 판매'}</button></div></div>`, async (e2, d2) => {
          const k2 = e2.target.closest('[data-k]'); if (!k2) return;
          if (k2.dataset.k === 'yes') {
            try { const r = await apiPost('menuHide', { id: m.id, hide, pin: PIN }); keepMenu(r.menu); menu = ensureCoupon(r.menu).filter(x => x.id !== 'VEND'); toast(hide ? `${m.name} · 판매 중지(숨김)` : `${m.name} · 다시 판매`); d.remove(); await load(); draw(); }
            catch (err) { toast(String(err.message) === 'pin' ? '비밀번호가 맞지 않아요' : '저장하지 못했어요. 앱스크립트를 새 버전으로 배포했는지 확인해 주세요'); }
          }
          d2.remove();
        });
        return;
      }
      if (key === 'del') {
        dialog(`<div class="dialog" style="width:540px;text-align:center"><div class="h2">${esc(m.name)}</div><div style="font-size:22px;font-weight:800;margin:14px 0 6px">정말 삭제하시겠습니까?</div>
          <div class="sub" style="margin-bottom:22px">메뉴 시트에서도 지워져요. 이미 받은 주문 기록과 가격은 그대로 남아요.</div>
          <div style="display:flex;gap:10px"><button class="btn sec big" style="flex:1" data-k="no">아니요</button><button class="btn pri big" style="flex:1;background:#c0182b" data-k="yes">삭제하기</button></div></div>`, async (e2, d2) => {
          const k2 = e2.target.closest('[data-k]'); if (!k2) return;
          if (k2.dataset.k === 'yes') {
            try { const r = await apiPost('menuDelete', { id: m.id, pin: PIN }); menu = ensureCoupon(r.menu).filter(x => x.id !== 'VEND'); keepMenu(r.menu); toast(`${m.name} 삭제`); d.remove(); await load(); draw(); }
            catch (err) { toast(String(err.message) === 'pin' ? '비밀번호가 맞지 않아요' : '삭제하지 못했어요. 앱스크립트를 새 버전으로 배포했는지 확인해 주세요'); }
          }
          d2.remove();
        });
        return;
      }
      if (key === 'save') {
        read(d);
        if (!st.name || !st.cat) { toast('이름과 분류를 써 주세요'); return; }
        try {
          const r = await apiPost('menuSave', { pin: PIN, item: { id: st.id, cat: st.cat, name: st.name, price: st.price, temp: st.temp, shot: st.shot, tumb: st.tumb, note: st.note, isNew: !!st.isNew } });
          keepMenu(r.menu); menu = ensureCoupon(r.menu).filter(x => x.id !== 'VEND'); cat = st.cat;
          toast(isNew ? `${st.name} 추가` : `${st.name} 저장${m.price !== st.price ? ` · ${won(m.price)} → ${won(st.price)}` : ''}`);
          d.remove(); await load(); draw();
        } catch (err) { toast(String(err.message) === 'pin' ? '비밀번호가 맞지 않아요' : '저장하지 못했어요. 앱스크립트를 새 버전으로 배포했는지 확인해 주세요'); }
      }
    });
    const bindCat = d => { const s = $('#me-cat', d); if (s && s.tagName === 'SELECT') s.addEventListener('change', () => { if (s.value === '__new') { read(d); newCat = true; $('.dialog', d).outerHTML = html(); bindCat(d); setTimeout(() => $('#me-cat', d).focus(), 30); } }); };
    bindCat(d);
  };
  wrap.addEventListener('click', e => {
    const x = e.target.closest('[data-s]'); if (!x) return;
    if (x.dataset.s === 'close') { wrap.remove(); if (typeof onMenuChange === 'function') onMenuChange(); if (typeof onSoldChange === 'function') onSoldChange(); return; }
    if (x.dataset.s === 'mode') { mode = x.dataset.v; draw(); }
    if (x.dataset.s === 'cat') { cat = x.dataset.v; draw(); }
    if (x.dataset.s === 'add') edit(null);
    if (x.dataset.s === 'item') {
      const m = menu.find(i => i.id === x.dataset.v); if (!m) return;
      if (mode === 'sold') { if (m.hidden) { toast('숨긴 메뉴예요. 메뉴 수정에서 다시 판매로 바꿔 주세요'); return; } askSold(m); }
      else if (fixed(m)) toast('쿠폰은 고정 메뉴라 품절 관리만 할 수 있어요');
      else edit(m);
    }
  });
  // ⠿ 끌어서 순서 바꾸기: 끄는 동안 손가락 아래 카드(또는 분류 칸)와 자리를 바꾸고, 놓으면 저장
  let drag = null;
  wrap.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-drag]'); if (!h) return;
    e.preventDefault(); e.stopPropagation();
    const kind = h.dataset.drag, el = h.closest(kind === 'item' ? '.card' : '.tab');
    drag = { kind, el, moved: false, before: [...el.parentNode.children].map(x => x.dataset.id || x.dataset.cat).join('|') };
    el.classList.add('dragging'); try { h.setPointerCapture(e.pointerId); } catch (err) { }
  }, true);
  wrap.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    const t = document.elementFromPoint(e.clientX, e.clientY); if (!t) return;
    const over = t.closest(drag.kind === 'item' ? '.card[data-id]' : '.tab[data-cat]');
    if (!over || over === drag.el || over.parentNode !== drag.el.parentNode) return;
    const sib = [...over.parentNode.children], a = sib.indexOf(drag.el), b = sib.indexOf(over);
    over.parentNode.insertBefore(drag.el, a < b ? over.nextSibling : over); drag.moved = true;
  });
  const endDrag = async () => {
    if (!drag) return; const d0 = drag; drag = null; d0.el.classList.remove('dragging');
    const order = [...d0.el.parentNode.children].map(x => x.dataset.id || x.dataset.cat).filter(Boolean);
    if (!d0.moved || order.join('|') === d0.before.split('|').filter(Boolean).join('|')) return;
    // 전체 순서 만들기: 분류 순서 × 분류 안 메뉴 순서 (쿠폰은 화면용이라 빼고, 자판기는 맨 뒤 그대로)
    const real = raw.filter(m => m.id !== 'VEND' && m.id !== 'CPN');
    let catOrder = [...new Set(real.map(m => m.cat))];
    if (d0.kind === 'cat') catOrder = order.filter(c => catOrder.includes(c));
    const byCat = c => { const list = real.filter(m => m.cat === c); if (d0.kind === 'item' && c === cat) return order.map(id => list.find(m => m.id === id)).filter(Boolean).concat(list.filter(m => !order.includes(m.id))); return list; };
    const ids = []; catOrder.forEach(c => byCat(c).forEach(m => ids.push(m.id)));
    const what = d0.kind === 'cat' ? '분류 순서' : `${cat} 메뉴 순서`;
    const detail = d0.kind === 'cat' ? catOrder.join(' → ') : byCat(cat).map(m => m.name).join(' → ');
    try { const r = await apiPost('menuOrder', { pin: PIN, ids, what, detail }); raw = r.menu; keepMenu(r.menu); menu = ensureCoupon(r.menu).filter(x => x.id !== 'VEND'); toast(`${what} 저장`); await load(); }
    catch (err) { toast(String(err.message) === 'pin' ? '비밀번호가 맞지 않아요' : '순서를 저장하지 못했어요. 앱스크립트를 새 버전으로 배포했는지 확인해 주세요'); }
    draw();
  };
  wrap.addEventListener('pointerup', endDrag); wrap.addEventListener('pointercancel', endDrag);
  // 끌고 난 뒤에는 카드 누르기(수정 창)가 열리지 않게
  wrap.addEventListener('click', e => { if (e.target.closest('[data-drag]')) { e.stopPropagation(); e.preventDefault(); } }, true);
  draw(); $('#stage').appendChild(wrap);
}

// ───────── 쿠폰 판매 (기타 → 쿠폰, 1,000원권 / 2,000원권) ─────────
const COUPON_ITEM = { id: 'CPN', cat: '기타', name: '쿠폰', price: 1000, temp: 'COUPON', shot: false, tumb: false, note: '1,000원권 · 2,000원권' };
// 시트 메뉴에 쿠폰이 없으면 기타의 자판기 앞에 끼워 넣음 (시트·앱스크립트는 그대로)
function ensureCoupon(menu) {
  menu = (menu || []).slice();
  if (menu.some(m => m.temp === 'COUPON' || m.id === 'CPN')) return menu;
  const at = menu.findIndex(m => m.id === 'VEND');
  if (at >= 0) menu.splice(at, 0, COUPON_ITEM); else menu.push(COUPON_ITEM);
  return menu;
}
const isCouponLine = l => /원권$/.test(String(l.temp || ''));
const unitOf = l => l.vend ? '' : isCouponLine(l) ? '장' : (l.temp ? '잔' : '개');
const tempCls = l => l.temp === '핫' ? 'hot' : isCouponLine(l) ? 'cp' : 'ice';

// ───────── 테이크아웃 잔 ─────────
// 시트(앱스크립트)는 그대로 두려고, 저장할 때 메뉴 이름 뒤에 ' [테이크아웃2]'처럼 붙이고 읽을 때 다시 떼어 냄
const TAKE_RE = /\s*\[테이크아웃(\d+)\]$/;
function takeName(l) { return l.take > 0 ? `${l.name} [테이크아웃${l.take}]` : l.name; }
function normLine(l) {
  const m = String(l.name || '').match(TAKE_RE);
  return m ? Object.assign({}, l, { name: l.name.slice(0, m.index), take: Number(m[1]) }) : Object.assign({}, l, { take: Number(l.take) || 0 });
}
function normOrders(list) { return (list || []).map(o => Object.assign({}, o, { lines: (o.lines || []).map(normLine) })); }

// 같은 메뉴끼리 모으기: 메뉴판 순서(종류 → 메뉴) → 온도(핫 → 아이스) → 샷 → 텀블러, 자판기는 맨 뒤
function sortLines(lines, menu) {
  const cats = [], pos = {}, byName = {};
  (menu || []).forEach(m => { if (!cats.includes(m.cat)) cats.push(m.cat); });
  (menu || []).forEach((m, i) => { const k = cats.indexOf(m.cat) * 1000 + i; pos[m.id] = k; if (byName[m.name] == null) byName[m.name] = k; });
  const p = l => l.vend || l.id === 'VEND' ? 1e9 : (pos[l.id] != null ? pos[l.id] : (byName[l.name] != null ? byName[l.name] : 1e8));
  const t = x => x === '핫' ? 0 : x === '아이스' ? 1 : 2;  // 쿠폰은 1,000원권 → 2,000원권
  return (lines || []).map((l, k) => [l, k]).sort((a, b) => p(a[0]) - p(b[0]) || String(a[0].name).localeCompare(String(b[0].name)) || t(a[0].temp) - t(b[0].temp) || String(a[0].temp).localeCompare(String(b[0].temp))
    || (a[0].shots || 0) - (b[0].shots || 0) || (a[0].tumb || 0) - (b[0].tumb || 0) || a[1] - b[1]).map(x => x[0]);
}

// 길게 누르는 동안 깜빡이며 아래 막대가 차오르고, 다 차면 한 번 번쩍 → 설정 열기
function lpHold(el, ms) {                 // 누르기 시작: 깜빡임 + 막대 채우기
  el.style.setProperty('--lp', ms + 'ms');
  el.classList.remove('lp-done'); el.classList.add('lp-hold');
}
function lpStop(el) { if (el) el.classList.remove('lp-hold'); }   // 중간에 손 뗌: 원래대로
function lpDone(el) {                     // 다 눌렀음: 번쩍 한 번
  el.classList.remove('lp-hold'); el.classList.add('lp-done');
  setTimeout(() => el.classList.remove('lp-done'), 500);
}
function longPress(el, ms, fn) {
  let tm = null;
  el.classList.add('lp');
  const start = e => { lpHold(el, ms); tm = setTimeout(() => { tm = null; lpDone(el); fn(); }, ms); };
  const stop = () => { if (tm) clearTimeout(tm); tm = null; lpStop(el); };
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
  $('#pinIn', wrap).addEventListener('keydown', e => { if (e.key === 'Enter') $('[data-x=ok]', wrap).click(); });   // 엔터로도 확인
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
    <div class="h2">설정 <small>이 기기에만 저장됩니다 · 버전 ${APP_VERSION}${isDemo() ? ' · 데모 모드' : ''}</small></div>
    <div class="srow"><div><b>테마</b><small>자동 = 날짜에 따라 바뀜 · 고르면 그 테마로 고정</small></div>
      <div class="themes"><label><input type="radio" name="theme" value="auto" ${s.theme === 'auto' ? 'checked' : ''}><span><i style="background:conic-gradient(#c0182b 0 25%,#c9466a 0 50%,#0f6e8c 0 75%,#d2601a 0)"></i>자동 (지금: ${THEMES[autoTheme()].name})</span></label>${Object.entries(THEMES).map(([k, t]) => `<label><input type="radio" name="theme" value="${k}" ${k === (s.theme || DEFAULT_THEME) ? 'checked' : ''}><span><i style="background:linear-gradient(135deg,${t.side} 0 50%,${t.p} 50% 100%)"></i>${t.name}</span></label>`).join('')}</div></div>
    <div class="srow"><div><b>움직이는 장식</b><small>눈·꽃잎·잎·낙엽·산타·파도 · '기기 설정 따름'은 컴퓨터·태블릿의 '애니메이션 줄이기'가 켜져 있으면 꺼져요</small></div>${seg('fx', [['on', '항상 켜기'], ['auto', '기기 설정 따름'], ['off', '끄기']], s.fx || 'on')}</div>
    <div class="srow"><div><b>전체 화면</b><small>주소창 없이 화면 가득 · '첫 터치에 자동'은 새로고침 뒤에도 화면을 처음 누를 때 다시 전체 화면이 돼요</small></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${seg('full', [['auto', '첫 터치에 자동'], ['off', '끄기']], s.full || 'auto')}<button class="btn sec" data-x="full" style="height:44px">${isFull() ? '전체 화면 끝내기' : '⛶ 지금 전체 화면'}</button></div></div>
    <div class="srow"><div><b>화면 비율</b><small>갤럭시탭 16:10 · 아이패드 4:3 · 직접 입력</small></div>
      ${seg('ratio', [['auto', '자동'], ['16:10', '16:10 갤럭시탭'], ['4:3', '4:3 아이패드'], ['custom', '직접 입력']], s.ratio)}</div>
    <div class="srow"><div><b>직접 입력</b><small>화면 가로 × 세로 (아이패드 기종마다 달라요)</small></div>
      <div><input class="field sm" id="cw" type="number" value="${esc(s.customW)}"> × <input class="field sm" id="ch" type="number" value="${esc(s.customH)}"></div></div>
    <div class="srow"><div><b>기기 역할</b><small>이 태블릿의 용도</small></div>${seg('role', [['order', '주문 패드'], ['kitchen', '주문 확인 패드']], s.role)}</div>
    <div class="srow"><div><b>크게 보기 배율</b><small>손님이 '크게 보기'를 누르면</small></div>${seg('zoom', [['1.5', '1.5배'], ['2', '2배']], s.zoom)}</div>
    <div class="srow"><div><b>새 주문 알림음</b><small>주문 확인 패드</small></div>${seg('sound', [['1', '켜기'], ['0', '끄기']], s.sound ? '1' : '0')}</div>
    <div class="srow"><div><b>예약·하교 후 결제 알림 소리</b><small>주문 확인 패드 · 태블릿 볼륨을 크게 해 두세요</small></div>
      <div style="display:flex;gap:8px;align-items:center">${seg('alarm', [['tick', '째깍째깍'], ['cuckoo', '뻐꾸기']], s.alarm)}<button class="btn sec" style="height:46px;font-size:15px" data-x="testsound">소리 시험</button></div></div>
    <div class="srow"><div><b>하교 후 결제 알림 시각</b><small>매일 이 시각에 하교 후 결제 주문을 알려요</small></div><input class="field sm" id="laterAt" type="time" value="${esc(s.laterAt)}" style="width:150px"></div>
    <div class="srow"><div><b>예약 주문 10분 전 위치</b><small>평소엔 맨 끝(8번 칸), 10분 전이 되면 이 자리로</small></div>${seg('resPos', [['beforeLast', '마지막 주문 앞'], ['front', '맨 앞']], s.resPos)}</div>
    <div class="srow"><div><b>주문 확인 주기</b><small>초 (3~10 권장)</small></div><input class="field sm" id="poll" type="number" value="${esc(s.poll)}"></div>
    <div class="srow"><div><b>계좌 QR 이미지 주소</b><small>기본 qr.png (GitHub에 올린 파일)</small></div><input class="field" id="qr" value="${esc(s.qrUrl)}"></div>
    <div class="srow"><div><b>서버 주소 (Apps Script)</b><small>비우면 데모 모드</small></div><input class="field" id="api" value="${esc(s.apiUrl)}"></div>
    <div class="row-btn" style="margin-top:16px">
      <button class="btn sec" data-x="test">연결 시험</button><button class="btn sec" data-x="menuadmin">🍽 메뉴 관리</button><button class="btn sec" data-x="history">📅 지난 주문 내역</button>${extraButtons || ''}
      <span style="flex:1"></span><button class="btn sec" data-x="close">닫기</button><button class="btn pri" data-x="save">저장</button></div></div>`;
  $('#stage').appendChild(wrap);
  const before = settings().theme;
  wrap.addEventListener('change', e => { if (e.target.name === 'fx') { document.body.classList.toggle('fx-on', e.target.value === 'on'); document.body.classList.toggle('fx-off', e.target.value === 'off'); } if (e.target.name === 'theme') { const t = Object.assign({}, LS.get('settings', {}) || {}); const keep = { theme: t.theme, themeSet: t.themeSet }; t.theme = e.target.value; t.themeSet = true; saveSettings(t); applyTheme(); t.theme = keep.theme; t.themeSet = keep.themeSet; saveSettings(t); } });
  const v2 = n => ($(`input[name=${n}]:checked`, wrap) || {}).value;
  const read = () => {
    const v = n => ($(`input[name=${n}]:checked`, wrap) || {}).value;
    return Object.assign(settings(), {
      theme: v('theme') || DEFAULT_THEME, themeSet: true, fx: v('fx') || 'on', full: v('full') || 'auto', alarm: v('alarm') || 'tick', resPos: v('resPos') || 'beforeLast', laterAt: ($('#laterAt', wrap).value || '14:20'), ratio: v('ratio'), role: v('role'), zoom: Number(v('zoom')), sound: v('sound') === '1',
      customW: Number($('#cw', wrap).value) || 2360, customH: Number($('#ch', wrap).value) || 1640,
      poll: Math.max(2, Number($('#poll', wrap).value) || 4), qrUrl: $('#qr', wrap).value.trim(), apiUrl: $('#api', wrap).value.trim(),
    });
  };
  wrap.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'close') { wrap.remove(); applyTheme(); }
    if (x.dataset.x === 'testsound') { playAlarm(v2('alarm') || 'tick'); return; }
    if (x.dataset.x === 'full') { if (isFull()) exitFull(); else goFull(); setTimeout(() => { x.textContent = isFull() ? '전체 화면 끝내기' : '⛶ 지금 전체 화면'; }, 400); return; }
    if (x.dataset.x === 'menuadmin') { wrap.remove(); applyTheme(); openMenuAdmin('edit'); return; }
    if (x.dataset.x === 'history') { wrap.remove(); applyTheme(); openHistory({ pickDate: true, date: shiftDate(todayStr(), -1) }); return; }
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

// ───────── 주문 내역 보기 (오늘 전체 / 다른 날짜) ─────────
function shiftDate(ds, n) { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
function payText(o) { const cp = (Number(o.c1000) || 0) + (Number(o.c2000) || 0) > 0; return (o.pay === 'cash' ? '현금' : '계좌') + (cp ? '·쿠폰' : ''); }
function lineText(l) { return l.vend ? `자판기 현금 ${won(l.amount)}` : `${l.temp ? l.temp + ' ' : ''}${l.name}${l.shots ? ' 샷+' + l.shots : ''}${l.tumb ? ' 텀블러' + l.tumb : ''}${l.take ? ' 테이크아웃' + l.take : ''} ${l.qty}${unitOf(l)}`; }
// opts: { date, pickDate, actions: { restore(o), del(o) } }
async function openHistory(opts) {
  opts = opts || {};
  let date = opts.date || todayStr();
  const el = document.createElement('div'); el.className = 'overlay'; el.style.zIndex = 650;
  el.innerHTML = `<div class="dialog hist"><div class="hist-hd"></div><div class="hist-sum"></div><div class="hist-list"></div>
    <div class="row-btn" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" data-h="close">닫기</button></div></div>`;
  $('#stage').appendChild(el);
  let list = [];
  const head = () => {
    const d = new Date(date + 'T12:00:00'); const label = `${date.replace(/-/g, '.')} (${DAY_KO[d.getDay()]})${date === todayStr() ? ' · 오늘' : ''}`;
    $('.hist-hd', el).innerHTML = opts.pickDate
      ? `<div class="h2">주문 내역</div><div class="datebar"><button class="btn sec" data-h="prev">‹ 전날</button>
          <input type="date" class="field" id="histDate" value="${date}" max="${todayStr()}"><button class="btn sec" data-h="next" ${date >= todayStr() ? 'disabled' : ''}>다음날 ›</button></div>
          <div class="sub">${esc(label)}</div>`
      : `<div class="h2">오늘 주문 내역 <small>${esc(label)} · 그날 모든 주문</small></div>`;
    $('.hist-hd', el).insertAdjacentHTML('afterbegin', `<span style="float:right;display:flex;gap:8px"><button class="btn sec" style="height:52px;font-size:17px" data-h="mail">📧 메일로 보내기</button><button class="btn pri" style="height:52px;font-size:16px" data-h="report">📄 내역서 PDF<br><small style="font-size:12px;font-weight:600">삭제 주문 빼고</small></button><button class="btn pri" style="height:52px;font-size:16px;background:#6d6380" data-h="report-all">📄 내역서 PDF<br><small style="font-size:12px;font-weight:600">삭제 주문까지</small></button></span>`);
    const inp = $('#histDate', el); if (inp) inp.addEventListener('change', () => { if (inp.value) { date = inp.value > todayStr() ? todayStr() : inp.value; load(); } });
  };
  const draw = () => {
    const live = list.filter(o => o.make !== '삭제' && o.make !== '취소');
    const sum = live.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const cash = live.filter(o => o.pay === 'cash').reduce((s, o) => s + (Number(o.total) || 0), 0);
    const dels = list.length - live.length;
    const cups = live.reduce((s, o) => s + o.lines.filter(l => !l.vend && l.temp).reduce((a, l) => a + l.qty, 0), 0);
    $('.hist-sum', el).innerHTML = list.length ? `<span>주문 <b>${live.length}</b>건</span><span>음료 <b>${cups}</b>잔</span><span>합계 <b>${won(sum)}</b></span>
      <span>현금 ${won(cash)}</span><span>계좌 ${won(sum - cash)}</span>${dels ? `<span class="del-c">삭제 ${dels}건</span>` : ''}` : '';
    $('.hist-list', el).innerHTML = list.length ? list.map(o => {
      const st = o.make === '삭제' || o.make === '취소' ? `<span class="st del">삭제</span>` : o.make === '완료' ? `<span class="st ok">완료</span>` : `<span class="st wait">대기</span>`;
      const unpaid = (o.make !== '삭제' && o.make !== '취소' && o.payStatus !== '결제완료') ? `<span class="st unpaid">${o.payStatus === '하교후결제' ? '🎒 하교 후 결제' : '미결제'}</span>` : '';
      const resv = o.pickup ? `<span class="st res">⏰ ${esc(o.pickup)} 수령</span>` : '';
      const act = opts.actions && o.make !== '삭제' && o.make !== '취소'
        ? `${o.make === '완료' ? `<button class="btn sec mini" data-h="restore" data-id="${esc(o.id)}">복구</button>` : ''}<button class="btn mini delb" data-h="del" data-id="${esc(o.id)}">삭제</button>` : '';
      return `<div class="hr ${o.make === '삭제' || o.make === '취소' ? 'gone' : ''}"><b class="hno">${o.no}</b><span class="htm">${esc(String(o.time).slice(0, 5))}</span>
        <div><div class="hname">${esc(o.name || (o.nameImg ? '(손글씨 이름)' : '(이름 없음)'))}</div><div class="hitems">${o.lines.map(l => esc(lineText(l))).join(' · ')}</div>
        ${o.delReason ? `<div class="hdel">삭제 사유: ${esc(o.delReason)}</div>` : ''}</div>
        <span class="hpay">${payText(o)}<br><b>${won(o.total)}</b></span><span class="hst">${st}${resv}${unpaid}</span><span class="hact">${act}</span></div>`;
    }).join('') : '<div class="sub" style="padding:40px 0;text-align:center;font-size:18px">이 날은 주문이 없어요</div>';
  };
  const load = async () => {
    head(); $('.hist-list', el).innerHTML = '<div class="sub" style="padding:40px 0;text-align:center">불러오는 중…</div>'; $('.hist-sum', el).innerHTML = '';
    try {
      if (date === todayStr()) { const r = await apiGet('orders'); list = normOrders((r.orders || []).concat(r.done || [])).sort((a, b) => a.no - b.no); }
      else { const r = await apiGet('history', { date }); list = normOrders(r.orders); }
      draw();
    } catch (e) { $('.hist-list', el).innerHTML = `<div class="sub" style="padding:40px 0;text-align:center;color:#c62828">불러오지 못했어요 (${esc(e.message)}). 서버(Code.gs)를 새 버전으로 배포했는지 확인해 주세요.</div>`; }
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-h]'); if (!b || b.disabled) return;
    const h = b.dataset.h;
    if (h === 'close') el.remove();
    if (h === 'report') { openReport(date, false); return; }       // 삭제된 주문 제외
    if (h === 'report-all') { openReport(date, true); return; }    // 삭제된 주문도 남김
    if (h === 'mail') {
      b.disabled = true; toast('메일을 보내는 중…', 6000);
      try { const r = await apiPost('mail', { date }); toast(r.demo ? '데모 모드라 실제로 보내지 않았어요' : `보냈어요 ✓ (${(r.to || []).map(esc).join(', ')})`, 5000); }
      catch (err) { toast('보내지 못했어요: ' + esc(err.message) + ' — Code.gs 를 새 버전으로 배포했는지 확인해 주세요', 6000); }
      b.disabled = false; return;
    }
    if (h === 'prev') { date = shiftDate(date, -1); load(); }
    if (h === 'next') { date = shiftDate(date, 1); if (date > todayStr()) date = todayStr(); load(); }
    const o = list.find(x => x.id === b.dataset.id);
    if (h === 'restore' && o && opts.actions) { await opts.actions.restore(o); load(); }
    if (h === 'del' && o && opts.actions) { opts.actions.del(o, load); }
  });
  load();
}

// ───────── 알림 소리 (째깍째깍 / 뻐꾸기) — 크게 ─────────
function audioOut() {
  AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
  if (AUDIO.state === 'suspended') AUDIO.resume();
  if (!AUDIO._out) {
    const comp = AUDIO.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 6;
    const master = AUDIO.createGain(); master.gain.value = 1.6;
    master.connect(comp); comp.connect(AUDIO.destination); AUDIO._out = master;
  }
  return AUDIO._out;
}
function playTick(t0) {
  const out = audioOut(); const sr = AUDIO.sampleRate;
  const noise = AUDIO.createBuffer(1, Math.floor(sr * 0.05), sr); const ch = noise.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
  for (let i = 0; i < 16; i++) {                      // 째깍째깍 8초 (0.5초 간격, 째/깍 높낮이 번갈아)
    const t = t0 + i * 0.5, hi = i % 2 === 0;
    const src = AUDIO.createBufferSource(); src.buffer = noise;
    const bp = AUDIO.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = hi ? 3200 : 2000; bp.Q.value = 2.5;
    const g = AUDIO.createGain(); g.gain.setValueAtTime(1.0, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(bp); bp.connect(g); g.connect(out); src.start(t);
    const o = AUDIO.createOscillator(); o.type = 'square'; o.frequency.value = hi ? 1500 : 1000;
    const og = AUDIO.createGain(); og.gain.setValueAtTime(0.35, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.03);
  }
  return 8;
}
function playCuckoo(t0) {
  const out = audioOut();
  const note = (f, t, d) => {
    [['triangle', 1, 0.9], ['sine', 2, 0.25]].forEach(([type, mul, vol]) => {
      const o = AUDIO.createOscillator(); o.type = type; o.frequency.value = f * mul;
      const g = AUDIO.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
      g.gain.setValueAtTime(vol, t + d - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
    });
  };
  for (let i = 0; i < 4; i++) { const t = t0 + i * 1.4; note(784, t, 0.32); note(622, t + 0.42, 0.55); }   // 뻐-꾹 ×4
  return 5.6;
}
function playAlarm(kind) {
  try { const t0 = audioOut().context.currentTime + 0.05; return (kind === 'cuckoo' ? playCuckoo : playTick)(t0); } catch (e) { return 0; }
}

// ───────── 하루 결제 내역서 (PDF로 저장) ─────────
// withDeleted: true = 삭제된 주문도 표에 남김(줄 긋고 사유 표시), false = 삭제된 주문은 표에서 뺌. 합계는 둘 다 삭제 제외
function reportHtml(date, orders, withDeleted) {
  if (withDeleted === undefined) withDeleted = true;
  const d = new Date(date + 'T12:00:00');
  const title = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_KO[d.getDay()]})`;
  const gone = o => o.make === '삭제' || o.make === '취소';
  const vendAmt = o => o.lines.filter(l => l.vend).reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const live = orders.filter(o => !gone(o));
  const sales = o => (Number(o.total) || 0) - vendAmt(o);          // 자판기 현금 교환은 매출에서 뺌
  const sum = (arr, f) => arr.reduce((s, o) => s + f(o), 0);
  const cashO = live.filter(o => o.pay === 'cash'), trO = live.filter(o => o.pay !== 'cash');
  const tot = sum(live, sales), cash = sum(cashO, sales), tr = sum(trO, sales);
  const c1 = sum(live, o => Number(o.c1000) || 0), c2 = sum(live, o => Number(o.c2000) || 0);
  const tumbN = sum(live, o => o.lines.reduce((a, l) => a + (Number(l.tumb) || 0), 0)), tumbW = sum(live, o => Number(o.td) || 0);
  const cups = sum(live, o => o.lines.filter(l => !l.vend && l.temp).reduce((a, l) => a + (Number(l.qty) || 0), 0));
  const eggs = sum(live, o => o.lines.filter(l => !l.vend && !l.temp).reduce((a, l) => a + (Number(l.qty) || 0), 0));
  const vend = live.filter(o => vendAmt(o) > 0), vendW = sum(vend, vendAmt);
  const unpaid = live.filter(o => o.payStatus !== '결제완료'), unpaidW = sum(unpaid, sales);
  const laterU = unpaid.filter(o => o.payStatus === '하교후결제');
  const nameCell = o => o.name ? esc(o.name) : (o.nameImg && o.nameImg !== 'hand' ? `<img class="hand" src="${o.nameImg}">` : (o.nameImg ? '(손글씨)' : '(이름 없음)'));
  const lineTxt = l => l.vend ? `자판기 계좌이체 (현금 ${won(l.amount)} 교환)` :
    `${l.temp ? `<b class="${tempCls(l)}">${esc(l.temp)}</b> ` : ''}${esc(l.name)}${l.shots ? ` <span class="tg">샷+${l.shots}</span>` : ''}${l.tumb ? ` <span class="tg">텀블러${l.tumb}</span>` : ''}${l.take ? ` <span class="tg">테이크아웃${l.take}</span>` : ''} × ${l.qty}${unitOf(l)} <span class="mut">${won(l.amount)}</span>`;
  const discTxt = o => [Number(o.td) ? `텀블러 −${won(o.td)}` : '', Number(o.c1000) ? `쿠폰 1천×${o.c1000}` : '', Number(o.c2000) ? `쿠폰 2천×${o.c2000}` : ''].filter(Boolean).join('<br>') || '<span class="mut">—</span>';
  const statusTxt = o => gone(o) ? `<b class="del">삭제</b>${o.delReason ? `<br><span class="mut">${esc(o.delReason)}</span>` : ''}` :
    `${o.make === '완료' ? '제작 완료' : '대기'}<br>${o.payStatus === '결제완료' ? '결제 완료' : o.payStatus === '하교후결제' ? '<b class="warn">하교 후 결제</b>' : '<b class="warn">미결제</b>'}`;
  const delN = orders.length - live.length;
  const shown = withDeleted ? orders : live;
  const rows = shown.map(o => `<tr class="${gone(o) ? 'gone' : ''}"><td class="c"><b>${o.no}</b><br><span class="mut">${esc(String(o.time).slice(0, 5))}</span>${o.pickup ? `<br><span class="tg y">예약 ${esc(o.pickup)}</span>` : ''}</td>
    <td>${nameCell(o)}</td><td>${o.lines.map(lineTxt).join('<br>')}</td><td>${discTxt(o)}</td>
    <td class="c">${o.pay === 'cash' ? '현금' : '계좌이체'}</td>
    <td class="r">${(Number(o.td) || Number(o.cd)) ? `<span class="mut"><s>${won(o.sub)}</s></span><br>` : ''}<b>${won(o.total)}</b></td><td class="c">${statusTxt(o)}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>결제 내역서 ${date} ${withDeleted ? '삭제 포함' : '삭제 제외'}</title><style>
@page{size:A4;margin:12mm}
*{box-sizing:border-box}body{font-family:'Noto Sans KR','Noto Sans CJK KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif;color:#1d1530;font-size:9.6pt;margin:0}
h1{font-size:18pt;margin:0}.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1d1530;padding-bottom:6px;margin-bottom:8px}
.hd .d{font-size:13pt;font-weight:800}.mut{color:#7a6f8a}.small{font-size:8.5pt}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #cfc6db;padding:4px 5px;vertical-align:top;line-height:1.45}
th{background:#efe9f6;font-size:9pt}thead{display:table-header-group}tr{page-break-inside:avoid}
.c{text-align:center}.r{text-align:right;white-space:nowrap}.hand{height:26px;max-width:120px}
.hot{color:#c0392b}.ice{color:#1f6fc7}.tg{font-size:8pt;background:#f1ecf7;border-radius:3px;padding:0 3px;white-space:nowrap}.tg.y{background:#fff1c2}
.del{color:#c62828}.warn{color:#b26a00}tr.gone td{background:#f6f6f6;color:#888}tr.gone .hand{opacity:.5}
.sum{margin-top:12px;border:2px solid #1d1530;border-radius:8px;padding:10px 14px;page-break-inside:avoid}
.sum h2{font-size:12.5pt;margin:0 0 6px}.sum table td{border:0;border-bottom:1px solid #e6e0ee;padding:4px 6px}
.sum .big td{font-size:12pt;font-weight:900}.sum .ind td:first-child{padding-left:20px}
.pbtn{position:fixed;right:14px;top:14px;font-size:15px;padding:10px 16px;border-radius:10px;border:0;background:#5b2a86;color:#fff;font-weight:800}
@media print{.pbtn{display:none}}
</style></head><body>
<button class="pbtn" onclick="window.print()">PDF로 저장 / 인쇄</button>
<div class="hd"><div><h1>CAFE 쉼표 결제 내역서 <span style="font-size:11pt;font-weight:700;color:#6d6380">${withDeleted ? '(삭제 포함)' : '(삭제 제외)'}</span></h1><div class="small mut">주문 ${live.length}건${delN ? (withDeleted ? ` · 삭제 ${delN}건(표에 표시, 합계 제외)` : ` · 삭제 ${delN}건 뺌`) : ''} · 음료 ${cups}잔${eggs ? ` · 디저트·기타 ${eggs}개` : ''}</div></div><div class="d">${title}</div></div>
${shown.length ? `<table><thead><tr><th style="width:9%">번호<br>시각</th><th style="width:13%">주문자</th><th>주문 내역</th><th style="width:13%">할인</th><th style="width:9%">결제</th><th style="width:11%">금액</th><th style="width:11%">상태</th></tr></thead><tbody>${rows}</tbody></table>` : '<p style="padding:30px;text-align:center" class="mut">이 날은 주문이 없어요</p>'}
<div class="sum"><h2>${title} 합계</h2><table>
<tr class="big"><td>총 결제 금액</td><td class="r">${won(tot)}</td></tr>
<tr class="ind"><td>현금 (${cashO.length}건)</td><td class="r">${won(cash)}</td></tr>
<tr class="ind"><td>계좌이체 (${trO.length}건)</td><td class="r">${won(tr)}</td></tr>
${unpaid.length ? `<tr class="ind"><td class="warn">그중 아직 결제 확인 안 됨 (${unpaid.length}건${laterU.length ? `, 하교 후 결제 ${laterU.length}건` : ''})</td><td class="r warn">${won(unpaidW)}</td></tr>` : ''}
<tr class="big"><td>총 할인 금액 (쿠폰 · 텀블러 제외)</td><td class="r">${won(c1 * 1000 + c2 * 2000)}</td></tr>
<tr class="ind"><td>쿠폰 1,000원 × ${c1}장</td><td class="r">${won(c1 * 1000)}</td></tr>
<tr class="ind"><td>쿠폰 2,000원 × ${c2}장</td><td class="r">${won(c2 * 2000)}</td></tr>
</table>
<div class="small mut" style="margin-top:6px">참고: 텀블러 할인 ${tumbN}잔 · ${won(tumbW)} (총 할인 금액에 넣지 않음)${vend.length ? ` · 자판기 계좌이체(현금 교환) ${vend.length}건 · ${won(vendW)} (총 결제 금액에서 제외)` : ''}</div></div>
<div class="small mut" style="margin-top:8px;text-align:right">출력 ${new Date().toLocaleString('ko-KR')}</div>
<script>window.addEventListener('load',()=>{if(!/noprint/.test(location.hash))setTimeout(()=>window.print(),400)})</script>
</body></html>`;
}
async function openReport(date, withDeleted) {
  toast('결제 내역서를 만드는 중…', 4000);
  let orders;
  try { const r = await apiGet('history', { date, full: '1' }); orders = normOrders(r.orders).sort((a, b) => a.no - b.no); }
  catch (e) { toast('불러오지 못했어요: ' + esc(e.message)); return; }
  const html = reportHtml(date, orders, !!withDeleted);
  let w = null; try { w = window.open('', '_blank'); } catch (e) { }
  if (w) { w.document.open(); w.document.write(html); w.document.close(); return; }
  // 새 창이 막힌 경우: 화면 안에서 보여 주고 인쇄
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 960;
  ov.innerHTML = `<div class="dialog" style="width:1100px;height:calc(var(--stage-h) - 40px);display:flex;flex-direction:column"><div class="row-btn" style="justify-content:space-between;margin-bottom:8px"><b class="h2">결제 내역서</b><span><button class="btn pri" data-r="print">PDF로 저장 / 인쇄</button> <button class="btn sec" data-r="close">닫기</button></span></div><iframe style="flex:1;border:1px solid #ddd;border-radius:10px;width:100%"></iframe></div>`;
  $('#stage').appendChild(ov);
  const fr = $('iframe', ov); fr.srcdoc = html.replace("if(!/noprint/.test(location.hash))", 'if(false)');
  ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'close') ov.remove(); else { try { fr.contentWindow.print(); } catch (er) { toast('이 화면에서는 인쇄가 막혀 있어요. 실제 프로그램 주소에서 해 주세요'); } } });
}
