// 시트에 연결되기 전이나 인터넷이 끊겼을 때 쓰는 기본 메뉴입니다. 실제 기준은 스프레드시트 '메뉴' 시트입니다.
const DEFAULT_MENU = [
{
"id": "C01",
"cat": "커피",
"name": "아메리카노",
"price": 1500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C02",
"cat": "커피",
"name": "카페라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C03",
"cat": "커피",
"name": "바닐라라떼",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C04",
"cat": "커피",
"name": "연유라떼",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C05",
"cat": "커피",
"name": "카페모카",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C06",
"cat": "커피",
"name": "화이트모카",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "C07",
"cat": "커피",
"name": "에스프레소 (2샷)",
"price": 1000,
"temp": "HOT_ONLY",
"shot": true,
"tumb": false,
"note": "텀블러 할인 제외"
},
{
"id": "D01",
"cat": "디카페인",
"name": "디카페인 아메리카노",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "D02",
"cat": "디카페인",
"name": "디카페인 카페라떼",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "D03",
"cat": "디카페인",
"name": "디카페인 바닐라라떼",
"price": 3000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "D04",
"cat": "디카페인",
"name": "디카페인 연유라떼",
"price": 3000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "D05",
"cat": "디카페인",
"name": "디카페인 카페모카",
"price": 3000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "D06",
"cat": "디카페인",
"name": "디카페인 화이트모카",
"price": 3000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L01",
"cat": "라떼",
"name": "초코라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L02",
"cat": "라떼",
"name": "딸기라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L03",
"cat": "라떼",
"name": "녹차라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L04",
"cat": "라떼",
"name": "홍차라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L05",
"cat": "라떼",
"name": "토피넛라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L06",
"cat": "라떼",
"name": "고구마라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L07",
"cat": "라떼",
"name": "흑임자라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "L08",
"cat": "라떼",
"name": "곡물라떼",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T01",
"cat": "티",
"name": "레몬차",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T02",
"cat": "티",
"name": "자몽차",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T03",
"cat": "티",
"name": "청귤차",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T04",
"cat": "티",
"name": "유자차",
"price": 2000,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T05",
"cat": "티",
"name": "캐모마일",
"price": 1500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T06",
"cat": "티",
"name": "페퍼민트",
"price": 1500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T07",
"cat": "티",
"name": "루이보스",
"price": 1500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T08",
"cat": "티",
"name": "히비스커스",
"price": 1500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "T09",
"cat": "티",
"name": "자몽 허니 블랙티",
"price": 2500,
"temp": "HOT_ICE",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "I01",
"cat": "아이스티",
"name": "복숭아 아이스티",
"price": 1500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "I02",
"cat": "아이스티",
"name": "레몬 아이스티",
"price": 1500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A01",
"cat": "에이드",
"name": "백향과 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A02",
"cat": "에이드",
"name": "애플망고 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A03",
"cat": "에이드",
"name": "레몬 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A04",
"cat": "에이드",
"name": "자몽 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A05",
"cat": "에이드",
"name": "청포도 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "A06",
"cat": "에이드",
"name": "청귤 에이드",
"price": 2500,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "S01",
"cat": "스페셜",
"name": "블루베리 요거트 스무디",
"price": 3000,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "S02",
"cat": "스페셜",
"name": "딸기 요거트 스무디",
"price": 3000,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "S03",
"cat": "스페셜",
"name": "초코 프라푸치노",
"price": 3000,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "S04",
"cat": "스페셜",
"name": "녹차 프라푸치노",
"price": 3000,
"temp": "ICE_ONLY",
"shot": true,
"tumb": true,
"note": ""
},
{
"id": "E01",
"cat": "디저트",
"name": "구운 계란",
"price": 500,
"temp": "NONE",
"shot": false,
"tumb": false,
"note": "1인당 2개 제한"
},
{
"id": "B01",
"cat": "디저트",
"name": "커피 콩 빵",
"price": 2000,
"temp": "NONE",
"shot": false,
"tumb": false,
"note": ""
},
{
"id": "VEND",
"cat": "기타",
"name": "자판기 계좌이체",
"price": 0,
"temp": "NONE",
"shot": false,
"tumb": false,
"note": "현금으로 교환해 드려요"
}
];
