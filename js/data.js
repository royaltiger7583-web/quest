/* 게임의 모든 숫자와 이름. 밸런스를 고치려면 이 파일만 바꾸면 된다. */
(function (root) {
'use strict';
const D = {
  /* ---------- 퀘스트 ---------- */
  // exp 경험치(한 단계 오를 때마다 2배), gold 골드, hit 토벌 보스에게 주는 피해 배율, egg 펫 알 확률, mp 회복 마나
  diff: [
    { n: '사소함', exp: 5, gold: 4, hit: 0.6, egg: 0.03, mp: 2 },
    { n: '쉬움', exp: 10, gold: 7, hit: 0.8, egg: 0.05, mp: 3 },
    { n: '보통', exp: 20, gold: 12, hit: 1, egg: 0.08, mp: 4 },
    { n: '어려움', exp: 40, gold: 21, hit: 1.5, egg: 0.13, mp: 6 },
  ],
  mainBonus: 1.5,                       // 메인퀘스트: 경험치와 골드가 1.5배
  late: { sub: [2, 3, 5, 8], main: [3, 5, 8, 12] }, // 기한을 넘긴 퀘스트 하나가 하루에 깎는 HP. 능력치와 상관없이 고정
  bad: [2, 3, 5, 8],                    // 나쁜 습관을 한 번 할 때마다 줄어드는 HP. 습관을 적을 때 고른다

  /* ---------- 성장 ---------- */
  need: lv => 5 * Math.round((50 + 20 * (lv - 1) + 1.2 * (lv - 1) ** 2) / 5), // 다음 레벨까지 필요한 경험치 (5 단위)
  hp: con => 46 + 4 * con, mp: int => 30 + 3 * int, regen: int => 10 + int,
  atk: v => 6 + 1.6 * v,                // 공격력 (파워, 마법은 지력, 심판은 생명력)
  guard: con => 100 / (100 + 2 * con),  // 받는 피해 배율
  crit: luk => Math.min(0.6, 0.05 + 0.004 * luk), critX: 1.8,
  expUp: int => 0.01 * Math.max(0, int - 1), goldUp: luk => 0.01 * luk, dropUp: luk => 0.01 * luk,
  classLv: 10, skillLv: 11,
  gemEvery: 5, gemLv: 2, gemWeek: 2, gemStage: 3, gemLucky: 0.02, // 보석: 5레벨마다 2, 7일 연속 완벽한 하루 2, 지역 보스 3, 어려운 메인퀘스트 2%

  stats: { pow: { n: '파워', d: '보스와 몬스터에게 주는 데미지' }, con: { n: '생명력', d: '최대 HP, 몬스터에게 받는 피해 감소' }, int: { n: '지력', d: '최대 마나와 회복량, 경험치' }, luk: { n: '운', d: '크리티컬, 골드, 아이템 확률' } },
  classes: {
    warrior: { n: '전사', stat: 'pow', weapon: 'sword', d: '강한 한 방으로 밀어붙인다' },
    mage: { n: '마법사', stat: 'int', weapon: 'staff', d: '마법으로 싸우고 마나를 스스로 채운다' },
    rogue: { n: '도적', stat: 'luk', weapon: 'dagger', d: '급소를 노리고 골드와 아이템을 더 챙긴다' },
    cleric: { n: '사제', stat: 'con', weapon: 'mace', d: '잘 쓰러지지 않고 HP를 회복한다' },
  },
  /* ---------- 스킬: at 'battle' 전투, 'life' 평소, 'both' 둘 다 ---------- */
  skills: {
    smash: { c: 'warrior', n: '강타', lv: 11, mp: 10, cost: 200, at: 'battle', x: 2, tone: 'red', d: '무기에 힘을 실어 데미지 2배' },
    guard: { c: 'warrior', n: '방패 돌진', lv: 13, mp: 12, cost: 320, at: 'battle', x: 1.1, tone: 'steel', wall: [3, 0.5], d: '공격하고 3턴 동안 받는 피해 절반' },
    will: { c: 'warrior', n: '전투의 함성', lv: 15, mp: 18, cost: 480, at: 'life', will: 0, d: '오늘 밤 기한을 넘긴 퀘스트로 HP가 줄지 않는다', icon: 's_shout' },
    crush: { c: 'warrior', n: '대지 가르기', lv: 18, mp: 28, cost: 800, at: 'battle', x: 3.6, tone: 'red', big: true, d: '온 힘을 다한 일격, 데미지 3.6배' },
    fire: { c: 'mage', n: '화염구', lv: 11, mp: 10, cost: 200, at: 'battle', x: 2, by: 'int', tone: 'fire', shape: 'ball', d: '지력으로 불꽃을 날려 데미지 2배' },
    spring: { c: 'mage', n: '마나의 샘', lv: 13, mp: 0, cost: 320, at: 'life', mana: 0.5, daily: true, d: '하루 한 번, 최대 마나의 50% 회복' },
    ice: { c: 'mage', n: '얼음 감옥', lv: 15, mp: 16, cost: 480, at: 'battle', x: 1.4, by: 'int', tone: 'ice', shape: 'ice', stun: 2, d: '몬스터를 얼려 2턴 동안 공격하지 못하게 한다' },
    star: { c: 'mage', n: '별의 가르침', lv: 18, mp: 28, cost: 800, at: 'life', buff: ['exp', 3], d: '다음 퀘스트 3개의 경험치 2배' },
    stab: { c: 'rogue', n: '급소 찌르기', lv: 11, mp: 10, cost: 200, at: 'battle', x: 1.25, sure: true, tone: 'red', d: '반드시 크리티컬이 터진다' },
    steal: { c: 'rogue', n: '소매치기', lv: 13, mp: 12, cost: 320, at: 'battle', x: 1.2, rob: true, tone: 'steel', d: '공격하면서 골드를 훔친다' },
    fortune: { c: 'rogue', n: '행운의 손길', lv: 15, mp: 18, cost: 480, at: 'life', buff: ['gold', 3], d: '다음 퀘스트 3개의 골드와 알 확률 2배', icon: 'clover' },
    shade: { c: 'rogue', n: '그림자 연격', lv: 18, mp: 26, cost: 800, at: 'battle', x: 0.95, hits: 4, tone: 'dark', d: '네 번 연달아 벤다' },
    heal: { c: 'cleric', n: '치유의 빛', lv: 11, mp: 12, cost: 200, at: 'both', heal: 0.3, d: '최대 HP의 30% 회복' },
    judge: { c: 'cleric', n: '심판의 빛', lv: 13, mp: 12, cost: 320, at: 'battle', x: 2.1, by: 'con', tone: 'light', shape: 'pillar', d: '생명력으로 빛을 내려 데미지 2.1배' },
    shield: { c: 'cleric', n: '수호의 방패', lv: 15, mp: 15, cost: 480, at: 'battle', wall: [4, 0.3], d: '4턴 동안 받는 피해 70% 감소' },
    bless: { c: 'cleric', n: '대축복', lv: 18, mp: 30, cost: 800, at: 'life', heal: 0.7, will: 0.5, d: 'HP 70% 회복, 오늘 밤 받는 피해 절반' },
  },
  /* ---------- 장비: 살 때마다 +1 강화 ---------- */
  gear: {
    slots: { weapon: { n: '무기', base: 45, up: lv => 1 + Math.ceil(lv * 1.5) + 2 * Math.min(9, Math.floor(lv / 5)) }, head: { n: '머리', base: 35, up: lv => lv }, body: { n: '옷', base: 55, up: lv => Math.ceil(lv * 1.5) }, foot: { n: '신발', base: 35, up: lv => lv } },
    grow: 1.2,                          // 강화할 때마다 값이 1.2배
    regain: 3,                          // 잃은 장비를 되찾는 값 = 마지막 강화 값의 3배
    steady: [10, 18],                   // 무기는 열 번째 강화부터 한 번에 18골드씩만 비싸진다. 마지막 무기까지 갈 수 있게
    evo: 5,                             // 무기는 다섯 번 강화할 때마다 다음 무기로 진화하고, 강화 숫자는 처음부터 다시 센다. 진화할 때마다 능력치가 2 더 오른다
    weapon: { // 진화 순서대로 적은 이름과 능력치
      club: [['수련용 나무 봉', '푸른 수정 봉', '자수정 봉', '황금빛 수정 봉', '루비 심장 봉', '에메랄드 덩굴 봉', '산호 진주 봉', '무지개 수정 봉', '별똥별 봉', '정령왕의 봉'], 'pow'],
      sword: [['기사의 검', '은빛 기사검', '황금 사자검', '용사의 비취검', '홍염의 대검', '서리왕의 검', '뇌신의 검', '흑룡검', '별을 베는 검', '여명의 성검'], 'pow'],
      staff: [['별빛 지팡이', '달빛 지팡이', '황혼의 지팡이', '은하수 지팡이', '세계수의 지팡이', '불사조의 지팡이', '눈꽃 여왕의 지팡이', '용안의 지팡이', '시간의 지팡이', '천공의 지팡이'], 'int'],
      dagger: [['쌍둥이 단검', '은빛 송곳니', '황금 송곳니', '비취 그림자', '붉은 초승낫', '서리 깃털', '번개 발톱', '독사의 이빨', '흑요석 날개', '밤하늘의 쌍월'], 'luk'],
      mace: [['태양의 홀', '새벽의 홀', '노을의 홀', '영원한 태양', '장미 정원의 홀', '물빛 성배', '천둥의 종', '월식의 홀', '천사의 등불', '창세의 빛'], 'con'],
    },
    head: { pow: '투지의 뿔투구', con: '수호의 철모', int: '지혜의 고깔모자', luk: '행운의 깃털모자' },
    body: { pow: '투지의 갑옷', con: '수호의 중갑', int: '지혜의 로브', luk: '행운의 조끼' },
    foot: { pow: '투지의 각반', con: '수호의 강철화', int: '지혜의 덧신', luk: '행운의 날개신' },
  },
  /* ---------- 아이템 ---------- */
  items: {
    potion: { n: '체력 물약', d: 'HP 35% 회복', heal: 0.35 }, elixir: { n: '생명의 영약', d: 'HP를 모두 회복', heal: 1 },
    incub: { n: '부화기', d: '펫 알 하나를 부화시킨다' }, saddle: { n: '안장', d: '다 자란 펫 하나를 탈 수 있게 한다' },
    candle: { n: '집중의 양초', d: '다음 퀘스트 3개의 경험치 2배', buff: ['exp', 3] }, clover: { n: '행운의 동전', d: '다음 퀘스트 3개의 골드와 알 확률 2배', buff: ['gold', 3] },
    reset: { n: '전직의 책', d: '직업과 능력치 포인트를 다시 고른다' },
    jelly: { n: '말랑 젤리', food: 1 }, honey: { n: '꿀단지', food: 1 }, shroomf: { n: '버섯구이', food: 1 }, meat: { n: '통고기', food: 1 }, fish: { n: '싱싱한 생선', food: 1 }, fruit: { n: '산열매', food: 1 }, pepper: { n: '불고추', food: 1 }, candy: { n: '별사탕', food: 1 },
    egg_wind: { n: '햇살의 알', egg: ['rabbit', 'chick'] }, egg_shade: { n: '그늘의 알', egg: ['bear', 'deer'] }, egg_sand: { n: '모래의 알', egg: ['cat', 'turtle'] }, egg_frost: { n: '서리의 알', egg: ['penguin', 'wolf'] }, egg_ember: { n: '불씨의 알', egg: ['fox', 'tiger'] }, egg_star: { n: '별의 알', egg: ['rabbit', 'chick', 'bear', 'deer', 'cat', 'turtle', 'penguin', 'wolf', 'fox', 'tiger'] },
    pouch: { n: '금화 주머니' },
  },
  eggOdds: [['egg_wind', 28], ['egg_shade', 22], ['egg_sand', 18], ['egg_frost', 15], ['egg_ember', 11], ['egg_star', 6]],
  /* ---------- 펫: like 좋아하는 음식 ---------- */
  pets: {
    rabbit: { n: '토끼', like: 'fruit' }, chick: { n: '병아리', like: 'fruit' }, bear: { n: '곰', like: 'honey' }, deer: { n: '사슴', like: 'shroomf' }, cat: { n: '고양이', like: 'fish' }, turtle: { n: '거북', like: 'jelly' }, penguin: { n: '펭귄', like: 'fish' }, wolf: { n: '늑대', like: 'meat' }, fox: { n: '여우', like: 'honey' }, tiger: { n: '호랑이', like: 'meat' },
    sheep: { n: '구름양', like: 'fruit', gem: 10 }, unicorn: { n: '유니콘', like: 'candy', gem: 14 }, dragon: { n: '초록용', like: 'pepper', gem: 16 }, whale: { n: '별고래', like: 'candy', gem: 18 },
    nightfox: { n: '밤하늘여우', like: 'candy', raid: 'octo' }, goldturtle: { n: '황금거북', like: 'jelly', raid: 'dday' },
  },
  feed: [6, 12], grown: [35, 100],      // 먹이 하나에 자라는 양(보통, 좋아하는 음식), 성장기와 다 자람
  twin: 25,                             // 이미 있는 펫이 또 나오면 자라는 양

  /* ---------- 모험 ---------- */
  mon: { hp: s => 9 + 3.7 * s + 0.09 * s * s, atk: s => 2.1 + 0.66 * s, bossHp: 2.4, bossAtk: 1.3, big: 0.1, bigX: 1.5, pouch: s => 5 + 1.3 * s },
  regions: [
    { id: 'wind', n: '햇살 숲길', boss: 'kingjelly', mons: ['jelly', 'acorn', 'bee'] }, { id: 'shade', n: '버섯 그늘숲', boss: 'ent', mons: ['shroom', 'bat', 'wolf'] },
    { id: 'sand', n: '모래 유적', boss: 'golem', mons: ['cactus', 'scorp', 'pot'] }, { id: 'frost', n: '서리 협곡', boss: 'yeti', mons: ['hog', 'snow', 'owl'] },
    { id: 'ember', n: '잿불 화산', boss: 'dragon', mons: ['wisp', 'turtle', 'imp'] }, { id: 'star', n: '별빛 폐허', boss: 'watcher', mons: ['medusa', 'tome', 'knight'] },
  ],
  // hp, atk 배율, eva 회피, drop [아이템, 확률]
  mons: {
    jelly: { n: '젤리방울', hp: 1, atk: 0.9, drop: [['jelly', 0.5], ['pouch', 0.4], ['potion', 0.06], ['egg_wind', 0.03]] },
    acorn: { n: '도토리 병정', hp: 1.12, atk: 1, drop: [['fruit', 0.5], ['pouch', 0.45], ['egg_wind', 0.04]] },
    bee: { n: '먹보 벌', hp: 0.82, atk: 1.15, eva: 0.08, drop: [['honey', 0.55], ['pouch', 0.35], ['egg_wind', 0.03]] },
    shroom: { n: '심통버섯', hp: 1.15, atk: 0.9, drop: [['shroomf', 0.55], ['pouch', 0.4], ['egg_shade', 0.04]] },
    bat: { n: '눈박쥐', hp: 0.8, atk: 1.1, eva: 0.1, drop: [['fruit', 0.45], ['pouch', 0.45], ['egg_shade', 0.03]] },
    wolf: { n: '이끼늑대', hp: 1, atk: 1.15, drop: [['meat', 0.5], ['pouch', 0.4], ['potion', 0.06], ['egg_shade', 0.04]] },
    cactus: { n: '선인장 권투사', hp: 1.05, atk: 1.15, drop: [['fruit', 0.5], ['pouch', 0.45], ['egg_sand', 0.04]] },
    scorp: { n: '모래전갈', hp: 0.95, atk: 1.2, drop: [['meat', 0.45], ['pouch', 0.45], ['egg_sand', 0.04]] },
    pot: { n: '항아리 유령', hp: 1.05, atk: 0.95, eva: 0.08, drop: [['pouch', 0.8], ['jelly', 0.35], ['potion', 0.08], ['egg_sand', 0.03]] },
    hog: { n: '얼음가시', hp: 1.15, atk: 1, drop: [['fruit', 0.45], ['pouch', 0.45], ['egg_frost', 0.04]] },
    snow: { n: '눈사람 병정', hp: 1.2, atk: 0.95, drop: [['jelly', 0.4], ['pouch', 0.5], ['egg_frost', 0.04]] },
    owl: { n: '서리부엉이', hp: 0.85, atk: 1.15, eva: 0.1, drop: [['fish', 0.55], ['pouch', 0.4], ['egg_frost', 0.04]] },
    wisp: { n: '도깨비불', hp: 0.8, atk: 1.25, eva: 0.1, drop: [['pepper', 0.55], ['pouch', 0.4], ['egg_ember', 0.04]] },
    turtle: { n: '용암거북', hp: 1.35, atk: 0.9, drop: [['pepper', 0.45], ['pouch', 0.45], ['potion', 0.08], ['egg_ember', 0.04]] },
    imp: { n: '재투성이 도깨비', hp: 1.05, atk: 1.15, drop: [['meat', 0.45], ['pouch', 0.55], ['egg_ember', 0.05]] },
    medusa: { n: '별해파리', hp: 0.95, atk: 1.1, eva: 0.08, drop: [['candy', 0.5], ['pouch', 0.45], ['egg_star', 0.04]] },
    tome: { n: '이빨 마법서', hp: 0.95, atk: 1.2, drop: [['candy', 0.45], ['pouch', 0.45], ['candle', 0.06], ['egg_star', 0.04]] },
    knight: { n: '거울 기사', hp: 1.3, atk: 1, drop: [['pouch', 0.7], ['fish', 0.35], ['potion', 0.08], ['egg_star', 0.04]] },
    kingjelly: { n: '왕젤리', hp: 1, atk: 1, drop: [['pouch', 1], ['jelly', 1], ['potion', 0.6], ['egg_wind', 0.5]] },
    ent: { n: '고목 영감', hp: 1.08, atk: 1, drop: [['pouch', 1], ['shroomf', 1], ['potion', 0.6], ['egg_shade', 0.5]] },
    golem: { n: '모래 골렘', hp: 1.15, atk: 1, drop: [['pouch', 1], ['meat', 1], ['potion', 0.6], ['egg_sand', 0.5]] },
    yeti: { n: '서리 거인', hp: 1.12, atk: 1.05, drop: [['pouch', 1], ['fish', 1], ['potion', 0.6], ['egg_frost', 0.5]] },
    dragon: { n: '화산룡', hp: 1.12, atk: 1.12, drop: [['pouch', 1], ['pepper', 1], ['potion', 0.6], ['egg_ember', 0.5]] },
    watcher: { n: '밤의 파수꾼', hp: 1.18, atk: 1.12, drop: [['pouch', 1], ['candy', 1], ['potion', 0.6], ['egg_star', 0.5]] },
  },
  /* ---------- 토벌: 퀘스트를 완수할 때마다 보스를 때린다. hits 는 보통 퀘스트 몇 개쯤이면 쓰러지는지 ---------- */
  raids: {
    blanket: { n: '오분만', d: '“5분만 더”를 외치며 이불 밖으로 안 나오는 괴물', hits: 14, gold: 60, win: { gold: 120, gem: 2, egg: 1 } },
    snail: { n: '내일이', d: '모든 할 일을 내일 칸에 옮겨 적는 달팽이', hits: 26, gold: 150, win: { gold: 260, gem: 2, egg: 1 } },
    clutter: { n: '언젠가', d: '“언젠가 치우지” 하고 쌓아 둔 짐이 일어섰다', hits: 40, gold: 300, win: { gold: 480, gem: 3, egg: 2 } },
    octo: { n: '딴짓 문어', d: '여덟 다리로 여덟 가지 딴짓을 권한다', hits: 48, gem: 4, win: { gold: 600, gem: 3, pet: 'nightfox' } },
    dday: { n: '마감의 악마', d: '미룬 만큼 커지는 모래시계. D-0에 깨어난다', hits: 72, gem: 7, win: { gold: 1000, gem: 5, pet: 'goldturtle' } },
  },
  raidHurt: lv => 1 + 0.15 * lv,        // 기한 넘긴 퀘스트가 있으면 밤마다 토벌 보스도 때린다 (퀘스트 하나마다)

  /* ---------- 상점 ---------- */
  potionPrice: lv => 20 + 2 * lv,       // 골드 상점의 체력 물약, 하루에 1개
  goldShop: { incub: 110, candle: 90, clover: 90 },
  mounts: { sheep: 20, unicorn: 26, dragon: 30, whale: 34 },          // 탑승펫: 다 자란 채 안장까지 얹어서
  gemShop: { elixir: 1, food: 1, foodN: 3, saddle: 4, reset: 5 },
  avatars: { druid: { n: '숲의 드루이드', gem: 8 }, hunter: { n: '늑대 사냥꾼', gem: 8 }, pirate: { n: '해적 선장', gem: 9 }, hanbok: { n: '도포와 갓', gem: 10 }, shadow: { n: '그림자 닌자', gem: 10 }, moon: { n: '달빛 기사', gem: 12 } },
  bgs: { home: { n: '숲속 오두막' }, blossom: { n: '벚꽃 숲길', d: '꽃잎이 흩날려요', gem: 6 }, rain: { n: '비 오는 숲길', d: '빗줄기가 떨어져요', gem: 6 }, sea: { n: '노을 바다', d: '물결이 반짝여요', gem: 7 }, firefly: { n: '반딧불 숲', d: '반딧불이 떠다녀요', gem: 7 }, meteor: { n: '별똥별 밤', d: '별똥별이 떨어져요', gem: 8 }, aurora: { n: '오로라 설원', d: '오로라가 일렁여요', gem: 9 } },
};
root.D = D;
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
