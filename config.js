// ───────── 여기만 고치면 됩니다 ─────────
const CONFIG = {
  // Apps Script 웹앱 URL (배포 후 받은 주소). 비워 두면 '데모 모드'로 태블릿 한 대 안에서만 시험 동작합니다.
  API_URL: 'https://script.google.com/macros/s/AKfycbz3V4D0U64H8UwfW2c11Xk-IiMHwVrDrroSdo4E7C0t7jpXSTNdgjqbEBc6mpD4zfUN1Q/exec',
  // Code.gs 의 API_KEY 와 똑같이 맞춰 주세요.
  API_KEY: 'school-cafe',
  // 설정 화면 비밀번호 (로고 5초 길게 누르기 → 입력)
  ADMIN_PIN: '0814',

  ACCOUNT_BANK: '카카오뱅크',
  ACCOUNT_NO: '3333-36-9828870',
  QR_IMAGE: 'qr.png',          // 은행 앱에서 만든 QR 이미지를 같은 폴더에 qr.png 로 올려 주세요.

  SHOT_PRICE: 500,             // 샷 1개 가격
  TUMBLER_DISCOUNT: 500,       // 텀블러 1개 할인
  COUPONS: [1000, 2000],       // 쿠폰 종류

  VERSION: '1.0.0',            // 화면을 고칠 때마다 version.json 과 같이 올려 주세요.
};
