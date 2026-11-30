'use strict';

/* =========================================================
   월넛 픽셀 서재 — local-first PWA
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const STORE_KEY = 'walnut-pixel-library-v1';
const MONTH_NAMES = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const IDEA_CATS = ['미리캔버스', '건강 공부', '영상제작', '기타'];

const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayStr = () => ymd(new Date());
const parseYmd = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const fmtDate = s => {
  const d = parseYmd(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* 픽셀 아이콘 (연필 · 삭제) */
const PENCIL_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="12" y="1" width="3" height="3" fill="#E8C48C"/>
  <rect x="11" y="2" width="2" height="2" fill="#C9A05E"/>
  <rect x="10" y="3" width="3" height="3" fill="currentColor"/>
  <rect x="8" y="5" width="3" height="3" fill="currentColor"/>
  <rect x="6" y="7" width="3" height="3" fill="currentColor"/>
  <rect x="4" y="9" width="3" height="3" fill="currentColor"/>
  <rect x="2" y="11" width="3" height="3" fill="#2B1D14"/>
</svg>`;
const CROSS_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="3" y="3" width="2" height="2" fill="currentColor"/>
  <rect x="5" y="5" width="2" height="2" fill="currentColor"/>
  <rect x="7" y="7" width="2" height="2" fill="currentColor"/>
  <rect x="9" y="9" width="2" height="2" fill="currentColor"/>
  <rect x="11" y="11" width="2" height="2" fill="currentColor"/>
  <rect x="11" y="3" width="2" height="2" fill="currentColor"/>
  <rect x="9" y="5" width="2" height="2" fill="currentColor"/>
  <rect x="5" y="9" width="2" height="2" fill="currentColor"/>
  <rect x="3" y="11" width="2" height="2" fill="currentColor"/>
</svg>`;

/* =========================================================
   상태
   ========================================================= */
/* 호르몬 주기 — 설정값만 두고 기록은 비워 둔다 (공개 저장소에 개인 기록을 넣지 않음) */
const defaultCycle = () => ({ cycleLength: 28, periodLength: 5, periods: [] });
function normalizeCycle(raw) {
  const base = defaultCycle();
  if (!raw || typeof raw !== 'object') return base;
  const cl = Math.round(Number(raw.cycleLength));
  const pl = Math.round(Number(raw.periodLength));
  base.cycleLength = isFinite(cl) ? Math.min(45, Math.max(20, cl)) : 28;
  base.periodLength = isFinite(pl) ? Math.min(10, Math.max(2, pl)) : 5;
  const dateOk = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (Array.isArray(raw.periods)) {
    base.periods = raw.periods
      .filter(p => p && dateOk(p.start))
      .map(p => ({
        id: typeof p.id === 'string' && p.id ? p.id : uid(),
        start: p.start,
        end: dateOk(p.end) ? p.end : null,
        note: typeof p.note === 'string' ? p.note : ''
      }))
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  return base;
}

/* 1:1 대화 — 메시지는 최근 100개만 남긴다 (lastSlotKey 로 2~3시간 슬롯 중복을 막는다) */
const CHAT_KEEP = 100;
const CHAT_ROLES = ['nudge', 'user', 'reply'];
const defaultChat = () => ({ messages: [], lastNudgeAt: 0, lastSlotKey: '', lastReply: '' });
function normalizeChat(raw) {
  const base = defaultChat();
  if (!raw || typeof raw !== 'object') return base;
  if (Array.isArray(raw.messages)) {
    base.messages = raw.messages
      .filter(m => m && typeof m.text === 'string' && m.text.trim())
      .map(m => ({
        id: typeof m.id === 'string' && m.id ? m.id : uid(),
        role: CHAT_ROLES.includes(m.role) ? m.role : 'reply',
        text: String(m.text).slice(0, 300),
        at: typeof m.at === 'string' && m.at ? m.at : new Date().toISOString(),
        tag: typeof m.tag === 'string' ? m.tag : ''
      }))
      .slice(-CHAT_KEEP);
  }
  base.lastNudgeAt = Number(raw.lastNudgeAt) || 0;
  base.lastSlotKey = typeof raw.lastSlotKey === 'string' ? raw.lastSlotKey : '';
  base.lastReply = typeof raw.lastReply === 'string' ? raw.lastReply : '';
  return base;
}

const emptyState = () => ({
  version: 1,
  seeded: true,
  updatedAt: null,
  todos: [],
  events: [],
  shopping: [],
  ideas: [],
  videos: [],
  meals: [],
  weights: [],
  menus: [],
  cycle: defaultCycle(),
  dietChat: defaultChat(),
  links: defaultLinks()
});

/* 바로가기 — 개인 주소는 저장하지 않고 일반 주소만 기본값으로 둡니다 */
const DEFAULT_LINKS = [
  { name: '네이버 블로그', url: 'https://blog.naver.com', icon: 'blog', glyph: '블' },
  { name: '워드프레스', url: 'https://wordpress.com', icon: 'wp', glyph: '워' },
  { name: '네이버 메일', url: 'https://mail.naver.com', icon: 'mail', glyph: '메' }
];
const defaultLinks = () => DEFAULT_LINKS.map(l => ({ id: uid(), name: l.name, url: l.url, icon: l.icon, glyph: l.glyph }));

function sampleState() {
  const now = new Date();
  const iso = (offset) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return ymd(d);
  };
  return {
    version: 1,
    seeded: true,
    updatedAt: new Date().toISOString(),
    links: defaultLinks(),
    meals: [],
    weights: [],
    menus: [],
    cycle: defaultCycle(),
    dietChat: defaultChat(),
    todos: [
      { id: uid(), text: '미리캔버스 요소 제출하기', done: false, star: true, createdAt: Date.now() },
      { id: uid(), text: '블로그 글 임시저장 마무리', done: false, star: false, createdAt: Date.now() },
      { id: uid(), text: '저녁 산책 20분', done: false, star: false, createdAt: Date.now() }
    ],
    events: [
      { id: uid(), date: iso(0), text: '미리캔버스 심사 결과 확인', done: false },
      { id: uid(), date: iso(1), text: '책상 스탠드 램프 정리', done: false },
      { id: uid(), date: iso(3), text: '주말 장보기', done: false }
    ],
    shopping: [
      { id: uid(), name: '지퍼백 (소분용)', qty: '1팩', cat: '생활', done: false, createdAt: Date.now() },
      { id: uid(), name: '색연필 리필심', qty: '2색', cat: '작업', done: false, createdAt: Date.now() }
    ],
    ideas: [
      {
        id: uid(), cat: '미리캔버스', title: '겨울 창가 손그림 요소',
        body: '눈 내리는 창가 + 월넛 책상 위 스탠드 조명. 인쇄용 최대 크기로, 템플릿 위에 얹기 좋은 꾸미기 요소로.',
        tags: ['겨울', '손그림', '꾸미기'], createdAt: Date.now(), updatedAt: Date.now()
      },
      {
        id: uid(), cat: '건강 공부', title: '포도당신생합성 정리',
        body: '간에서 젖산·글리세롤·아미노산로 포도당을 다시 만드는 경로. 저탄고지 맥락에서 어디까지가 확립된 사실인지 구분해서 정리해 두기.',
        tags: ['대사', '간'], createdAt: Date.now(), updatedAt: Date.now()
      },
      {
        id: uid(), cat: '영상제작', title: '릴스 첫 3초 훅',
        body: '손이 프레임에 들어오는 클로즈업으로 시작 → 결과물 컷. 자막은 한 줄만, 소리는 그대로 살리기.',
        tags: ['릴스', '인트로'], createdAt: Date.now(), updatedAt: Date.now()
      }
    ],
    videos: [
      {
        id: uid(), url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        title: 'Big Buck Bunny (색감 레퍼런스)', memo: '따뜻한 조명 톤 참고용으로 저장',
        tags: ['레퍼런스', '색감'], thumb: '', platform: 'youtube', createdAt: Date.now()
      },
      {
        id: uid(), url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
        title: '짧은 구성 참고 영상', memo: '15초 안에 끝나는 구성 아이디어',
        tags: ['구성'], thumb: '', platform: 'youtube', createdAt: Date.now() - 1000
      },
      {
        id: uid(), url: 'https://www.instagram.com/',
        title: '릴스 오프닝 훅 모음', memo: '첫 3초 클로즈업 → 결과 컷 순서 참고',
        tags: ['릴스', '인트로'], thumb: '', platform: 'instagram', createdAt: Date.now() - 2000
      },
      {
        id: uid(), url: 'https://ko.wikipedia.org/wiki/픽셀_아트',
        title: '픽셀 아트 읽을거리', memo: '도트 팔레트 고르는 법 정리해 둔 글',
        tags: ['도트', '공부'], thumb: '', platform: 'other', createdAt: Date.now() - 3000
      }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return sampleState();
    const parsed = JSON.parse(raw);
    const safe = emptyState();
    for (const k of ['todos', 'events', 'shopping', 'ideas', 'videos', 'meals', 'weights', 'menus', 'links']) {
      if (Array.isArray(parsed[k])) safe[k] = parsed[k];
    }
    safe.seeded = parsed.seeded !== false;
    safe.cycle = normalizeCycle(parsed.cycle);
    safe.dietChat = normalizeChat(parsed.dietChat);
    safe.updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;
    return safe;
  } catch (e) {
    console.warn('저장된 기록을 읽지 못했어요.', e);
    return sampleState();
  }
}

let state = loadState();

/* 이 기기에서 사용자가 직접 기록을 바꾼 적이 있는지.
   자동 잔소리(백그라운드 저장)는 새 기기의 첫 동기화를 막지 않도록 '직접 바꿈'으로 치지 않는다. */
let localTouch = (() => {
  try { return localStorage.getItem(STORE_KEY) !== null; } catch (e) { return false; }
})();

/* 저장할 때마다 updatedAt(ISO)을 남겨 로컬·원격 Gist 의 최신본을 비교한다.
   fromRemote: 동기화로 받아온 기록을 그대로 덮어쓸 때 (타임스탬프를 새로 찍지 않고 푸시도 하지 않음)
   auto: 자동으로 걸린 캐릭터 잔소리처럼 사용자가 만지지 않은 저장 */
function save(opts) {
  const fromRemote = !!(opts && opts.fromRemote);
  const auto = !!(opts && opts.auto);
  if (!fromRemote) state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn(e);
    showToast('저장 공간이 가득 찼어요. 썸네일을 줄이거나 백업 후 정리해 주세요.');
  }
  if (!fromRemote) {
    if (!auto) localTouch = true;
    syncDirty = true;
    schedulePush();
  }
}

/* =========================================================
   공용 UI
   ========================================================= */
let toastTimer = null;
function showToast(msg, action) {
  const el = $('#toast');
  el.textContent = msg;
  if (action && typeof action.fn === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-act';
    btn.textContent = action.label || '되돌리기';
    btn.addEventListener('click', () => {
      clearTimeout(toastTimer);
      el.classList.remove('show');
      action.fn();
    }, { once: true });
    el.appendChild(btn);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 4200 : 2400);
}

function setBadge(name, value) {
  $$(`[data-badge="${name}"]`).forEach(el => {
    el.textContent = value;
    el.classList.toggle('is-zero', value === 0);
  });
}

function updateBadges() {
  const openTodos = state.todos.filter(t => !t.done).length;
  const shops = state.shopping.filter(s => !s.done).length;
  const monthPrefix = todayStr().slice(0, 7);
  const monthEvents = state.events.filter(e => e.date && e.date.startsWith(monthPrefix)).length;
  setBadge('todo', openTodos);
  setBadge('shopping', shops);
  setBadge('ideas', state.ideas.length);
  setBadge('videos', state.videos.length);
  setBadge('calendar', monthEvents);
  setBadge('meals', state.meals.filter(m => m.date === todayStr()).length);
  const mealTabCount = $('#dietTabs [data-dtab="meal"] b');
  if (mealTabCount) mealTabCount.textContent = state.meals.filter(m => m.date === todayStr()).length;
  const weightTabCount = $('#dietTabs [data-dtab="weight"] b');
  if (weightTabCount) weightTabCount.textContent = state.weights.length;
  $$('#todoFilters .chip').forEach(chip => {
    const f = chip.dataset.filter;
    const n = f === 'all' ? state.todos.length : state.todos.filter(t => (f === 'done' ? t.done : !t.done)).length;
    const b = chip.querySelector('b');
    if (b) b.textContent = n;
  });
  $$('#ideaTabs .chip').forEach(chip => {
    const b = chip.querySelector('b');
    if (b) b.textContent = state.ideas.filter(i => i.cat === chip.dataset.cat).length;
  });
  $('#shopSummary').textContent = `${shops}개 남음 · 담은 것 ${state.shopping.length}개`;
  const tabTodoCount = $('#taskTabs [data-ttab="todo"] b');
  if (tabTodoCount) tabTodoCount.textContent = openTodos;
  const tabShopCount = $('#taskTabs [data-ttab="shopping"] b');
  if (tabShopCount) tabShopCount.textContent = shops;
  $('#storageInfo').textContent = `저장 ${(JSON.stringify(state).length / 1024).toFixed(1)}KB`;
}

/* =========================================================
   화면 전환
   ========================================================= */
let currentView = 'room';
let room = null; // 픽셀 방 렌더러 (아래에서 생성됨)

/* 장보기는 할 일 보드 안의 서브탭으로 열린다 (독은 6개) */
function openView(view, opts = {}) {
  let target = view;
  let tab = null;
  if (view === 'shopping') { target = 'todo'; tab = 'shopping'; }
  if (view === 'todo') { target = 'todo'; tab = opts.tab || 'todo'; }
  const panel = target === 'room' ? null : $(`#panel-${target}`);
  if (target !== 'room' && !panel) return;
  $$('.panel').forEach(p => { p.hidden = true; });
  currentView = target;
  $$('.dock-btn').forEach(b => b.classList.toggle('active', b.dataset.view === target));
  if (panel) {
    panel.hidden = false;
    const body = panel.querySelector('.panel-body');
    if (body) body.scrollTop = 0;
    if (target === 'todo') setTaskTab(tab || 'todo');
    if (target === 'calendar') renderCalendar();
    if (target === 'ideas') renderIdeas();
    if (target === 'videos') renderVideos();
    if (target === 'links') renderLinks();
    if (target === 'diet') renderDiet();
  }
  if (target === 'room') room.start(); else room.pause();
}

document.addEventListener('click', (e) => {
  const viewBtn = e.target.closest('[data-view]');
  if (viewBtn) {
    e.preventDefault();
    openView(viewBtn.dataset.view);
    return;
  }
  const closeBtn = e.target.closest('.close-panel');
  if (closeBtn) {
    openView('room');
    return;
  }
  const backdrop = e.target.closest('.modal');
  if (backdrop && !e.target.closest('[data-close-modal]') && e.target === backdrop) closeModal(backdrop);
  const closers = e.target.closest('[data-close-modal]');
  if (closers) closeModal(closers.closest('.modal'));
});

function openModal(el) { el.hidden = false; }
function closeModal(el) { if (el) el.hidden = true; }

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = $$('.modal').find(m => !m.hidden);
    if (modal) { closeModal(modal); return; }
    if (currentView !== 'room') openView('room');
  }
});

/* =========================================================
   iOS 가상 키보드 — 하단 독·보드가 입력창을 덮지 않게
   ---------------------------------------------------------
   아이폰에서 입력창을 누르면 키보드가 올라오고 가시 영역(visualViewport)이
   짧아진다. 그런데 100dvh 로 잡아 둔 .app 은 키보드 위로 밀려 올라와
   하단 독이 입력창 자리를 덮었다(2026-11-30 제보). 그래서
     · 키보드가 올라온 동안 body.kb-open → 독을 숨기고
     · 키보드가 덮는 높이(--kb-h)만큼 보드·모달을 키보드 위로 줄이고
     · 포커스된 입력창을 가시 영역 가운데로 스크롤한다.
   입력창 사이를 옮겨 다닐 때 독이 깜빡이지 않도록 닫기는 120ms 늦춘다.
   데스크톱·하드웨어 키보드처럼 실제 키보드가 안 올라오면 280ms 뒤 독을 되살린다.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const vv = window.visualViewport;
  const TEXT_TYPES = new Set(['text', 'search', 'url', 'email', 'number', 'password', 'tel', '']);
  let focusSeq = 0;
  let closeTimer = 0;
  let graceTimer = 0;
  let kbSeen = false;              // 이번 포커스에서 키보드가 실제로 올라온 적이 있는지
  let baselineH = window.innerHeight;

  /* 키보드를 부르는 입력창만 취급 (select·date·checkbox·file 은 키보드가 아님) */
  function isField(el) {
    if (!el || !el.tagName || el.disabled || el.readOnly) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    return TEXT_TYPES.has((el.getAttribute('type') || '').toLowerCase());
  }

  function viewport() {
    const height = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    return { height: Math.round(height), top: Math.round(top) };
  }

  /* 키보드가 덮는 높이 = 화면 높이 - 가시 영역(높이+위쪽 오프셋)
     안드로이드처럼 레이아웃 뷰포트가 같이 줄어드는 경우엔 0 이 된다. */
  function syncViewport() {
    const v = viewport();
    const overlap = Math.max(0, Math.round(window.innerHeight - (v.height + v.top)));
    root.style.setProperty('--kb-h', overlap + 'px');
    root.style.setProperty('--vvh', v.height + 'px');
    /* 입력창에 포커스가 없을 때의 화면 높이를 기준으로 잡아 둔다 (회전 대응) */
    if (!isField(document.activeElement)) baselineH = window.innerHeight;
    return overlap;
  }

  /* 키보드가 실제로 올라온 상태인가 — 가시 영역이 줄었거나(아이폰),
     레이아웃 뷰포트까지 함께 줄었을 때(안드로이드 resizes-content) */
  function keyboardUp() {
    const v = viewport();
    const overlap = Math.max(0, Math.round(window.innerHeight - (v.height + v.top)));
    return overlap > 0 || baselineH - window.innerHeight > 80;
  }

  function scrollParent(el) {
    let node = el.parentElement;
    while (node && node !== body) {
      const st = getComputedStyle(node);
      if (/(auto|scroll)/.test(st.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
      node = node.parentElement;
    }
    return null;
  }

  /* 입력창이 가시 영역 안에 없으면 감싸는 스크롤 영역을 움직여 가운데로 */
  function keepFieldVisible(el, smooth = true) {
    if (!el || !el.isConnected) return;
    const v = viewport();
    const pad = 10;
    const bandTop = v.top + pad;
    const bandBottom = v.top + v.height - pad;
    const rect = el.getBoundingClientRect();
    if (rect.top >= bandTop && rect.bottom <= bandBottom) return;

    const scroller = scrollParent(el);
    if (!scroller) {
      el.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
      return;
    }
    const sr = scroller.getBoundingClientRect();
    const visibleTop = Math.max(sr.top, bandTop);
    const visibleBottom = Math.min(sr.bottom, bandBottom);
    const room = visibleBottom - visibleTop;
    const delta = (rect.height >= room || rect.top < visibleTop)
      ? rect.top - visibleTop
      : (rect.top + rect.height / 2) - (visibleTop + room / 2);
    if (Math.abs(delta) < 2) return;
    scroller.scrollBy({ top: delta, behavior: smooth ? 'smooth' : 'auto' });
  }

  /* 키보드 애니메이션(약 120ms → 320ms → 520ms)에 맞춰 몇 번 더 맞춘다 */
  function settle(el) {
    const my = ++focusSeq;
    [120, 320, 520].forEach((ms) => setTimeout(() => {
      if (my !== focusSeq) return;
      syncViewport();
      keepFieldVisible(el);
    }, ms));
  }

  function openKeyboard(el) {
    clearTimeout(closeTimer);
    clearTimeout(graceTimer);
    closeTimer = 0;
    const pinned = pinnedLog();
    body.classList.add('kb-open');
    syncViewport();
    kbSeen = keyboardUp();
    settle(el);
    repin(pinned);
    /* 실제 키보드가 끝내 안 올라오는 환경(데스크톱·하드웨어 키보드)이면 독을 되살린다 */
    graceTimer = setTimeout(() => {
      if (!kbSeen && isField(document.activeElement)) closeKeyboard();
    }, 280);
  }

  function closeKeyboard() {
    focusSeq += 1;
    clearTimeout(closeTimer);
    clearTimeout(graceTimer);
    kbSeen = false;
    const pinned = pinnedLog();
    body.classList.remove('kb-open');
    syncViewport();
    repin(pinned);
  }

  /* 키보드 여닫기로 보드 높이가 바뀌면 대화 로그가 마지막 말풍선에서 떨어진다.
     바닥을 보고 있던 경우에만 다시 맨 아래로 붙인다. */
  function pinnedLog() {
    const log = document.getElementById('chatLog');
    if (!log) return null;
    return log.scrollHeight - log.scrollTop - log.clientHeight < 24 ? log : null;
  }

  function repin(log) {
    if (!log || !log.isConnected) return;
    [0, 140, 360].forEach((ms) => setTimeout(() => {
      if (log.isConnected) log.scrollTop = log.scrollHeight;
    }, ms));
  }

  document.addEventListener('focusin', (e) => {
    if (isField(e.target)) openKeyboard(e.target);
  });

  document.addEventListener('focusout', (e) => {
    if (!isField(e.target)) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (isField(document.activeElement)) return; // 다음 입력창으로 옮긴 경우
      closeKeyboard();
    }, 120);
  });

  function onViewportChange() {
    syncViewport();
    const el = document.activeElement;
    if (!isField(el)) return;
    const open = body.classList.contains('kb-open');
    const up = keyboardUp();
    if (up) kbSeen = true;                                  // 키보드가 늦게 올라와도 다시 켠다
    if (up && !open) {
      clearTimeout(graceTimer);
      body.classList.add('kb-open');
      keepFieldVisible(el, false);
    } else if (!up && open && kbSeen) {
      closeKeyboard();                                      // 키보드가 내려감 → 독 복귀
    } else if (up && open) {
      keepFieldVisible(el, false);
    }
  }

  if (vv) {
    vv.addEventListener('resize', onViewportChange);
    vv.addEventListener('scroll', onViewportChange);
  }
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', () => setTimeout(onViewportChange, 250));

  syncViewport();
})();

/* =========================================================
   1. 해야 할 일 + 장보기 (한 보드, 두 서브탭)
   ========================================================= */
let todoFilter = 'all';
let taskTab = 'todo';

function setTaskTab(tab) {
  taskTab = tab === 'shopping' ? 'shopping' : 'todo';
  $$('#taskTabs .chip').forEach(c => {
    const on = c.dataset.ttab === taskTab;
    c.classList.toggle('active', on);
    c.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $('#todoPane').hidden = taskTab !== 'todo';
  $('#shopPane').hidden = taskTab !== 'shopping';
  const body = $('#panel-todo .panel-body');
  if (body) body.scrollTop = 0;
  if (taskTab === 'todo') renderTodos(); else renderShopping();
}

$('#taskTabs').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  setTaskTab(chip.dataset.ttab);
});

function renderTodos() {
  const list = $('#todoList');
  const items = state.todos
    .filter(t => todoFilter === 'all' ? true : todoFilter === 'done' ? t.done : !t.done)
    .sort((a, b) => (Number(a.done) - Number(b.done)) || (Number(b.star) - Number(a.star)) || (a.createdAt - b.createdAt));

  list.innerHTML = items.map(t => `
    <li class="todo-item${t.done ? ' done' : ''}" data-id="${t.id}">
      <button class="check${t.done ? ' on' : ''}" data-act="toggle" aria-label="${t.done ? '완료 취소' : '완료 체크'}" aria-pressed="${t.done}">✓</button>
      <span class="txt">${esc(t.text)}</span>
      <button class="star${t.star ? ' on' : ''}" data-act="star" aria-label="중요 표시" aria-pressed="${!!t.star}">${t.star ? '★' : '☆'}</button>
      <button class="del" data-act="del" aria-label="삭제">✕</button>
    </li>`).join('');

  $('#todoEmpty').hidden = items.length > 0;
  if (items.length === 0) {
    $('#todoEmpty').textContent = state.todos.length === 0
      ? '아직 적어 둔 게 없어요. 오늘 할 일 하나만 적어 볼까요?'
      : '이 필터에는 항목이 없어요.';
  }
  updateBadges();
}

$('#todoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#todoInput');
  const text = input.value.trim();
  if (!text) return;
  state.todos.push({ id: uid(), text, done: false, star: false, createdAt: Date.now() });
  input.value = '';
  save();
  renderTodos();
  renderNote();
  showToast('할 일을 적어 두었어요');
});

$('#todoList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.todo-item').dataset.id;
  const item = state.todos.find(t => t.id === id);
  if (!item) return;
  const act = btn.dataset.act;
  if (act === 'toggle') item.done = !item.done;
  if (act === 'star') item.star = !item.star;
  if (act === 'del') state.todos = state.todos.filter(t => t.id !== id);
  save();
  renderTodos();
  renderNote();
});

$('#todoFilters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  todoFilter = chip.dataset.filter;
  $$('#todoFilters .chip').forEach(c => c.classList.toggle('active', c === chip));
  renderTodos();
});

/* =========================================================
   2. 일정 달력
   ========================================================= */
const now0 = new Date();
let calCursor = { y: now0.getFullYear(), m: now0.getMonth() };
let selectedDate = todayStr();

function eventsOn(dateStr) {
  return state.events.filter(e => e.date === dateStr);
}

function renderCalendar() {
  const { y, m } = calCursor;
  $('#calTitle').textContent = `${y}년 ${MONTH_NAMES[m]}`;

  const first = new Date(y, m, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();
  const cells = [];
  const total = Math.ceil((startDow + daysInMonth) / 7) * 7;

  for (let i = 0; i < total; i++) {
    let dNum, dateObj, other = false;
    if (i < startDow) {
      dNum = prevDays - startDow + 1 + i;
      dateObj = new Date(y, m - 1, dNum);
      other = true;
    } else if (i >= startDow + daysInMonth) {
      dNum = i - (startDow + daysInMonth) + 1;
      dateObj = new Date(y, m + 1, dNum);
      other = true;
    } else {
      dNum = i - startDow + 1;
      dateObj = new Date(y, m, dNum);
    }
    const ds = ymd(dateObj);
    const has = eventsOn(ds).length > 0;
    const isToday = ds === todayStr();
    const isSel = ds === selectedDate;
    cells.push(`<button class="cal-cell${other ? ' other' : ''}${has ? ' has' : ''}${isToday ? ' today' : ''}${isSel ? ' sel' : ''}"
      role="gridcell" data-date="${ds}" aria-label="${dateObj.getMonth() + 1}월 ${dNum}일${has ? ', 일정 있음' : ''}"
      aria-selected="${isSel}"><span class="num">${dNum}</span></button>`);
  }
  $('#calGrid').innerHTML = cells.join('');

  const list = $('#calEvents');
  const dayEvents = eventsOn(selectedDate);
  $('#calDayTitle').textContent = `${fmtDate(selectedDate)} 일정`;
  list.innerHTML = dayEvents.map(ev => `
    <li class="event-item${ev.done ? ' done' : ''}" data-id="${ev.id}">
      <button class="check${ev.done ? ' on' : ''}" data-act="toggle" aria-label="완료 체크">✓</button>
      <span class="txt">${esc(ev.text)}</span>
      <button class="del" data-act="del" aria-label="삭제">✕</button>
    </li>`).join('');
  $('#calEmpty').hidden = dayEvents.length > 0;
  $('#eventInput').placeholder = `${fmtDate(selectedDate)}에 일정 적기`;
  updateBadges();
}

$('#calPrev').addEventListener('click', () => {
  calCursor.m -= 1;
  if (calCursor.m < 0) { calCursor.m = 11; calCursor.y -= 1; }
  renderCalendar();
});
$('#calNext').addEventListener('click', () => {
  calCursor.m += 1;
  if (calCursor.m > 11) { calCursor.m = 0; calCursor.y += 1; }
  renderCalendar();
});
$('#calToday').addEventListener('click', () => {
  const t = new Date();
  calCursor = { y: t.getFullYear(), m: t.getMonth() };
  selectedDate = todayStr();
  renderCalendar();
});

$('#calGrid').addEventListener('click', (e) => {
  const cell = e.target.closest('.cal-cell');
  if (!cell) return;
  const ds = cell.dataset.date;
  const d = parseYmd(ds);
  selectedDate = ds;
  if (d.getMonth() !== calCursor.m || d.getFullYear() !== calCursor.y) {
    calCursor = { y: d.getFullYear(), m: d.getMonth() };
  }
  renderCalendar();
});

$('#calEvents').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.event-item').dataset.id;
  const item = state.events.find(ev => ev.id === id);
  if (!item) return;
  if (btn.dataset.act === 'toggle') item.done = !item.done;
  if (btn.dataset.act === 'del') state.events = state.events.filter(ev => ev.id !== id);
  save();
  renderCalendar();
  renderNote();
});

$('#eventForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#eventInput');
  const text = input.value.trim();
  if (!text) return;
  state.events.push({ id: uid(), date: selectedDate, text, done: false });
  input.value = '';
  save();
  renderCalendar();
  renderNote();
  showToast(`${fmtDate(selectedDate)}에 일정을 적었어요`);
});

/* =========================================================
   3. 사야 할 것
   ========================================================= */
function renderShopping() {
  const order = { '생활': 0, '작업': 1, '기타': 2 };
  const items = [...state.shopping].sort((a, b) =>
    (Number(a.done) - Number(b.done)) || ((order[a.cat] ?? 3) - (order[b.cat] ?? 3)) || (a.createdAt - b.createdAt));

  $('#shopList').innerHTML = items.map(s => `
    <li class="shop-item${s.done ? ' done' : ''}" data-id="${s.id}">
      <button class="check${s.done ? ' on' : ''}" data-act="toggle" aria-label="구매 완료">✓</button>
      <span class="name">${esc(s.name)}</span>
      ${s.qty ? `<span class="qty">${esc(s.qty)}</span>` : ''}
      <span class="cat-badge ${esc(s.cat)}">${esc(s.cat)}</span>
      <button class="del" data-act="del" aria-label="삭제">✕</button>
    </li>`).join('');
  $('#shopEmpty').hidden = items.length > 0;
  updateBadges();
}

$('#shopForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#shopName').value.trim();
  if (!name) return;
  state.shopping.push({
    id: uid(), name,
    qty: $('#shopQty').value.trim(),
    cat: $('#shopCat').value,
    done: false, createdAt: Date.now()
  });
  $('#shopName').value = '';
  $('#shopQty').value = '';
  save();
  renderShopping();
  showToast('바구니에 담아 두었어요');
});

$('#shopList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.shop-item').dataset.id;
  const item = state.shopping.find(s => s.id === id);
  if (!item) return;
  if (btn.dataset.act === 'toggle') item.done = !item.done;
  if (btn.dataset.act === 'del') state.shopping = state.shopping.filter(s => s.id !== id);
  save();
  renderShopping();
});

$('#shopClearDone').addEventListener('click', () => {
  const doneCount = state.shopping.filter(s => s.done).length;
  if (!doneCount) { showToast('비울 완료 항목이 없어요'); return; }
  state.shopping = state.shopping.filter(s => !s.done);
  save();
  renderShopping();
  showToast(`완료한 ${doneCount}개를 비웠어요`);
});

/* =========================================================
   4. 아이디어 저장함
   ========================================================= */
let ideaCat = IDEA_CATS[0];
let ideaQuery = '';
let editingIdeaId = null;

function ideaMatches(idea, q) {
  if (!q) return true;
  const hay = `${idea.title} ${idea.body} ${(idea.tags || []).join(' ')}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

function renderIdeas() {
  const items = state.ideas
    .filter(i => i.cat === ideaCat && ideaMatches(i, ideaQuery))
    .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

  $('#ideaGrid').innerHTML = items.map(i => `
    <article class="idea-card" data-id="${i.id}">
      <div class="idea-top">
        <h3>${esc(i.title)}</h3>
        <span class="idea-cat">${esc(i.cat)}</span>
      </div>
      ${i.body ? `<p class="body">${esc(i.body)}</p>` : ''}
      ${(i.tags && i.tags.length) ? `<div class="tags">${i.tags.map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="idea-actions">
        <button type="button" class="icon-mini" data-act="edit" aria-label="아이디어 고치기">${PENCIL_SVG}</button>
        <button type="button" class="icon-mini" data-act="del" aria-label="아이디어 삭제">${CROSS_SVG}</button>
      </div>
      <div class="idea-date">${new Date(i.updatedAt || i.createdAt).getMonth() + 1}월 ${new Date(i.updatedAt || i.createdAt).getDate()}일 기록</div>
    </article>`).join('');

  pagesEmpty();
  $$('#ideaTabs .chip').forEach(c => c.classList.toggle('active', c.dataset.cat === ideaCat));
  updateBadges();
}

function pagesEmpty() {
  const has = $('#ideaGrid').children.length > 0;
  $('#ideasEmpty').hidden = has;
  if (!has) {
    $('#ideasEmpty').textContent = ideaQuery
      ? `'${ideaQuery}' 검색 결과가 없어요.`
      : '이 칸은 아직 비어 있어요. 떠오른 생각을 붙여 두세요.';
  }
}

$('#ideaTabs').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  ideaCat = chip.dataset.cat;
  renderIdeas();
});

$('#ideaSearch').addEventListener('input', (e) => {
  ideaQuery = e.target.value.trim();
  renderIdeas();
});

function openIdeaEditor(idea) {
  editingIdeaId = idea ? idea.id : null;
  $('#ideaModalTitle').textContent = idea ? '아이디어 고치기' : '아이디어 적기';
  $('#ideaCat').value = idea ? idea.cat : ideaCat;
  $('#ideaTitle').value = idea ? idea.title : '';
  $('#ideaBody').value = idea ? (idea.body || '') : '';
  $('#ideaTags').value = idea ? (idea.tags || []).join(', ') : '';
  openModal($('#ideaModal'));
  setTimeout(() => $('#ideaTitle').focus(), 40);
}

$('#ideaAddBtn').addEventListener('click', () => openIdeaEditor(null));

$('#ideaGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.idea-card').dataset.id;
  const idea = state.ideas.find(i => i.id === id);
  if (!idea) return;
  if (btn.dataset.act === 'edit') openIdeaEditor(idea);
  if (btn.dataset.act === 'del') {
    state.ideas = state.ideas.filter(i => i.id !== id);
    save();
    renderIdeas();
    showToast('아이디어를 지웠어요');
  }
});

$('#ideaForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#ideaTitle').value.trim();
  if (!title) return;
  const payload = {
    cat: $('#ideaCat').value,
    title,
    body: $('#ideaBody').value.trim(),
    tags: $('#ideaTags').value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean),
    updatedAt: Date.now()
  };
  if (editingIdeaId) {
    const idea = state.ideas.find(i => i.id === editingIdeaId);
    if (idea) Object.assign(idea, payload);
  } else {
    state.ideas.push(Object.assign({ id: uid(), createdAt: Date.now() }, payload));
  }
  ideaCat = payload.cat;
  save();
  closeModal($('#ideaModal'));
  renderIdeas();
  showToast(editingIdeaId ? '아이디어를 고쳤어요' : '아이디어를 붙여 두었어요');
  editingIdeaId = null;
});

/* =========================================================
   5. 영상 아이디어 링크 피드
   ========================================================= */
let videoFilter = 'all';
let editingVideoId = null;
let pendingThumb = '';
let editingThumb = '';

function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const m = u.pathname.match(/\/(shorts|embed|live|v)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch (e) { /* invalid URL */ }
  return null;
}

function detectPlatform(url) {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return 'other'; }
  if (youtubeId(url) || host.includes('youtube')) return 'youtube';
  if (host.includes('instagram')) return 'instagram';
  return 'other';
}

function platformLabel(p) {
  return p === 'youtube' ? 'YouTube' : p === 'instagram' ? 'Instagram' : 'LINK';
}

function thumbFor(video) {
  if (video.thumb) return video.thumb;
  const yid = youtubeId(video.url);
  if (yid) return `https://img.youtube.com/vi/${yid}/hqdefault.jpg`;
  return '';
}

function normalizeUrl(raw) {
  const s = raw.trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
}

function renderVideos() {
  const items = [...state.videos]
    .filter(v => {
      if (videoFilter === 'all') return true;
      const p = v.platform || detectPlatform(v.url);
      if (videoFilter === 'other') return p !== 'youtube' && p !== 'instagram';
      return p === videoFilter;
    })
    .sort((a, b) => b.createdAt - a.createdAt);

  $('#videoFeed').innerHTML = items.map(v => {
    const plat = v.platform || detectPlatform(v.url);
    const thumb = thumbFor(v);
    return `
    <article class="video-card" data-id="${v.id}" tabindex="0" role="link" aria-label="${esc(v.title || hostOf(v.url))} 링크 열기">
      <div class="video-thumb">
        <div class="ph">${plat === 'youtube' ? '▶' : plat === 'instagram' ? '◎' : '▤'}</div>
        ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <span class="plat-badge ${plat}">${platformLabel(plat)}</span>
        <span class="play-dot">▶</span>
      </div>
      <div class="video-body">
        <h3>${esc(v.title || hostOf(v.url) || '링크')}</h3>
        ${v.memo ? `<p class="memo">${esc(v.memo)}</p>` : ''}
        ${(v.tags && v.tags.length) ? `<div class="tags">${v.tags.map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('')}</div>` : ''}
        <span class="host">${esc(hostOf(v.url))}</span>
        <div class="video-actions">
          <button type="button" class="icon-mini" data-act="edit" aria-label="링크 고치기">${PENCIL_SVG}</button>
          <button type="button" class="icon-mini" data-act="del" aria-label="링크 삭제">${CROSS_SVG}</button>
        </div>
      </div>
    </article>`;
  }).join('');

  $('#videosEmpty').hidden = items.length > 0;
  $('#videoCount').textContent = `${items.length}개`;
  updateBadges();

  // 썸네일이 없거나 깨지면 픽셀 플레이스홀더가 보이도록
  $$('#videoFeed img').forEach(img => {
    img.addEventListener('error', () => img.remove(), { once: true });
  });
}

$('#videoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const url = normalizeUrl($('#videoUrl').value);
  if (!url) return;
  const plat = detectPlatform(url);
  const customThumbUrl = normalizeUrl($('#videoThumbUrl').value.trim());
  state.videos.push({
    id: uid(),
    url,
    title: $('#videoTitle').value.trim(),
    memo: $('#videoMemo').value.trim(),
    tags: $('#videoTags').value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean),
    thumb: pendingThumb || (/^https?:\/\//i.test(customThumbUrl) ? customThumbUrl : ''),
    platform: plat,
    createdAt: Date.now()
  });
  $('#videoForm').reset();
  pendingThumb = '';
  $('#videoAutoThumb').hidden = true;
  $('#videoAutoThumb').textContent = '';
  save();
  renderVideos();
  showToast(plat === 'youtube' ? '유튜브 링크를 담았어요 — 썸네일이 자동으로 붙었어요' : '링크를 담았어요');
});

function updateThumbPreview() {
  const box = $('#videoAutoThumb');
  const yid = youtubeId($('#videoUrl').value);
  const custom = pendingThumb || normalizeUrl($('#videoThumbUrl').value.trim());
  let src = '';
  let label = '';
  if (custom) {
    src = custom;
    label = pendingThumb ? '올린 이미지가 카드 썸네일로 붙어요' : '이 이미지가 카드 썸네일로 붙어요';
  } else if (yid) {
    src = `https://img.youtube.com/vi/${yid}/mqdefault.jpg`;
    label = '유튜브 썸네일이 자동으로 붙어요';
  }
  if (!src) {
    box.hidden = true;
    box.textContent = '';
    return;
  }
  box.hidden = false;
  box.innerHTML = `<img src="${esc(src)}" alt="썸네일 미리보기"> ${esc(label)}`;
  const img = box.querySelector('img');
  if (img) img.addEventListener('error', () => { box.hidden = true; }, { once: true });
}

$('#videoUrl').addEventListener('input', updateThumbPreview);
$('#videoThumbUrl').addEventListener('input', () => { pendingThumb = ''; updateThumbPreview(); });

$('#videoThumbFile').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    pendingThumb = await compressImage(file, 640, 0.72);
    updateThumbPreview();
    showToast('썸네일 이미지를 준비했어요');
  } catch (err) {
    console.warn(err);
    showToast('이미지를 읽지 못했어요');
  }
  e.target.value = '';
});

$('#videoFilters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  videoFilter = chip.dataset.plat;
  $$('#videoFilters .chip').forEach(c => c.classList.toggle('active', c === chip));
  renderVideos();
});

$('#videoFeed').addEventListener('click', (e) => {
  const actEl = e.target.closest('button[data-act]');
  const card = e.target.closest('.video-card');
  if (!card) return;
  const video = state.videos.find(v => v.id === card.dataset.id);
  if (!video) return;

  if (actEl) {
    e.stopPropagation();
    const act = actEl.dataset.act;
    if (act === 'del') {
      state.videos = state.videos.filter(v => v.id !== video.id);
      save();
      renderVideos();
      showToast('링크를 지웠어요');
    } else if (act === 'edit') {
      editingVideoId = video.id;
      $('#editUrl').value = video.url;
      $('#editTitle').value = video.title || '';
      $('#editMemo').value = video.memo || '';
      $('#editTags').value = (video.tags || []).join(', ');
      editingThumb = video.thumb && video.thumb.startsWith('data:') ? video.thumb : '';
      $('#editThumb').value = video.thumb && !video.thumb.startsWith('data:') ? video.thumb : '';
      openModal($('#videoModal'));
    }
    return;
  }
  window.open(video.url, '_blank', 'noopener');
});

$('#videoFeed').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const actEl = e.target.closest('button[data-act]');
  if (actEl) { e.preventDefault(); actEl.click(); return; }
  const card = e.target.closest('.video-card');
  if (card && e.target === card) {
    e.preventDefault();
    const video = state.videos.find(v => v.id === card.dataset.id);
    if (video) window.open(video.url, '_blank', 'noopener');
  }
});

$('#editThumb').addEventListener('input', () => { editingThumb = ''; });

$('#editThumbFile').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    editingThumb = await compressImage(file, 640, 0.72);
    showToast('새 썸네일을 준비했어요 — 저장을 눌러 주세요');
  } catch (err) {
    console.warn(err);
    showToast('이미지를 읽지 못했어요');
  }
  e.target.value = '';
});

$('#videoEditForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const video = state.videos.find(v => v.id === editingVideoId);
  if (!video) { closeModal($('#videoModal')); return; }
  video.url = normalizeUrl($('#editUrl').value);
  video.title = $('#editTitle').value.trim();
  video.memo = $('#editMemo').value.trim();
  video.tags = $('#editTags').value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
  const t = $('#editThumb').value.trim();
  video.thumb = editingThumb || (t ? normalizeUrl(t) : '');
  video.platform = detectPlatform(video.url);
  save();
  closeModal($('#videoModal'));
  renderVideos();
  showToast('링크를 고쳤어요');
});

/* 썸네일 이미지 파일 → DataURL 압축 */
function compressImage(file, maxW = 640, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const c = cv.getContext('2d');
        c.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* =========================================================
   6. 바로가기 (블로그 · 워드프레스 · 메일)
   ========================================================= */
let editingLinkId = null;

function renderLinks() {
  const list = $('#linkList');
  list.innerHTML = state.links.map(l => {
    const host = hostOf(l.url) || l.url;
    return `
    <li class="link-item" data-id="${l.id}">
      <span class="link-icon ${esc(l.icon || 'other')}" aria-hidden="true">${esc(l.glyph || (l.name || '?').trim().slice(0, 1))}</span>
      <span class="link-text">
        <b>${esc(l.name)}</b>
        <span class="link-host">${esc(host)}</span>
      </span>
      <span class="link-actions">
        <button type="button" class="pix-btn accent tiny" data-act="open" aria-label="${esc(l.name)} 열기">열기</button>
        <button type="button" class="icon-mini" data-act="edit" aria-label="${esc(l.name)} 주소 수정">${PENCIL_SVG}</button>
      </span>
    </li>`;
  }).join('');
}

$('#linkList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.link-item').dataset.id;
  const link = state.links.find(l => l.id === id);
  if (!link) return;
  if (btn.dataset.act === 'open') {
    window.open(link.url, '_blank', 'noopener');
  } else if (btn.dataset.act === 'edit') {
    editingLinkId = id;
    $('#linkName').value = link.name || '';
    $('#linkUrl').value = link.url || '';
    openModal($('#linkModal'));
    setTimeout(() => $('#linkName').focus(), 40);
  }
});

$('#linkForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const link = state.links.find(l => l.id === editingLinkId);
  if (!link) { closeModal($('#linkModal')); return; }
  const name = $('#linkName').value.trim();
  const url = normalizeUrl($('#linkUrl').value);
  if (!name || !url) return;
  link.name = name;
  link.url = url;
  save();
  closeModal($('#linkModal'));
  renderLinks();
  showToast('SNS 주소를 고쳤어요');
  editingLinkId = null;
});

/* =========================================================
   7. 식단 · 체중
   ========================================================= */
const MEAL_SLOTS = ['아침', '점심', '저녁', '간식'];
const MEAL_TAG_NAMES = ['키토', '저탄', '일반', '외식', '단식'];
const MENU_CATS = ['소고기', '돼지고기', '닭고기', '해산물', '국물', '달걀·치즈', '곁들임'];

/* 육식 위주 저탄고지 기본 메뉴 — 탄수화물·곡물·당류 위주 메뉴는 넣지 않습니다 */
const KETO_MENUS = [
  { name: '라구소스 (면 없이 치즈 얹어)', cat: '소고기' },
  { name: '소고기 등심 스테이크', cat: '소고기' },
  { name: '소고기 차돌박이 구이', cat: '소고기' },
  { name: '삼겹살 구이', cat: '돼지고기' },
  { name: '목살 소금구이', cat: '돼지고기' },
  { name: '돼지 수육 (보쌈)', cat: '돼지고기' },
  { name: '닭다리살 소금구이', cat: '닭고기' },
  { name: '닭봉 오븐구이', cat: '닭고기' },
  { name: '버터 새우구이', cat: '해산물' },
  { name: '연어 스테이크', cat: '해산물' },
  { name: '고등어·삼치 구이', cat: '해산물' },
  { name: '진한 곰탕 (밥 빼고)', cat: '국물' },
  { name: '설렁탕 (고기·파 많이)', cat: '국물' },
  { name: '갈비탕 (당면 빼고)', cat: '국물' },
  { name: '육개장 (당면 빼고)', cat: '국물' },
  { name: '버터 에그스크램블', cat: '달걀·치즈' },
  { name: '치즈 오믈렛', cat: '달걀·치즈' },
  { name: '베이컨 + 아보카도', cat: '곁들임' }
];

let dietTab = 'meal';
let mealDate = todayStr();
let weightDate = todayStr();
let mealSlot = MEAL_SLOTS[0];
const mealTagSel = new Set();
let menuCat = '전체';
let pickedMenu = null;
let lastPickName = '';
let editingMealId = null;
let editMealTagSel = new Set();
let editingWeightId = null;

const shiftDate = (ds, delta) => {
  const d = parseYmd(ds);
  d.setDate(d.getDate() + delta);
  return ymd(d);
};
const mealsOn = ds => state.meals.filter(m => m.date === ds);
const sortedMealsOn = ds => mealsOn(ds).sort((a, b) =>
  (MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot)) || (a.createdAt - b.createdAt));
const sortedWeights = () => [...state.weights].sort((a, b) =>
  a.date === b.date ? ((a.createdAt || 0) - (b.createdAt || 0)) : a.date.localeCompare(b.date));
const kgText = v => Number(v).toFixed(1);

/* 방 안 디지털 체중계에 가장 최근 기록 체중을 띄운다 (기록이 없으면 '--.-') */
function syncRoomWeight() {
  if (!room) return;
  const recs = sortedWeights();
  const last = recs.length ? recs[recs.length - 1] : null;
  const kg = last ? Number(last.kg) : NaN;
  room.setWeight(last && isFinite(kg) && kg > 0 ? kg : null);
}
const allMenus = () => [
  ...KETO_MENUS.map((m, i) => ({ key: 'k' + i, name: m.name, cat: m.cat, custom: false })),
  ...state.menus.map(m => ({ key: m.id, name: m.name, cat: m.cat || '곁들임', custom: true }))
];
const diffHtml = d => d == null
  ? '<span class="weight-diff none">첫 기록</span>'
  : `<span class="weight-diff ${d < 0 ? 'down' : d > 0 ? 'up' : 'same'}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(1)} kg</span>`;

function renderDiet() {
  const isToday = ds => ds === todayStr() ? ' · 오늘' : '';
  $('#mealDate').textContent = fmtDate(mealDate) + isToday(mealDate);
  $('#weightDate').textContent = fmtDate(weightDate) + isToday(weightDate);
  $$('#mealSlots .chip').forEach(c => c.classList.toggle('active', c.dataset.slot === mealSlot));
  $$('#mealTags .chip').forEach(c => c.classList.toggle('active', mealTagSel.has(c.dataset.mtag)));
  $$('#dietTabs .chip').forEach(c => {
    const on = c.dataset.dtab === dietTab;
    c.classList.toggle('active', on);
    c.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $('#dietMealPane').hidden = dietTab !== 'meal';
  $('#dietMenuPane').hidden = dietTab !== 'menu';
  $('#dietWeightPane').hidden = dietTab !== 'weight';
  $('#dietCyclePane').hidden = dietTab !== 'cycle';
  $('#dietChatPane').hidden = dietTab !== 'chat';
  renderMeals();
  renderMenuBoard();
  renderWeights();
  renderCycle();
  renderChat();
  updateBadges();
  syncRoomWeight();
}

/* ---------- 식단 기록 ---------- */
function renderMeals() {
  const items = sortedMealsOn(mealDate);
  $('#mealListTitle').textContent = `${fmtDate(mealDate)} 기록`;
  $('#mealCount').textContent = `${items.length}개`;
  $('#mealList').innerHTML = items.map(m => `
    <li class="meal-item" data-id="${m.id}">
      <span class="slot-badge" data-slot="${esc(m.slot)}">${esc(m.slot)}</span>
      <div class="meal-main">
        <span class="meal-menu">${esc(m.menu)}</span>
        ${m.memo ? `<span class="meal-memo">${esc(m.memo)}</span>` : ''}
        ${(m.tags && m.tags.length) ? `<div class="tags">${m.tags.map(t => `<span class="tag-chip">${esc(t)}</span>`).join('')}</div>` : ''}
      </div>
      <div class="row-actions">
        <button type="button" class="icon-mini" data-act="edit" aria-label="식단 고치기">${PENCIL_SVG}</button>
        <button type="button" class="icon-mini" data-act="del" aria-label="식단 삭제">${CROSS_SVG}</button>
      </div>
    </li>`).join('');
  $('#mealEmpty').hidden = items.length > 0;
}

function addMeal(menu, opts = {}) {
  const item = {
    id: uid(),
    date: opts.date || mealDate,
    slot: opts.slot || mealSlot,
    menu,
    memo: opts.memo || '',
    tags: opts.tags ? [...opts.tags] : [...mealTagSel],
    createdAt: Date.now()
  };
  state.meals.push(item);
  save();
  renderDiet();
  showToast(`${fmtDate(item.date)} ${item.slot}에 '${menu}'를 기록했어요`, {
    label: '되돌리기',
    fn: () => {
      state.meals = state.meals.filter(m => m.id !== item.id);
      save();
      renderDiet();
    }
  });
  return item;
}

$('#mealSlots').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  mealSlot = chip.dataset.slot;
  renderDiet();
});

$('#mealTags').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const t = chip.dataset.mtag;
  if (mealTagSel.has(t)) mealTagSel.delete(t); else mealTagSel.add(t);
  renderDiet();
});

$('#mealPrev').addEventListener('click', () => { mealDate = shiftDate(mealDate, -1); renderDiet(); });
$('#mealNext').addEventListener('click', () => { mealDate = shiftDate(mealDate, 1); renderDiet(); });
$('#mealToday').addEventListener('click', () => { mealDate = todayStr(); renderDiet(); });

$('#mealForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#mealMenu');
  const menu = input.value.trim();
  if (!menu) { showToast('먹은 메뉴를 먼저 적어 주세요'); input.focus(); return; }
  addMeal(menu, { memo: $('#mealMemo').value.trim() });
  input.value = '';
  $('#mealMemo').value = '';
});

$('#mealList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.meal-item').dataset.id;
  const item = state.meals.find(m => m.id === id);
  if (!item) return;
  if (btn.dataset.act === 'del') {
    state.meals = state.meals.filter(m => m.id !== id);
    save();
    renderDiet();
    showToast('식단 기록을 지웠어요');
    return;
  }
  openMealEditor(item);
});

function openMealEditor(item) {
  editingMealId = item.id;
  $('#editMealDate').value = item.date;
  $('#editMealSlot').value = item.slot;
  $('#editMealMenu').value = item.menu || '';
  $('#editMealMemo').value = item.memo || '';
  editMealTagSel = new Set(item.tags || []);
  $$('#editMealTags .chip').forEach(c => c.classList.toggle('active', editMealTagSel.has(c.dataset.etag)));
  openModal($('#mealModal'));
}

$('#editMealTags').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const t = chip.dataset.etag;
  if (editMealTagSel.has(t)) editMealTagSel.delete(t); else editMealTagSel.add(t);
  chip.classList.toggle('active', editMealTagSel.has(t));
});

$('#mealEditForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const item = state.meals.find(m => m.id === editingMealId);
  if (!item) { closeModal($('#mealModal')); return; }
  const menu = $('#editMealMenu').value.trim();
  if (!menu) return;
  item.date = $('#editMealDate').value || item.date;
  item.slot = $('#editMealSlot').value;
  item.menu = menu;
  item.memo = $('#editMealMemo').value.trim();
  item.tags = [...editMealTagSel];
  item.updatedAt = Date.now();
  mealDate = item.date;
  save();
  closeModal($('#mealModal'));
  renderDiet();
  showToast('식단 기록을 고쳤어요');
  editingMealId = null;
});

/* ---------- 저탄고지 메뉴판 ---------- */
function renderMenuBoard() {
  const menus = allMenus();
  $$('#menuCats .chip').forEach(chip => {
    const cat = chip.dataset.mcat;
    const n = cat === '전체' ? menus.length : menus.filter(m => m.cat === cat).length;
    const b = chip.querySelector('b');
    if (b) b.textContent = n;
    chip.classList.toggle('active', cat === menuCat);
  });

  const list = menuCat === '전체' ? menus : menus.filter(m => m.cat === menuCat);
  $('#menuGrid').innerHTML = list.length
    ? list.map(m => `<button type="button" class="menu-chip${m.custom ? ' custom' : ''}" data-menu="${esc(m.name)}" title="${esc(m.cat)}${m.custom ? ' · 직접 담은 메뉴' : ''}">${esc(m.name)}</button>`).join('')
    : '<p class="empty">이 칸은 비어 있어요. 아래에서 메뉴를 하나 담아 보세요.</p>';

  $('#menuCustomList').innerHTML = state.menus.map(m => `
    <li class="menu-custom-item" data-id="${m.id}">
      <span class="menu-custom-name">${esc(m.name)}</span>
      <span class="menu-custom-cat">${esc(m.cat || '곁들임')}</span>
      <button type="button" class="del" data-act="del" aria-label="메뉴 삭제">✕</button>
    </li>`).join('');
  $('#menuCustomEmpty').hidden = state.menus.length > 0;

  if (pickedMenu) {
    $('#pickOut').hidden = false;
    $('#pickCat').textContent = pickedMenu.cat;
    $('#pickName').textContent = pickedMenu.name;
    $('#pickBtn').textContent = '🎲 다시 뽑기';
  } else {
    $('#pickOut').hidden = true;
    $('#pickBtn').textContent = '🎲 오늘 뭐 먹지?';
  }
}

$('#menuCats').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  menuCat = chip.dataset.mcat;
  pickedMenu = null;
  renderMenuBoard();
});

$('#pickBtn').addEventListener('click', () => {
  const pool = allMenus().filter(m => menuCat === '전체' || m.cat === menuCat);
  if (!pool.length) { showToast('이 칸에는 메뉴가 없어요'); return; }
  let candidates = pool;
  if (pool.length > 1) {
    const filtered = pool.filter(m => m.name !== lastPickName);
    if (filtered.length) candidates = filtered;
  }
  pickedMenu = candidates[Math.floor(Math.random() * candidates.length)];
  lastPickName = pickedMenu.name;
  renderMenuBoard();
});

$('#pickUse').addEventListener('click', () => {
  if (!pickedMenu) return;
  addMeal(pickedMenu.name);
});

$('#menuGrid').addEventListener('click', (e) => {
  const chip = e.target.closest('.menu-chip');
  if (!chip) return;
  addMeal(chip.dataset.menu);
});

$('#menuAddForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#menuAddName');
  const name = input.value.trim();
  if (!name) { input.focus(); return; }
  if (allMenus().some(m => m.name === name)) { showToast('이미 메뉴판에 있는 메뉴예요'); return; }
  state.menus.push({ id: uid(), name, cat: $('#menuAddCat').value, createdAt: Date.now() });
  input.value = '';
  save();
  renderMenuBoard();
  showToast(`메뉴판에 '${name}'을 담았어요`);
});

$('#menuCustomList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act="del"]');
  if (!btn) return;
  const id = btn.closest('.menu-custom-item').dataset.id;
  const item = state.menus.find(m => m.id === id);
  state.menus = state.menus.filter(m => m.id !== id);
  save();
  renderMenuBoard();
  showToast(item ? `'${item.name}'을 메뉴판에서 지웠어요` : '메뉴를 지웠어요');
});

$('#mealJumpMenu').addEventListener('click', () => {
  dietTab = 'menu';
  renderDiet();
});

$('#dietTabs').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  dietTab = chip.dataset.dtab;
  if (dietTab === 'cycle' && !editingCycleId && !$('#cycleStart').value) applyCycleNewForm(todayStr());
  renderDiet();
});

/* ---------- 체중 기록 ---------- */
function renderWeights() {
  const recs = sortedWeights();
  $('#weightCount').textContent = `${recs.length}개`;
  $('#weightList').innerHTML = [...recs].reverse().map(r => {
    const idx = recs.findIndex(x => x.id === r.id);
    const prev = idx > 0 ? recs[idx - 1] : null;
    const d = prev ? r.kg - prev.kg : null;
    return `
    <li class="weight-item" data-id="${r.id}">
      <div class="weight-main">
        <span class="weight-value">${kgText(r.kg)}<em>kg</em></span>
        ${diffHtml(d)}
        <span class="weight-date">${fmtDate(r.date)}</span>
        ${r.memo ? `<span class="weight-memo">${esc(r.memo)}</span>` : ''}
      </div>
      <div class="row-actions">
        <button type="button" class="icon-mini" data-act="edit" aria-label="체중 고치기">${PENCIL_SVG}</button>
        <button type="button" class="icon-mini" data-act="del" aria-label="체중 삭제">${CROSS_SVG}</button>
      </div>
    </li>`;
  }).join('');
  $('#weightEmpty').hidden = recs.length > 0;
  renderWeightSummary(recs);
  renderWeightChart(recs);
}

function renderWeightSummary(recs) {
  const box = $('#weightSummary');
  if (!recs.length) {
    box.innerHTML = '<p class="ws-empty">오늘 체중을 적으면 여기에 최근 값과 직전 기록 대비 증감이 보여요.</p>';
    return;
  }
  const last = recs[recs.length - 1];
  const prev = recs.length > 1 ? recs[recs.length - 2] : null;
  const d = prev ? last.kg - prev.kg : null;
  box.innerHTML = `
    <div class="ws-main">
      <span class="ws-label">최근</span>
      <b class="ws-kg">${kgText(last.kg)}<em>kg</em></b>
      ${diffHtml(d)}
    </div>
    <div class="ws-sub">${fmtDate(last.date)} 기준${prev ? ` · 그전 ${kgText(prev.kg)}kg (${fmtDate(prev.date)})` : ''}</div>`;
}

function renderWeightChart(recs) {
  const box = $('#weightChart');
  const pts = recs.slice(-14);
  if (pts.length < 2) {
    box.innerHTML = '<p class="chart-empty">기록이 2개 이상 쌓이면 여기에 추이 그래프가 그려져요.</p>';
    return;
  }
  const W2 = 320, H2 = 130, L = 42, R = 12, T = 16, B = 26;
  const kgs = pts.map(p => p.kg);
  let min = Math.min(...kgs);
  let max = Math.max(...kgs);
  if (max - min < 0.8) { const mid = (max + min) / 2; min = mid - 0.4; max = mid + 0.4; }
  const padY = (max - min) * 0.18;
  min -= padY;
  max += padY;
  const innerW = W2 - L - R;
  const innerH = H2 - T - B;
  const X = i => pts.length === 1 ? L + innerW / 2 : L + (innerW * i) / (pts.length - 1);
  const Y = v => T + innerH * (1 - (v - min) / (max - min));
  const line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.kg).toFixed(1)}`).join(' ');
  const area = `${L},${T + innerH} ${line} ${X(pts.length - 1).toFixed(1)},${T + innerH}`;
  const grid = [0, 0.5, 1].map(f => {
    const y = (T + innerH * f).toFixed(1);
    return `<line x1="${L}" y1="${y}" x2="${W2 - R}" y2="${y}" stroke="#E1D2B8" stroke-width="1" stroke-dasharray="3 3"/>`;
  }).join('');
  const dots = pts.map((p, i) => {
    const last = i === pts.length - 1;
    return `<rect x="${(X(i) - 2.5).toFixed(1)}" y="${(Y(p.kg) - 2.5).toFixed(1)}" width="5" height="5" fill="${last ? '#C95D4B' : '#8A641F'}" stroke="#FBF3E4" stroke-width="1"/>`;
  }).join('');
  const shortDate = ds => { const d = parseYmd(ds); return `${d.getMonth() + 1}/${d.getDate()}`; };
  box.innerHTML = `
    <svg viewBox="0 0 ${W2} ${H2}" role="img" aria-label="최근 체중 추이 선 그래프">
      <rect x="0.5" y="0.5" width="${W2 - 1}" height="${H2 - 1}" fill="#FBF3E4" stroke="#C0A986" stroke-width="1"/>
      ${grid}
      <polygon points="${area}" fill="rgba(122,154,101,0.16)"/>
      <polyline points="${line}" fill="none" stroke="#4A3121" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
      <polyline points="${line}" fill="none" stroke="#D9A760" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      <text x="${L - 7}" y="${T + 4}" text-anchor="end" font-family="Galmuri11, monospace" font-size="9" fill="#8A6E50">${max.toFixed(1)}</text>
      <text x="${L - 7}" y="${T + innerH + 4}" text-anchor="end" font-family="Galmuri11, monospace" font-size="9" fill="#8A6E50">${min.toFixed(1)}</text>
      <text x="${L}" y="${H2 - 8}" text-anchor="start" font-family="Galmuri11, monospace" font-size="9" fill="#A08A6E">${shortDate(pts[0].date)}</text>
      <text x="${W2 - R}" y="${H2 - 8}" text-anchor="end" font-family="Galmuri11, monospace" font-size="9" fill="#A08A6E">${shortDate(pts[pts.length - 1].date)}</text>
    </svg>`;
}

$('#weightPrev').addEventListener('click', () => { weightDate = shiftDate(weightDate, -1); renderDiet(); });
$('#weightNext').addEventListener('click', () => { weightDate = shiftDate(weightDate, 1); renderDiet(); });
$('#weightToday').addEventListener('click', () => { weightDate = todayStr(); renderDiet(); });

$('#weightForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = $('#weightKg').value.replace(',', '.').trim();
  const kg = Number(raw);
  if (!raw || !isFinite(kg) || kg < 20 || kg > 300) {
    showToast('체중을 20~300kg 사이 숫자로 적어 주세요');
    return;
  }
  const val = Math.round(kg * 10) / 10;
  const memo = $('#weightMemo').value.trim();
  const sameDate = state.weights.find(w => w.date === weightDate);
  if (sameDate) {
    const before = { kg: sameDate.kg, memo: sameDate.memo || '' };
    sameDate.kg = val;
    sameDate.memo = memo;
    sameDate.updatedAt = Date.now();
    save();
    renderDiet();
    showToast(`${fmtDate(weightDate)} 체중을 ${kgText(val)}kg으로 고쳤어요`, {
      label: '되돌리기',
      fn: () => { sameDate.kg = before.kg; sameDate.memo = before.memo; save(); renderDiet(); }
    });
  } else {
    const item = { id: uid(), date: weightDate, kg: val, memo, createdAt: Date.now() };
    state.weights.push(item);
    save();
    renderDiet();
    showToast(`${fmtDate(weightDate)}에 ${kgText(val)}kg을 기록했어요`, {
      label: '되돌리기',
      fn: () => { state.weights = state.weights.filter(w => w.id !== item.id); save(); renderDiet(); }
    });
  }
  $('#weightKg').value = '';
  $('#weightMemo').value = '';
});

$('#weightList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.weight-item').dataset.id;
  const item = state.weights.find(w => w.id === id);
  if (!item) return;
  if (btn.dataset.act === 'del') {
    state.weights = state.weights.filter(w => w.id !== id);
    save();
    renderDiet();
    showToast('체중 기록을 지웠어요');
    return;
  }
  editingWeightId = item.id;
  $('#editWeightDate').value = item.date;
  $('#editWeightKg').value = kgText(item.kg);
  $('#editWeightMemo').value = item.memo || '';
  openModal($('#weightModal'));
});

$('#weightEditForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const item = state.weights.find(w => w.id === editingWeightId);
  if (!item) { closeModal($('#weightModal')); return; }
  const kg = Number($('#editWeightKg').value);
  if (!isFinite(kg) || kg < 20 || kg > 300) { showToast('체중을 20~300kg 사이 숫자로 적어 주세요'); return; }
  const date = $('#editWeightDate').value || item.date;
  const dup = state.weights.find(w => w.id !== item.id && w.date === date);
  if (dup) {
    state.weights = state.weights.filter(w => w.id !== item.id);
    dup.kg = Math.round(kg * 10) / 10;
    dup.memo = $('#editWeightMemo').value.trim();
    dup.updatedAt = Date.now();
  } else {
    item.date = date;
    item.kg = Math.round(kg * 10) / 10;
    item.memo = $('#editWeightMemo').value.trim();
    item.updatedAt = Date.now();
  }
  save();
  closeModal($('#weightModal'));
  renderDiet();
  showToast('체중 기록을 고쳤어요');
  editingWeightId = null;
});

/* =========================================================
   호르몬 주기 · 그래프 · 달력
   ---------------------------------------------------------
   기록은 기기/비공개 Gist 에만 저장하고, 예상 단계는 설정한 주기 길이로
   계산한 참고값이다. 공개 저장소에는 어떤 기록도 넣지 않는다.
   ========================================================= */
let cycleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCycleDate = todayStr();
let editingCycleId = null;

const dateMs = ds => parseYmd(ds).getTime();
const daysBetween = (a, b) => Math.round((dateMs(b) - dateMs(a)) / 86400000);
const addDays = (ds, n) => { const d = parseYmd(ds); d.setDate(d.getDate() + n); return ymd(d); };
const sortedPeriods = () => [...state.cycle.periods].sort((a, b) => a.start.localeCompare(b.start));
const periodEndOf = p => p.end || addDays(p.start, Math.max(0, state.cycle.periodLength - 1));
const inPeriod = (ds, p) => ds >= p.start && ds <= periodEndOf(p);

const CYCLE_PHASES = {
  reset: {
    label: '리셋기',
    note: '에스트로겐과 프로게스테론이 가장 낮은 구간이에요. 몸이 무겁고 컨디션이 처지기 쉬우며, 수분 변동으로 체중이 오르내릴 수 있어요.'
  },
  follicular: {
    label: '난포기',
    note: '에스트로겐이 올라가는 구간이에요. 에너지가 살아나고 식욕 조절이 비교적 수월해지는 때라, 저탄고지 식단을 지키기 좋아요.'
  },
  ovulation: {
    label: '배란기',
    note: '에스트로겐이 정점을 지나고 프로게스테론이 서서히 오르기 시작해요. 체온이 살짝 오르고 식욕이 늘 수 있어요.'
  },
  luteal: {
    label: '황체기',
    note: '프로게스테론 영향으로 수분 저류·체중 정체·식욕 증가가 자연스럽게 나타날 수 있어요. 탄수화물이 당기는 때라 메뉴를 미리 정해 두면 수월해요.'
  }
};

/* 단계 경계 — 리셋기(기간 길이) · 난포기 · 배란기(3일) · 황체기 */
function cycleBounds(len) {
  const pl = Math.min(state.cycle.periodLength, len - 2);
  const ov = Math.max(pl + 4, len - 14);
  const fertFrom = Math.min(len, Math.max(pl + 1, ov - 1));
  const fertTo = Math.min(len, Math.max(fertFrom, ov + 1));
  return { pl, ov, fertFrom, fertTo };
}
function phaseKeyFor(day, len) {
  const b = cycleBounds(len);
  if (day <= b.pl) return 'reset';
  if (day < b.fertFrom) return 'follicular';
  if (day <= b.fertTo) return 'ovulation';
  return 'luteal';
}

/* 날짜가 속한 주기의 시작일·일차·길이 (기록이 없는 구간은 주기 길이로 예상) */
function cycleDayFor(ds) {
  const periods = sortedPeriods();
  if (!periods.length) return null;
  const cyc = state.cycle;
  for (let i = 0; i < periods.length - 1; i++) {
    const start = periods[i].start;
    const next = periods[i + 1].start;
    if (ds >= start && ds < next) {
      const gap = daysBetween(start, next);
      const len = (gap >= 15 && gap <= 60) ? gap : cyc.cycleLength;
      return { start, day: daysBetween(start, ds) + 1, len, predicted: false };
    }
  }
  const last = periods[periods.length - 1].start;
  if (ds >= last) {
    const diff = daysBetween(last, ds);
    const k = Math.floor(diff / cyc.cycleLength);
    const start = addDays(last, k * cyc.cycleLength);
    return { start, day: daysBetween(start, ds) + 1, len: cyc.cycleLength, predicted: k > 0 };
  }
  const first = periods[0].start;
  const k = Math.max(1, Math.ceil(daysBetween(ds, first) / cyc.cycleLength));
  const start = addDays(first, -k * cyc.cycleLength);
  return { start, day: daysBetween(start, ds) + 1, len: cyc.cycleLength, predicted: true };
}

/* 기록에서 계산한 평균 주기 (15~60일 간격만 사용) */
function cycleAverage() {
  const ps = sortedPeriods();
  const diffs = [];
  for (let i = 1; i < ps.length; i++) {
    const d = daysBetween(ps[i - 1].start, ps[i].start);
    if (d >= 15 && d <= 60) diffs.push(d);
  }
  if (!diffs.length) return null;
  return { avg: Math.round(diffs.reduce((s, v) => s + v, 0) / diffs.length), n: diffs.length + 1 };
}

/* ---------- 요약 카드 ---------- */
function renderCycleSummary() {
  const box = $('#cycleSummary');
  const periods = sortedPeriods();
  if (!periods.length) {
    box.innerHTML = `
      <p class="cs-empty">아직 기록한 주기가 없어요. 시작일을 한 번만 적으면 오늘의 위치와 단계, 다음 주기 예정일이 여기에 보여요.</p>
      <button type="button" class="pix-btn ghost tiny" data-cycle-quick="today">오늘을 시작일로 기록</button>`;
    return;
  }
  const info = cycleDayFor(todayStr());
  if (!info) { box.innerHTML = ''; return; }
  const key = phaseKeyFor(info.day, info.len);
  const phase = CYCLE_PHASES[key];
  const nextStart = addDays(info.start, info.len);
  const dday = daysBetween(todayStr(), nextStart);
  const ddayText = dday > 0 ? `D-${dday}` : dday === 0 ? '오늘' : `${-dday}일 지남`;
  const pct = Math.max(5, Math.min(100, Math.round((info.day / info.len) * 100)));
  box.innerHTML = `
    <div class="cs-top">
      <span class="cs-phase" data-phase="${key}">${phase.label}</span>
      <span class="cs-day">D+${info.day}일차</span>
    </div>
    <div class="cs-next">다음 주기 예정 <b>${fmtDate(nextStart)}</b> <span class="cs-dday">${ddayText}</span></div>
    <div class="cs-bar" role="img" aria-label="주기 ${info.day}/${info.len}일"><i style="width:${pct}%"></i></div>
    <p class="cs-note">${phase.note}</p>
    <p class="cs-sub">${fmtDate(info.start)} 시작 · 주기 ${info.len}일 기준${info.predicted ? ' (예상)' : ''}</p>`;
}

/* ---------- 호르몬 리듬 그래프 (SVG) ---------- */
function renderCycleChart() {
  const box = $('#cycleChart');
  const len = state.cycle.cycleLength;
  const b = cycleBounds(len);
  const W = 320, H = 184, L = 6, R = 6, T = 24, B = 26;
  const innerW = W - L - R;
  const innerH = H - T - B;
  const step = innerW / Math.max(1, len - 1);
  const X = day => L + step * (day - 1);
  const yOf = v => T + innerH * (1 - Math.max(0.02, Math.min(1, v)));

  const today = cycleDayFor(todayStr());
  const todayX = today ? X(Math.max(1, Math.min(len, today.day))) : null;
  const bands = [
    { key: 'reset', from: 1, to: b.pl },
    { key: 'follicular', from: b.pl + 1, to: b.fertFrom - 1 },
    { key: 'ovulation', from: b.fertFrom, to: b.fertTo },
    { key: 'luteal', from: b.fertTo + 1, to: len }
  ];
  const bandFill = { reset: '#F7DAD3', follicular: '#E4EDD7', ovulation: '#FBEBC8', luteal: '#EDE7F7' };
  const bandInk = { reset: '#A94B3C', follicular: '#4E6840', ovulation: '#8A641F', luteal: '#5F4C86' };
  const bandSvg = bands.filter(x => x.to >= x.from).map(x => {
    const x1 = Math.max(L, X(x.from) - step / 2);
    const x2 = Math.min(W - R, X(x.to) + step / 2);
    const center = (x1 + x2) / 2;
    const label = (x2 - x1 >= 26 && (todayX === null || Math.abs(center - todayX) > 38))
      ? `<text x="${center.toFixed(1)}" y="${T - 6}" text-anchor="middle" font-family="Galmuri11, monospace" font-size="8" fill="${bandInk[x.key]}">${CYCLE_PHASES[x.key].label}</text>`
      : '';
    return `<rect x="${x1.toFixed(1)}" y="${T}" width="${(x2 - x1).toFixed(1)}" height="${innerH}" fill="${bandFill[x.key]}"/>${label}`;
  }).join('');

  const grid = [0.25, 0.5, 0.75].map(f => {
    const y = (T + innerH * f).toFixed(1);
    return `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#E1D2B8" stroke-width="1" stroke-dasharray="2 4"/>`;
  }).join('');

  const N = Math.max(40, len * 3);
  const ePts = [], pPts = [];
  for (let i = 0; i <= N; i++) {
    const day = 1 + (len - 1) * (i / N);
    const e = 0.08 + 0.95 * Math.exp(-Math.pow(day - b.ov, 2) / (2 * 1.7 * 1.7))
      + 0.30 * Math.exp(-Math.pow(day - (b.ov + 8), 2) / (2 * 2.6 * 2.6));
    const p = 0.04 + 0.92 * Math.exp(-Math.pow(day - (b.ov + 7), 2) / (2 * 3.0 * 3.0));
    ePts.push(`${X(day).toFixed(1)},${yOf(e).toFixed(1)}`);
    pPts.push(`${X(day).toFixed(1)},${yOf(p).toFixed(1)}`);
  }

  let marker = '';
  if (today) {
    const mx = todayX;
    const anchor = mx > W - 52 ? 'end' : 'start';
    const dx = anchor === 'end' ? -4 : 4;
    marker = `
      <line x1="${mx.toFixed(1)}" y1="${T - 2}" x2="${mx.toFixed(1)}" y2="${T + innerH}" stroke="#2B1D14" stroke-width="1.5" stroke-dasharray="3 3"/>
      <rect x="${(mx - 3).toFixed(1)}" y="${T + innerH - 3}" width="6" height="6" fill="#C95D4B" stroke="#2B1D14" stroke-width="1"/>
      <text x="${(mx + dx).toFixed(1)}" y="${T - 6}" text-anchor="${anchor}" font-family="Galmuri11, monospace" font-size="8.5" fill="#2B1D14">오늘 D+${today.day}</text>`;
  }

  const midDay = Math.round((len + 1) / 2);
  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="주기 ${len}일 동안의 에스트로겐·프로게스테론 리듬 그래프">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="#FBF3E4" stroke="#C0A986" stroke-width="1"/>
      ${bandSvg}
      ${grid}
      <polyline points="${ePts.join(' ')}" fill="none" stroke="#B5762E" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <polyline points="${pPts.join(' ')}" fill="none" stroke="#7E6AA8" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <line x1="${L}" y1="${T + innerH}" x2="${W - R}" y2="${T + innerH}" stroke="#C0A986" stroke-width="1"/>
      <text x="${L}" y="${H - 8}" text-anchor="start" font-family="Galmuri11, monospace" font-size="8.5" fill="#A08A6E">1일</text>
      <text x="${X(midDay).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="Galmuri11, monospace" font-size="8.5" fill="#A08A6E">${midDay}일</text>
      <text x="${W - R}" y="${H - 8}" text-anchor="end" font-family="Galmuri11, monospace" font-size="8.5" fill="#A08A6E">${len}일</text>
      ${marker}
    </svg>
    <div class="cg-legend">
      <span class="cg-e"><i aria-hidden="true"></i>에스트로겐</span>
      <span class="cg-p"><i aria-hidden="true"></i>프로게스테론</span>
      ${today ? '<span class="cg-t"><i aria-hidden="true"></i>오늘</span>' : ''}
    </div>`;
}

/* ---------- 주기 달력 ---------- */
function renderCycleCalendar() {
  const y = cycleMonth.getFullYear();
  const m = cycleMonth.getMonth();
  $('#cycleTitle').textContent = `${y}년 ${MONTH_NAMES[m]}`;
  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const total = Math.ceil((firstDow + daysInMonth) / 7) * 7;
  const winStart = ymd(new Date(y, m, 1 - firstDow));
  const winEnd = ymd(new Date(y, m, 1 - firstDow + total - 1));
  const periods = sortedPeriods();
  const expStarts = [];
  if (periods.length) {
    let s = addDays(periods[periods.length - 1].start, state.cycle.cycleLength);
    let guard = 0;
    while (s <= winEnd && guard < 400) {
      if (s >= winStart) expStarts.push(s);
      s = addDays(s, state.cycle.cycleLength);
      guard++;
    }
  }
  const cells = [];
  for (let i = 0; i < total; i++) {
    const dt = new Date(y, m, 1 - firstDow + i);
    const ds = ymd(dt);
    const other = dt.getMonth() !== m;
    const rec = periods.find(p => inPeriod(ds, p));
    const exp = !rec && expStarts.some(s => ds >= s && ds <= addDays(s, state.cycle.periodLength - 1));
    let key = '';
    if (!rec && !exp) {
      const info = cycleDayFor(ds);
      if (info) key = phaseKeyFor(info.day, info.len);
    }
    const cls = ['cal-cell', 'ccell'];
    if (other) cls.push('other');
    if (rec) cls.push('rec');
    else if (exp) cls.push('exp');
    else if (key === 'ovulation') cls.push('fer');
    else if (key === 'luteal') cls.push('lut');
    else if (key === 'follicular') cls.push('fol');
    if (ds === todayStr()) cls.push('today');
    if (ds === selectedCycleDate) cls.push('ccell-sel');
    const tag = rec ? ' · 주기 기록' : exp ? ' · 예상 주기' : '';
    cells.push(`<button type="button" class="${cls.join(' ')}" data-date="${ds}" role="gridcell" aria-label="${fmtDate(ds)}${tag}"><span class="num">${dt.getDate()}</span></button>`);
  }
  $('#cycleGrid').innerHTML = cells.join('');
}

/* ---------- 기록 목록 ---------- */
function renderCycleList() {
  const ps = sortedPeriods();
  $('#cycleCount').textContent = `${ps.length}개`;
  $('#cycleList').innerHTML = [...ps].reverse().map(p => {
    const idx = ps.findIndex(x => x.id === p.id);
    const prev = idx > 0 ? ps[idx - 1] : null;
    const gap = prev ? daysBetween(prev.start, p.start) : null;
    const days = daysBetween(p.start, periodEndOf(p)) + 1;
    return `
    <li class="cycle-item${editingCycleId === p.id ? ' editing' : ''}" data-id="${p.id}">
      <div class="cycle-main">
        <span class="cycle-range">${fmtDate(p.start)}${p.end ? ` ~ ${fmtDate(p.end)}` : ''}</span>
        <span class="cycle-meta">${days}일${p.end ? ' 기록' : ' 기준'}${gap ? ` · 간격 ${gap}일` : ''}</span>
      </div>
      <div class="row-actions">
        <button type="button" class="icon-mini" data-act="edit" aria-label="주기 기록 고치기">${PENCIL_SVG}</button>
        <button type="button" class="icon-mini" data-act="del" aria-label="주기 기록 삭제">${CROSS_SVG}</button>
      </div>
    </li>`;
  }).join('');
  $('#cycleEmpty').hidden = ps.length > 0;
}

function renderCycle() {
  const cyc = state.cycle;
  $('#cycleLenVal').textContent = cyc.cycleLength;
  $('#cyclePeriodVal').textContent = cyc.periodLength;
  $('#cycleConfigSummary').textContent = `주기 설정 · ${cyc.cycleLength}일 / ${cyc.periodLength}일`;
  $$('#cycleConfig .cycle-step').forEach(btn => {
    const key = btn.dataset.cstep;
    const dir = Number(btn.dataset.dir);
    btn.disabled = dir < 0 ? cyc[key] <= (key === 'cycleLength' ? 20 : 2) : cyc[key] >= (key === 'cycleLength' ? 45 : 10);
  });
  const avg = cycleAverage();
  $('#cycleAvgBtn').disabled = !avg;
  $('#cycleAvgNote').textContent = avg
    ? `기록 ${avg.n}회의 평균은 ${avg.avg}일이에요.`
    : '시작일을 2번 이상 기록하면 평균 주기를 계산해요.';
  $('#cycleSelNote').textContent = editingCycleId
    ? '고치는 중'
    : selectedCycleDate === todayStr() ? '오늘' : fmtDate(selectedCycleDate);
  renderCycleSummary();
  renderCycleChart();
  renderCycleCalendar();
  renderCycleList();
}

function applyCycleEditForm(rec) {
  editingCycleId = rec.id;
  selectedCycleDate = rec.start;
  $('#cycleStart').value = rec.start;
  $('#cycleEnd').value = rec.end || '';
  $('#cycleSaveBtn').textContent = '고치기';
  $('#cycleCancelBtn').hidden = false;
  $('#cycleDeleteBtn').hidden = false;
  $('#cycleFormTitle').textContent = '기록 고치기';
}

function applyCycleNewForm(ds) {
  editingCycleId = null;
  selectedCycleDate = ds || todayStr();
  $('#cycleStart').value = selectedCycleDate;
  $('#cycleEnd').value = '';
  $('#cycleSaveBtn').textContent = '기록';
  $('#cycleCancelBtn').hidden = true;
  $('#cycleDeleteBtn').hidden = true;
  $('#cycleFormTitle').textContent = '주기 시작일 기록';
}

function addCycleRecord(start, end) {
  const item = { id: uid(), start, end: end || null, note: '', createdAt: Date.now() };
  state.cycle.periods.push(item);
  state.cycle.periods.sort((a, b) => a.start.localeCompare(b.start));
  focusCycleMonth(start);
  save();
  return item;
}

function focusCycleMonth(ds) {
  const d = parseYmd(ds);
  cycleMonth = new Date(d.getFullYear(), d.getMonth(), 1);
}

function deleteCycleRecord(id) {
  const before = state.cycle.periods.find(p => p.id === id);
  if (!before) return;
  state.cycle.periods = state.cycle.periods.filter(p => p.id !== id);
  save();
  if (editingCycleId === id) applyCycleNewForm(todayStr());
  renderCycle();
  showToast('주기 기록을 지웠어요', {
    label: '되돌리기',
    fn: () => {
      state.cycle.periods.push(before);
      state.cycle.periods.sort((a, b) => a.start.localeCompare(b.start));
      save();
      renderCycle();
    }
  });
}

function selectCycleDate(ds) {
  selectedCycleDate = ds;
  const rec = state.cycle.periods.find(p => inPeriod(ds, p));
  if (rec) applyCycleEditForm(rec);
  else applyCycleNewForm(ds);
  renderCycle();
}

$('#cycleSummary').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cycle-quick]');
  if (!btn) return;
  const ds = todayStr();
  const rec = state.cycle.periods.find(p => p.start === ds);
  if (rec) { showToast('오늘은 이미 주기 기록이 있어요'); applyCycleEditForm(rec); renderCycle(); return; }
  const item = addCycleRecord(ds, null);
  selectedCycleDate = ds;
  applyCycleNewForm(ds);
  renderCycle();
  showToast(`${fmtDate(ds)}을 주기 시작일로 기록했어요`, {
    label: '되돌리기',
    fn: () => { state.cycle.periods = state.cycle.periods.filter(p => p.id !== item.id); save(); renderCycle(); }
  });
});

$('#cycleForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const start = $('#cycleStart').value;
  const end = $('#cycleEnd').value || null;
  if (!start) { showToast('주기 시작일을 골라 주세요'); return; }
  if (end && end < start) { showToast('종료일이 시작일보다 빠를 수 없어요'); return; }
  if (editingCycleId) {
    const rec = state.cycle.periods.find(p => p.id === editingCycleId);
    if (!rec) { applyCycleNewForm(todayStr()); renderCycle(); return; }
    if (state.cycle.periods.some(p => p.id !== rec.id && p.start === start)) {
      showToast('그 시작일은 이미 기록되어 있어요');
      return;
    }
    const before = { start: rec.start, end: rec.end };
    rec.start = start;
    rec.end = end;
    rec.updatedAt = Date.now();
    state.cycle.periods.sort((a, b) => a.start.localeCompare(b.start));
    focusCycleMonth(start);
    save();
    selectedCycleDate = start;
    applyCycleNewForm(start);
    renderCycle();
    showToast('주기 기록을 고쳤어요', {
      label: '되돌리기',
      fn: () => {
        const r = state.cycle.periods.find(p => p.id === rec.id);
        if (r) { Object.assign(r, before); state.cycle.periods.sort((a, b) => a.start.localeCompare(b.start)); save(); renderCycle(); }
      }
    });
    return;
  }
  const dup = state.cycle.periods.find(p => p.start === start);
  if (dup) {
    showToast('그 시작일은 이미 기록되어 있어요');
    applyCycleEditForm(dup);
    renderCycle();
    return;
  }
  const item = addCycleRecord(start, end);
  selectedCycleDate = start;
  applyCycleNewForm(start);
  renderCycle();
  showToast(`${fmtDate(start)}을 주기 시작일로 기록했어요`, {
    label: '되돌리기',
    fn: () => { state.cycle.periods = state.cycle.periods.filter(p => p.id !== item.id); save(); renderCycle(); }
  });
});

$('#cycleCancelBtn').addEventListener('click', () => { applyCycleNewForm(selectedCycleDate || todayStr()); renderCycle(); });
$('#cycleDeleteBtn').addEventListener('click', () => {
  if (!editingCycleId) return;
  deleteCycleRecord(editingCycleId);
});
$('#cycleTodayBtn').addEventListener('click', () => { applyCycleNewForm(todayStr()); renderCycle(); });

$('#cycleList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.cycle-item').dataset.id;
  const rec = state.cycle.periods.find(p => p.id === id);
  if (!rec) return;
  if (btn.dataset.act === 'del') { deleteCycleRecord(id); return; }
  applyCycleEditForm(rec);
  renderCycle();
});

$('#cycleGrid').addEventListener('click', (e) => {
  const cell = e.target.closest('[data-date]');
  if (!cell) return;
  selectCycleDate(cell.dataset.date);
});

$('#cyclePrev').addEventListener('click', () => {
  cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() - 1, 1);
  renderCycleCalendar();
});
$('#cycleNext').addEventListener('click', () => {
  cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() + 1, 1);
  renderCycleCalendar();
});
$('#cycleCalToday').addEventListener('click', () => {
  const now = new Date();
  cycleMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  selectCycleDate(todayStr());
});

$$('#cycleConfig .cycle-step').forEach(btn => btn.addEventListener('click', () => {
  const key = btn.dataset.cstep;
  const min = key === 'cycleLength' ? 20 : 2;
  const max = key === 'cycleLength' ? 45 : 10;
  const next = Math.min(max, Math.max(min, state.cycle[key] + Number(btn.dataset.dir)));
  if (next === state.cycle[key]) return;
  state.cycle[key] = next;
  save();
  renderCycle();
}));

$('#cycleAvgBtn').addEventListener('click', () => {
  const avg = cycleAverage();
  if (!avg) { showToast('시작일을 2번 이상 기록하면 평균을 낼 수 있어요'); return; }
  const before = state.cycle.cycleLength;
  const val = Math.min(45, Math.max(20, avg.avg));
  state.cycle.cycleLength = val;
  save();
  renderCycle();
  showToast(`기록에서 계산한 평균 ${val}일을 주기 길이로 맞췄어요`, {
    label: '되돌리기',
    fn: () => { state.cycle.cycleLength = before; save(); renderCycle(); }
  });
});

$('#cycleStart').value = selectedCycleDate;

/* =========================================================
   8. 캐릭터 팩폭 · 1:1 반박 대화
   ---------------------------------------------------------
   별도 API 없이 앱 안에서만 동작한다.
   · 잔소리: 2.5시간 슬롯 + 오늘 식단 기록 + 체중 증감 + 호르몬 주기(황체기)
   · 대꾸: 의도 분류 + 오늘 기록·메뉴판 추천 + 직전 대화(주제·추임새)를 함께 본다.
     짧은 '응/아니/ㅋㅋ'는 직전 주제를 이어받고, 최근 답장은 다시 쓰지 않는다.
   공개 저장소이므로 예시 문장만 두고 개인 기록은 절대 넣지 않는다.
   ========================================================= */
const NUDGE_STEP_MIN = 150;   // 2.5시간 단위 슬롯
const NUDGE_AWAKE_FROM = 7;   // 07시부터 새 잔소리
const NUDGE_AWAKE_TO = 23;    // 23시까지

const josa = (word, withJong, noJong) => {
  const ch = [...String(word)].pop() || '';
  const code = ch.charCodeAt(0);
  const hasJong = code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0;
  return word + (hasJong ? withJong : noJong);
};

/* 탄수화물·당류 위반 감지 — 괄호 안('밥 빼고' 같은)은 빼고 본다 */
const CARB_WORDS = ['밥', '쌀', '빵', '면', '국수', '라면', '파스타', '피자', '떡', '과자', '케이크', '쿠키',
  '초콜릿', '초코', '아이스크림', '도넛', '시리얼', '감자', '고구마', '김밥', '토스트', '샌드위치', '주스',
  '콜라', '사이다', '에이드', '떡볶이', '쫄면', '냉면', '우동', '칼국수', '비빔밥', '볶음밥', '덮밥',
  '초밥', '만두', '호떡', '붕어빵', '약과', '식빵', '크루아상', '마카롱', '와플', '팬케이크', '누룽지',
  '탄산', '맥주', '소주', '막걸리'];
const stripParen = s => String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ');
const isCarbMenu = name => {
  const t = stripParen(name).replace(/\s+/g, '');
  return CARB_WORDS.some(w => t.includes(w));
};
const menuShort = name => stripParen(name).replace(/\s+/g, ' ').trim().slice(0, 8);

const dayPhaseOf = h => (h < 10 ? 'morning' : h < 14 ? 'lunch' : h < 17 ? 'afternoon' : h < 20 ? 'evening' : 'night');

/* 잔소리 문장 — {menu} · {kg} 는 기록에서 채워 넣는다 */
const NUDGE_LINES = {
  common: [
    '건강 생각해서 탄수화물 적당히 먹어라',
    '오늘 뭐 먹을지 벌써 생각하고 있지?',
    '먹을 거 고민될 땐 메뉴판부터 열어',
    '배고픈 거랑 심심한 거, 구분하고 있지?',
    '단백질 먼저, 탄수는 그다음이야',
    '한 끼 굶는 건 답이 아니야. 곁들임만 줄여',
    '물은 마셨어? 밥보다 물부터',
    '오늘도 저탄고지, 기억하고 있지?',
    '입에 들어가기 전에 한 번만 물어봐',
    '지금 배고픈 거야, 아니면 심심한 거야?'
  ],
  morning: [
    '아침부터 빵 생각하고 있지?',
    '아침은 계란·베이컨부터',
    '아침 거르면 점심에 몰아 먹는다?',
    '커피만 마시고 아침 넘겼지?',
    '아침에 단 거 먹으면 하루 종일 당겨'
  ],
  lunch: [
    '또 쌀밥 먹었지?',
    '점심에 면 요리 당겼지?',
    '국물에 밥 말아 먹을 생각 중이지?',
    '점심은 고기 위주로, 밥은 반 공기만',
    '점심 먹고 졸린 건 탄수 탓이야',
    '식당에서 밥그릇 먼저 비우지 마'
  ],
  afternoon: [
    '간식 사 먹을 생각 하고 있지?',
    '오후 3시, 습관적으로 냉장고 열지?',
    '과자 봉지 손이 가고 있지?',
    '단 거 당기는 건 잠이 부족해서야',
    '오후엔 물 한 잔, 커피는 한 잔만',
    '편의점 삼각김밥 생각하고 있지?',
    '오후에 입이 심심한 거면 물부터'
  ],
  evening: [
    '저녁에 밥 한 공기 들이킬 생각이지?',
    '저녁은 고기랑 채소로 가자',
    '배달 앱 벌써 켰지?',
    '저녁 늦게 먹으면 아침에 붓는다?',
    '찌개에 밥 말지 말고 건더기만',
    '저녁 메뉴, 지금 미리 정해 둬'
  ],
  night: [
    '야식 생각하고 있지?',
    '이 시간에 라면은 반칙이야',
    '양치했으면 끝. 주방 문 닫아',
    '야식 먹으면 내일 아침 저울이 말해 줄 거야',
    '배고픈 게 아니라 피곤한 거야. 자',
    '냉장고 앞에 서 있지?'
  ],
  carb: [
    '또 {menu} 먹었지?',
    '{menu}는 반칙이야. 다음엔 고기로',
    '{menu} 먹고 저탄고지라 하면 안 되지',
    '{menu}는 오늘 걸로 쳐. 저녁은 고기만',
    '{menu} 하나는 괜찮아. 두 개는 아냐'
  ],
  noMeal: [
    '오늘 식단 하나도 안 적었지?',
    '기록 안 하면 안 먹은 걸로 칠 거야?',
    '뭐 먹었는지 적어 봐. 그것부터 시작이야',
    '기록이 없으면 반박도 없어'
  ],
  weightUp: [
    '체중 {kg}kg 늘었더라. 저울이 말해 줬어',
    '오늘 아침 저울 숫자, 어제보다 올랐지?',
    '숫자 오른 건 부기일 수도 있어. 짠 거 줄여',
    '{kg}kg은 어제 뭐 먹었는지 말해 주는 거야'
  ],
  luteal: [
    '황체기엔 다들 단 거 당겨. 네 탓 아니야',
    '생리 전엔 체중이 올라도 정상. 탄수만 참아',
    '지금 시기, 식욕 커지는 거 알아. 그래도 밥은 참아',
    '호르몬이 부르는 단 거, 물로 달래'
  ],
  onTrack: [
    '오늘 기록 좋던데? 거기서 밥만 안 더하면 완벽',
    '단백질 잘 챙겼네. 저녁도 그렇게 가',
    '이대로만 가면 저울이 조용해질 거야'
  ]
};

const CHAT_FACE_SVG = `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="1" y="0" width="10" height="2" fill="#2B1D14"/>
  <rect x="0" y="1" width="2" height="7" fill="#2B1D14"/>
  <rect x="10" y="1" width="2" height="7" fill="#2B1D14"/>
  <rect x="2" y="2" width="8" height="7" fill="#F2D3B0"/>
  <rect x="2" y="2" width="8" height="1" fill="#F8E2C6"/>
  <rect x="3" y="5" width="1" height="2" fill="#1B110B"/>
  <rect x="8" y="5" width="1" height="2" fill="#1B110B"/>
  <rect x="3" y="7" width="1" height="1" fill="#E8A88F"/>
  <rect x="8" y="7" width="1" height="1" fill="#E8A88F"/>
  <rect x="5" y="8" width="2" height="1" fill="#C97A6B"/>
  <rect x="4" y="9" width="4" height="3" fill="#C95D4B"/>
  <rect x="2" y="9" width="2" height="3" fill="#C95D4B"/>
  <rect x="8" y="9" width="2" height="3" fill="#C95D4B"/>
</svg>`;

function chatStore() {
  if (!state.dietChat || typeof state.dietChat !== 'object') state.dietChat = defaultChat();
  if (!Array.isArray(state.dietChat.messages)) state.dietChat.messages = [];
  return state.dietChat;
}

const nudgeSlotKey = (d = new Date()) =>
  `${ymd(d)}-${Math.floor((d.getHours() * 60 + d.getMinutes()) / NUDGE_STEP_MIN)}`;

const latestChatMsg = role => {
  const msgs = chatStore().messages;
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === role) return msgs[i];
  return null;
};

/* 지금 상황(시간대 · 식단 · 체중 · 주기)을 모아 잔소리 재료로 만든다 */
function nudgeContext() {
  const now = new Date();
  const today = todayStr();
  const meals = mealsOn(today);
  const carbMeal = [...meals].reverse().find(m => isCarbMenu(m.menu)) || null;
  const carbRecent = carbMeal ? (Date.now() - (carbMeal.createdAt || 0)) < 4 * 3600 * 1000 : false;
  const recs = sortedWeights();
  let weightUp = null;
  if (recs.length >= 2) {
    const last = recs[recs.length - 1];
    const prev = recs[recs.length - 2];
    const diff = Number(last.kg) - Number(prev.kg);
    if (isFinite(diff) && diff >= 0.3) weightUp = { delta: diff, kg: Number(last.kg) };
  }
  let luteal = false;
  const info = cycleDayFor(today);
  if (info) luteal = phaseKeyFor(info.day, info.len) === 'luteal';
  const onTrack = meals.length > 0 && !carbMeal && meals.some(m => (m.tags || []).some(t => t === '키토' || t === '저탄'));
  return { phase: dayPhaseOf(now.getHours()), meals, carbMeal, carbRecent, weightUp, luteal, onTrack };
}

let recentNudgePicks = [];   // 이번 실행에서 고른 잔소리 (저장 전에도 겹치지 않게)
function composeNudge(ctx) {
  const c = ctx || nudgeContext();
  /* 최근 잔소리 3개는 다시 고르지 않는다 — 같은 그룹이 연달아 뽑혀도 문장이 겹치지 않게 */
  const recent = [];
  const past = chatStore().messages;
  for (let i = past.length - 1; i >= 0 && recent.length < 3; i--) {
    if (past[i].role === 'nudge' && recent.indexOf(past[i].text) < 0) recent.push(past[i].text);
  }
  for (let i = recentNudgePicks.length - 1; i >= 0 && recent.length < 3; i--) {
    if (recent.indexOf(recentNudgePicks[i]) < 0) recent.push(recentNudgePicks[i]);
  }
  const groups = [];
  if (c.carbMeal && c.carbRecent) groups.push('carb');
  if (c.weightUp) groups.push('weightUp');
  if (!c.meals.length && c.phase !== 'morning') groups.push('noMeal');
  if (c.luteal) groups.push('luteal');
  if (c.carbMeal && !c.carbRecent) groups.push('carb');
  groups.push(c.phase);
  groups.push('common');
  if (c.onTrack) groups.push('onTrack');

  let picked = '';
  let tag = '';
  for (const g of groups) {
    const pool = (NUDGE_LINES[g] || []).filter(t => recent.indexOf(t) < 0);
    if (!pool.length) continue;
    picked = pool[Math.floor(Math.random() * pool.length)];
    tag = g;
    break;
  }
  if (!picked) picked = NUDGE_LINES.common[0];
  recentNudgePicks.push(picked);
  if (recentNudgePicks.length > 6) recentNudgePicks = recentNudgePicks.slice(-6);

  const menu = c.carbMeal ? menuShort(c.carbMeal.menu) : '그거';
  const kg = c.weightUp ? c.weightUp.delta.toFixed(1) : '0.5';
  /* '{menu}는' 은 받침에 맞춰 조사를 붙인다 (라면는 → 라면은) */
  const text = picked
    .replace(/\{menu\}는/g, josa(menu, '은', '는'))
    .replace(/\{menu\}가/g, josa(menu, '이', '가'))
    .replace(/\{menu\}/g, menu)
    .replace(/\{kg\}/g, kg)
    .slice(0, 80);
  return { text, tag };
}

function pushChat(role, text, tag, opts) {
  const chat = chatStore();
  const msg = {
    id: uid(),
    role: CHAT_ROLES.includes(role) ? role : 'reply',
    text: String(text || '').slice(0, 300),
    at: new Date().toISOString(),
    tag: tag || ''
  };
  chat.messages.push(msg);
  if (chat.messages.length > CHAT_KEEP) chat.messages = chat.messages.slice(-CHAT_KEEP);
  save({ auto: !!(opts && opts.auto) });
  renderChat();
  renderNudgeBubble();
  return msg;
}

/* 새 잔소리 — 슬롯을 바꿨을 때만 (강제로 한 마디 더 할 땐 slotKey 없이) */
function addNudge(opts = {}) {
  const { text, tag } = composeNudge();
  const chat = chatStore();
  chat.lastNudgeAt = Date.now();
  if (opts.slotKey) chat.lastSlotKey = opts.slotKey;
  return pushChat('nudge', text, tag, { auto: !!opts.auto });
}

function nudgeTick() {
  const now = new Date();
  const h = now.getHours();
  const key = nudgeSlotKey(now);
  const chat = chatStore();
  if (chat.lastSlotKey === key) return false;
  if (h < NUDGE_AWAKE_FROM || h >= NUDGE_AWAKE_TO) return false;   // 밤에는 새로 걸지 않는다
  addNudge({ slotKey: key, auto: true });
  return true;
}


/* ---------------------------------------------------------
   대꾸 엔진 — API 없이 앱 안에서만 도는 티키타카
   ---------------------------------------------------------
   · 상황: 지금 시간대 · 오늘 식단(탄수 여부·끼니 수) · 최근 체중 증감 · 주기 단계
   · 맥락: 직전 캐릭터 말(tag·내용) · 직전 내 말 · 오늘 대화 턴 수
   · 짧은 추임새(응·아니·아직·ㅋㅋ·ㅠ·몰라·귀찮아·고마워)는 직전 주제를 이어받는다.
   · 최근 답장 10개는 다시 쓰지 않고, 끝에 되묻기를 섞어 대화를 끊지 않는다.
   · 메뉴는 실제 메뉴판(KETO_MENUS + 직접 추가)에서 오늘 안 먹은 것으로 고른다.
   ========================================================= */

/* 음식 이름 — 유혹·식단 대꾸에서 실제 이름을 불러 주려고 길이 긴 것부터 찾는다 */
const FOOD_WORDS = ['떡볶이', '아이스크림', '삼각김밥', '팬케이크', '크루아상', '샌드위치', '고구마', '감자',
  '초콜릿', '마카롱', '스크램블', '오믈렛', '설렁탕', '육개장', '스테이크', '삼겹살', '볶음밥', '비빔밥',
  '김밥', '초밥', '칼국수', '쫄면', '냉면', '우동', '파스타', '피자', '치킨', '과자', '케이크', '도넛',
  '쿠키', '와플', '호떡', '붕어빵', '시리얼', '토스트', '라면', '국수', '만두', '식빵', '빵', '떡', '밥',
  '쌀', '곰탕', '라구', '수육', '목살', '등심', '차돌', '갈비', '찜닭', '족발', '보쌈', '닭', '계란',
  '베이컨', '새우', '연어', '고등어', '삼치', '장어', '치즈', '버터', '아보카도', '두부', '오리',
  '맥주', '소주', '와인', '막걸리', '하이볼', '콜라', '사이다', '주스', '술'];

/* 시간대별로 먼저 권할 메뉴 갈래 */
const MENU_PREFER = {
  morning: ['달걀·치즈', '곁들임', '국물'],
  lunch: ['소고기', '돼지고기', '국물', '닭고기'],
  afternoon: ['달걀·치즈', '곁들임'],
  evening: ['소고기', '돼지고기', '해산물', '국물', '닭고기'],
  night: ['달걀·치즈', '해산물', '곁들임']
};
const WHEN_WORD = { morning: '아침', lunch: '점심', afternoon: '오후', evening: '저녁', night: '야식' };

/* 반박 대꾸 — 앞쪽 규칙부터 적중 수가 많은 쪽을 고른다 */
const REPLY_RULES = [
  {
    key: 'deny',
    words: ['안 먹', '안먹', '못 먹', '안 마셨', '안 마심', '안 했', '안함', '아니', '억울', '굶었'],
    lines: (t) => {
      /* '빵 안 먹었어'처럼 참았다고 말할 때는 같은 tag로 칭찬 쪽으로 받아 준다 */
      const held = /(안|못)\s*(먹|마셨|마심)/.test(t) && !/아니/.test(t);
      if (held) return [
        '안 먹었다고? 그럼 오늘 기록에 그렇게 적어 둬. 말로만 하면 기록이 안 남아',
        '잘 참았네. 그 한 끼는 내일 아침 저울이 말해 줄 거야',
        '좋아, 안 먹은 건 인정. 대신 물은 마셨어?',
        '참은 거 칭찬해. 근데 오늘 남은 끼니는 아직 안 끝났어'
      ];
      return [
        '안 먹었다고? 그럼 이 배는 뭐야',
        '억울하면 기록을 남겨. 오늘 식단 비어 있잖아',
        '안 먹은 게 아니라 안 적은 거지?',
        '그 말 오늘 세 번째야',
        '안 먹었으면 왜 기운이 없어 보여'
      ];
    }
  },
  {
    key: 'defend',
    words: ['곰탕', '고기', '라구', '새우', '삼겹', '계란', '카니보어', '저탄', '키토', '스테이크',
      '연어', '치즈', '버터', '목살', '닭', '수육', '등심', '차돌', '오리', '장어', '아보카도',
      '베이컨', '갈비', '찜닭', '족발', '보쌈', '두부', '설렁탕', '육개장', '스크램블', '오믈렛'],
    lines: [
      '{hit:는} 인정. 근데 옆에 밥그릇은 왜?',
      '{hit:는} 좋아. 그건 내가 뭐라 안 해',
      '{hit:가} 나왔으면 곁들임만 조심해',
      '오, {hit}. 그럼 오늘은 봐줄게',
      '{hit:는} 합격. 디저트만 안 먹으면 완벽',
      '{hit:가} 들어갔으면 단백질은 충분해. 남은 건 물이야',
      '{hit:가} 들어갔으면 저탄고지 맞아. {when}도 그렇게 가'
    ]
  },
  {
    key: 'praise',
    words: ['참았', '클린', '배불러', '성공', '잘했', '버텼', '해냈', '이겼', '굶었', '해봄', '이김'],
    lines: [
      '오, 오늘 좀 하는데. 그럼 {when}까지 버텨 봐',
      '칭찬은 여기까지. 내일 아침이 진짜 시험이야',
      '잘 참았어. 근데 배부르다고 방심하면 안 돼',
      '그 정도면 봐줄 만하지. 대신 기록은 남겨',
      '그래, 그게 저탄고지야. 계속 가',
      '지금 잘하고 있으니까 {main:를} 담아 두고 마무리하자'
    ]
  },
  {
    key: 'alcohol',
    words: ['술', '맥주', '소주', '와인', '한잔', '회식', '막걸리', '안주', '하이볼', '위스키'],
    lines: [
      '술은 안주 때문에 문제야. 안주는 고기로 가',
      '맥주는 액체 빵이야. 내가 만든 말이야',
      '마실 거면 물 한 잔씩 사이에 끼워. 다음 날 저울이 덜 화내',
      '회식은 어쩔 수 없지. 밥만 안 먹으면 돼',
      '한 잔은 괜찮아. 세 잔부터는 기록에 남는 거야'
    ]
  },
  {
    key: 'nightSnack',
    words: ['야식', '밤에', '새벽', '자다가', '자기 전', '밤참', '야식각'],
    lines: [
      '이 시간에 먹으면 내일 아침 저울이 다 말해 줄 거야',
      '야식은 배고파서가 아니라 피곤해서야. 그냥 자',
      '양치했으면 끝이야. 주방 문 닫아',
      '먹어야겠으면 고기 한 조각. 밥은 빼',
      '야식 생각나는 밤엔 물 한 잔 마시고 10분만 버텨'
    ]
  },
  {
    key: 'sweet',
    words: ['단 거', '달달', '달콤', '단게', '단 음식', '당기는', '당겨'],
    lines: [
      '단 거 당기는 건 그 앞에 뭘 먹었기 때문이야. 밥을 줄여',
      '달달한 게 땡기면 다크초콜릿 한 조각. 케이크는 아니야',
      '당길 때는 물부터. 그래도 당기면 계란 하나',
      '단 거 대신 베리 한 줌. 그 정도는 봐줄게',
      '그 당김은 잠이 부족하거나 탄수를 먹어서 와'
    ]
  },
  {
    key: 'carb',
    words: ['빵', '떡볶이', '라면', '국수', '우동', '냉면', '칼국수', '파스타', '피자', '치킨', '과자',
      '초콜릿', '초코', '케이크', '아이스크림', '도넛', '쿠키', '마카롱', '와플', '팬케이크', '밥',
      '쌀', '김밥', '초밥', '떡', '감자', '고구마', '시리얼', '토스트', '샌드위치', '콜라', '사이다',
      '주스', '치팅', '디저트', '먹고 싶', '땡겨', '먹을래'],
    lines: (t, c) => {
      const base = [
        '{food:는} 맛있지. 근데 그거 먹고 나서 배고픈 건 못 참아',
        '지금 {food}? 하루 종일 몸이 탄수로 돌아. 대신 {main:를} 먹어',
        '{food:가} 당기면 {main:로} 대체해. 고기 먹으면 덜 당겨',
        '{food:는} 오늘 이미 먹은 걸로 칠게. {when}은 고기만',
        '한 번은 괜찮아. 두 번은 안 돼. {food:는} 한 번으로 끝',
        '{food} 하나는 봐줄 수 있어. 대신 다음 끼니는 단백질만'
      ];
      if (c.carbMeal && c.carbRecent) {
        base.push('오늘 이미 ' + c.carbMenu + ' 들어갔잖아. {food}까지 가면 답이 없어');
      }
      if (c.meals && c.meals.length === 0) {
        base.push('오늘 기록이 아직 비어 있어. {food} 먹기 전에 한 줄만 적어 봐');
      }
      return base;
    }
  },
  {
    key: 'sorry',
    words: ['미안', '죄송', '잘못했'],
    lines: [
      '미안할 일은 아니야. 다음 끼니를 잘 먹으면 돼',
      '사과는 됐고 기록해. 그게 진짜 반성이야',
      '괜찮아. 한 번 넘어졌다고 끝난 거 아니야'
    ]
  },
  {
    key: 'past',
    words: ['어제', '그저께', '아까', '지난밤', '어젯밤'],
    lines: [
      '어제는 어제고, 오늘 남은 끼니가 진짜야',
      '그 얘기 하면 어제 기록 열어 볼까?',
      '지난 일은 됐고 지금 뭐 먹을지 정하자'
    ]
  },
  {
    key: 'menu',
    words: ['뭐 먹', '뭐먹', '메뉴', '추천', '골라', '뽑아', '배달', '시켜 먹', '뭐 해 먹', '뭐해먹', '저녁 뭐', '점심 뭐', '아침 뭐', '밥 뭐', '메뉴판',
      '저녁은', '점심은', '아침은', '저녁 메뉴', '점심 메뉴', '아침 메뉴'],
    lines: (t, c) => {
      const base = [
        '{main} 어때. 메뉴판 열어서 그대로 담으면 돼',
        '{main} 아니면 {alt}. 둘 중에 하나 골라',
        '{when}은 {main}. 괜찮으면 메뉴판에서 바로 담아',
        '오늘 안 먹은 걸로 골랐어. {main}, 이걸로 가자',
        '고민 길어지면 결국 탄수야. {main}부터 집어',
        '{main:를} 추천해. 대신 밥은 빼고'
      ];
      if (c.meals && c.meals.length === 0) {
        base.push('오늘 아직 아무것도 안 적었네. {main}부터 담고 기록해');
      }
      if (c.carbMeal && c.carbRecent) {
        base.push('오늘 ' + c.carbMenu + ' 들어갔으니 {when}은 {main:로} 확실하게');
      }
      if (c.weightUp) {
        base.push('어제보다 ' + c.kg + 'kg 올랐지? 오늘은 {main:로} 짠 거 없이 가');
      }
      return base;
    }
  },
  {
    key: 'hungry',
    words: ['배고', '출출', '허기', '참는 중', '참고 있', '배꼽'],
    lines: [
      '배고픈 건 참을 수 있어. 심심한 건 못 참지',
      '물 한 잔 마시고 5분만 기다려 봐',
      '배고프면 계란. 탄수는 아니고',
      '진짜 배고픔이면 고기부터 찾을 텐데?',
      '{main:를} 반만 미리 먹어 두면 {when}에 안 터져',
      '배고픈 거랑 심심한 거, 구분하고 있지?'
    ]
  },
  {
    key: 'small',
    words: ['조금', '한 입', '한입', '반만', '살짝', '한 개', '한개', '맛만', '한 조각'],
    lines: [
      '한 입이 쌓이면 한 끼야',
      '한 입은 없어. 입에 들어가면 한 끼야',
      '조금씩 먹다가 오늘 다 먹었지?',
      '그 한 입, 어제도 그랬어',
      '한 입 먹을 거면 {main} 한 조각. 과자는 아니야'
    ]
  },
  {
    key: 'plan',
    words: ['약속', '외식', '모임', '나들이', '여행', '주말에'],
    lines: [
      '외식은 피할 수 없지. 밥·면만 안 시키면 돼',
      '약속 있으면 미리 단백질 먹고 가. 덜 당겨',
      '모임에서 안 먹으면 눈치 보이지. 고기랑 채소 위주로',
      '나가기 전에 물 한 잔. 돌아와서 기록까지가 한 세트야'
    ]
  },
  {
    key: 'later',
    words: ['내일', '다음 주', '다음주', '담부터', '나중에', '월요일', '주말부터'],
    lines: [
      '내일은 오늘의 다른 이름이야',
      '내일부터는 지난주에도 들었어',
      '내일 말고 오늘 {when}부터',
      '그 내일, 몇 번째 미루는 거야?',
      '미루는 동안 체중은 안 미뤄 줘'
    ]
  },
  {
    key: 'giveUp',
    words: ['귀찮', '포기', '망했', '망함', '에라', '지겨', '질려', '그만둘', '때려쳐', '안 할래',
      '놨어', '실패', '망친'],
    lines: (t, c) => {
      const base = [
        '망했다고? 오늘 남은 끼니는 아직 네 편이야',
        '포기하는 순간부터가 진짜 망하는 거야. 다음 끼니만 잡아',
        '귀찮은 거 알아. 그래서 메뉴를 미리 정해 두는 거야. {main}',
        '지겨우면 기록만 해. 한 줄이면 돼',
        '에라 모르겠다? 그 말 하고 나서 제일 먼저 손 가는 게 배달 앱이야'
      ];
      if (c.carbMeal) base.push('오늘 ' + c.carbMenu + ' 들어간 건 알겠어. 근데 하루는 아직 안 끝났어');
      return base;
    }
  },
  {
    key: 'hormone',
    words: ['생리', '황체', '호르몬', '주기', 'PMS', '피엠에스', '생리전'],
    lines: (t, c) => {
      const base = [
        '그 시기엔 다들 그래. 네 의지 문제가 아니야',
        '황체기엔 체중이 올라도 정상. 숫자에 울지 마',
        '그래도 탄수는 참아. 대신 고기를 먹어',
        '호르몬 탓인 건 맞아. 근데 과자는 아니야',
        '이 시기엔 식욕 커지는 거 알아. 그래서 메뉴를 미리 정해 두는 거야',
        '단 거 대신 {main:를} 미리 담아 둬. 그러면 덜 당겨'
      ];
      if (c.cycleLabel) base.push('지금 ' + c.cycleLabel + '. 단 거 대신 {main:를} 담아 둬');
      return base;
    }
  },
  {
    key: 'tired',
    words: ['피곤', '무기력', '우울', '야근', '졸려', '스트레스', '지쳐', '녹초', '힘들', '잠이'],
    lines: [
      '피곤하면 단 거 땡기지. 그래서 미리 정해 두는 거야',
      '그럴 땐 밥보다 잠이야',
      '스트레스 받았으면 먹지 말고 10분만 걸어',
      '힘든 거 알아. 그래도 탄수는 답이 아니야',
      '졸릴 때 단 거 먹으면 30분 뒤에 더 졸려',
      '오늘은 무리하지 마. 대신 물은 챙겨'
    ]
  },
  {
    key: 'move',
    words: ['운동', '걸었', '산책', '계단', '달렸', '헬스', '요가', '스트레칭', '만 보', '만보'],
    lines: [
      '걸었으면 밥은 더 조심해야지',
      '운동했다고 치팅은 없어. 그건 거래가 아니야',
      '좋아, 그럼 오늘은 물까지 챙겨',
      '걸은 거 인정. 근데 {when}은 아직이잖아',
      '운동한 날은 단백질을 더 챙겨. 고기로 가'
    ]
  },
  {
    key: 'drink',
    words: ['커피', '물', '차', '아메리카노', '녹차', '보리차', '탄산수', '물만'],
    lines: [
      '물 좋아. 커피는 두 잔까지야',
      '물 마셨으면 이제 밥 얘기 하자',
      '커피에 시럽 넣었지?',
      '물만 마셨으면 진짜 잘했네',
      '물 마시는 습관이 제일 싸게 먹히는 거야. 계속 해'
    ]
  },
  {
    key: 'weight',
    words: ['체중', '저울', '몸무게', 'kg', '킬로', '살쪘', '살찐', '뚱'],
    lines: [
      '저울은 거짓말 안 해. 어제 뭐 먹었는지 말해 줄까?',
      '숫자 오른 건 부기일 수도 있어. 짠 거부터 줄여',
      '체중은 결과야. 원인은 식단이지',
      '내일 아침 공복에 다시 재 봐',
      '하루 숫자로 판단하지 마. 일주일 흐름으로 봐',
      '무게보다 옷이 먼저 말해 줄 때가 있어'
    ]
  },
  {
    key: 'sleep',
    words: ['자야', '잘 자', '불면', '잠이 안', '밤새', '새벽까지'],
    lines: [
      '그럼 지금 자. 내일 아침 저울이 더 정직해',
      '잠이 안 오면 폰 내려놓고 물 한 잔. 냉장고는 열지 말고',
      '자는 동안이 제일 굶기 편해. 그냥 자',
      '잠 줄이면 단 거 당겨. 오늘은 일찍 자'
    ]
  },
  {
    key: 'sick',
    words: ['아파', '아프', '두통', '속이 안', '체했', '설사', '감기', '병원', '열이', '어지',
      '메스꺼', '토할'],
    lines: [
      '아픈 날은 다이어트고 뭐고 없어. 물이랑 잠',
      '몸이 아프면 탄수도 약이야. 오늘은 회복이 먼저',
      '병원 갈 정도면 가. 식단은 그다음이야',
      '속 안 좋으면 죽이나 면이 낫지. 오늘은 봐줄게'
    ]
  },
  {
    key: 'ask',
    words: ['?', '어때', '괜찮', '먹어도', '될까', '왜', '맞아', '그래?', '어떻게'],
    lines: (t) => {
      if (/왜/.test(t)) return [
        '왜냐면 탄수는 배고픔을 다시 부르거든. 그게 시작이야',
        '왜냐고? 어제 저녁을 떠올려 봐. 답 거기 있어',
        '이유는 하나야. 그게 또 당기니까'
      ];
      if (/(먹어도|괜찮|될까|돼)/.test(t)) return [
        '먹어도 되냐고 물을 때는 이미 답을 알고 있는 거야',
        '괜찮냐고? 지금 네 기록 보면 답 나와 있어',
        '{main:가} 안전해. 그쪽으로 가',
        '한 번은 봐줄게. 대신 다음 끼니는 단백질만'
      ];
      return [
        '어때? 지금 기준으로는 {main} 쪽이 안전해',
        '내 말이 맞냐고? 기록이 맞는 거지. 나는 그걸 읽을 뿐이야',
        '된다 안 된다는 네가 정하는 거야. 대신 결과도 네 거야',
        '그건 네 기록이 답해 줄 거야'
      ];
    }
  },
  {
    key: 'greet',
    words: ['안녕', '뭐해', '심심', '하이', '반가', '왔어', '출근', '퇴근', '일어났'],
    lines: [
      '왔어? 오늘 식단부터 보자',
      '뭐해? 네 기록 보고 있었지',
      '심심하면 메뉴판이나 봐. 배고픈 건지 심심한 건지 확인하게',
      '안녕. 오늘 탄수 몇 번 갔는지부터 말해 봐',
      '왔으면 물 한 잔. 그다음에 밥 얘기'
    ]
  },
  {
    key: 'tease',
    words: ['팩폭', '잔소리', '미워', '싫어', '시끄러', '너 뭐', '누구야', 'AI', '로봇', '똑똑',
      '말 많'],
    lines: [
      '미워해도 돼. {when}에 밥 안 먹으면 나는 조용해져',
      '잔소리 아니야. 네 기록을 읽어 주는 거야',
      '시끄럽다고? 그럼 기록을 안 남기지 그래',
      '나는 그냥 서재에 사는 애야. 너 대신 기록 읽는',
      '팩폭 원하면 더 해 줄 수 있는데, 지금?'
    ]
  },
  {
    key: 'aegyo',
    words: ['좋아해', '사랑', '예뻐', '귀여', '최고', '멋져'],
    lines: [
      '칭찬 감사. 근데 칭찬으로 {when}은 안 넘어가',
      '그 말 들으면 내가 봐줄 것 같지? 기록부터',
      '나보다 네 {when}을 더 사랑해. 메뉴 골라',
      '고마워. 그 마음으로 물 한 잔만'
    ]
  },
  {
    key: 'fast',
    words: ['단식', '굶을', '굶어', '굶는', '한 끼 거를', '스킵', '패스'],
    lines: [
      '굶는 건 답이 아니야. 곁들임만 줄여',
      '단식은 계획이 있을 때만. 즉흥 단식은 폭식 예약이야',
      '한 끼 거르면 다음 끼니에 몰아 먹지? 그게 문제야',
      '굶으면 근육부터 빠져. 고기 먹어'
    ]
  },
  {
    key: 'thanks',
    words: ['고마', '땡큐', 'ㄱㅅ', '고맙'],
    lines: [
      '고맙긴. {when}에 밥 안 먹으면 그걸로 됐어',
      '그 말 들으려고 하는 거 아니야. 근데 기분은 좋네',
      '됐고, 물이나 마셔',
      '고마우면 메뉴판에서 하나 담아'
    ]
  },
  {
    key: 'body',
    words: ['뱃살', '얼굴', '붓', '부어', '핏', '옷이', '거울'],
    lines: [
      '붓는 건 대개 짠 거랑 탄수야. 이틀만 줄여 봐',
      '얼굴이 부으면 물을 줄이는 게 아니라 더 마셔',
      '거울보다 기록을 봐. 기록이 더 정직해',
      '뱃살은 마지막에 빠져. 순서가 그래',
      '옷이 헐렁해지면 그게 진짜야. 저울보다 먼저 와'
    ]
  },
  {
    key: 'idk',
    words: ['몰라', '모르겠', '글쎄'],
    lines: [
      '몰라 하면 내가 정해 줄게. {main}',
      '모르겠으면 메뉴판 열어. 고민 길면 결국 탄수야',
      '글쎄? 그럼 오늘 기록부터 봐. 답 거기 있어'
    ]
  }
];

/* 규칙에 안 걸렸을 때 — 그래도 대화는 이어지게 */
const REPLY_FALLBACK = (t, c) => {
  const base = [
    '그래서 오늘 뭐 먹었는데?',
    '변명은 됐고, {when} 메뉴부터 정해. {main} 어때?',
    '말은 좋아. 기록이 더 좋아',
    '흠. 그럼 지금 뭐 하고 있어?',
    '네 말도 맞아. 근데 탄수는 여전히 아니야',
    '오늘 {n}끼 적었네. 남은 끼니는 어떻게 갈 건데?',
    '{main} 아니면 {alt}. 고민 길어지면 둘 다 안 되니까 빨리 골라'
  ];
  if (c.luteal) base.push('이 시기면 그렇게 나오는 게 당연해. 탄수만 참아');
  if (c.weightUp) base.push('어제보다 ' + c.kg + 'kg 올라 있었어. 오늘은 짠 거 줄이자');
  return base;
};

/* 답장 끝에 가끔 붙이는 되묻기 — 같은 말이 반복되지 않게 최근 답장에서 걸러 낸다 */
const REPLY_TAILS = [
  '그럼 {when}은?',
  '대신 뭐 마실 건데?',
  '메뉴판에서 하나 뽑아 줄까?',
  '오늘 기록은 누가 적어?',
  '물은 마셨어?',
  '지금 배고픈 거야, 심심한 거야?',
  '그래서 {when} 뭐 먹을 거야?',
  '그래서 오늘 어떻게 할 건데?',
  '{main} 어때?',
  '한 줄만 적어 봐'
];

/* 짧은 추임새 — 이건 직전 캐릭터 말의 주제를 이어받는다 */
const ECHO_SETS = [
  { key: 'yes', words: ['응', '엉', 'ㅇㅇ', '어', '그래', '맞아', '맞지', '당연', '콜', '오키', 'ㅇㅋ',
    '네', '넵', '예', '그치', '그렇지', '맞음', '굿', '좋아', '알겠어', '알았어'] },
  { key: 'no', words: ['아니', '아냐', '아니야', '아뇨', '노', '안 그랬', '안그랬', '아니거든',
    '안 했어', '안했어', '못 했어'] },
  { key: 'yet', words: ['아직', '아직은', '아직 안'] },
  { key: 'idk', words: ['몰라', '모르겠', '글쎄', '글쎄다'] },
  { key: 'laugh', words: ['ㅋㅋ', 'ㅎㅎ', '웃겨', 'ㅋㅋㅋ'] },
  { key: 'sigh', words: ['ㅠ', 'ㅜ', '하아', '휴'] },
  { key: 'tired', words: ['귀찮', '귀찮아', '싫어', '싫다', '하기 싫'] },
  { key: 'thanks', words: ['고마워', '고맙', '땡큐', 'ㄱㅅ', '고마'] }
];

/* 직전 캐릭터 말(tag)에 이어 붙이는 대꾸 — yes / no / any(ㅋㅋ·ㅠ·몰라 등) */
const FOLLOW_UP = {
  carb: {
    yes: ['그래, 빵 얘기 여기서 끝. {when}은 고기로 가', '좋아. 그럼 오늘 탄수는 거기까지야. 남은 끼니는 단백질로'],
    no: ['아니면 말고. 그럼 지금 뭐 먹은 건데?', '안 먹었으면 잘했네. {main:를} 담아 둬'],
    yet: ['아직이면 지금 정하자. {main} 어때?', '아직 안 먹었으면 잘됐네. {main:를} 담아 둬'],
    any: ['빵 얘기 나온 김에 정하자. {main} 어때?', '그 얘기 하다가 또 빵 먹지 말고, {main:로} 가']
  },
  menu: {
    yes: ['좋아. 메뉴판에서 {main:를} 담아. 그대로 가는 거야', '그럼 {main}. 지금 담으면 {when}에 고민 안 해도 돼'],
    no: ['그럼 {alt}? 둘 중 하나는 골라야지', '아니면 네가 하나 말해 봐. 내가 봐 줄게'],
    yet: ['아직 안 정했으면 {main:로} 가. 오늘 안 먹은 걸로 골랐어', '아직이면 지금 담아. {main}, 이걸로 가자'],
    any: ['{main} 아니면 {alt}. 이 둘 중에 골라', '메뉴판 열어. 오늘 안 먹은 걸로 골랐어']
  },
  noMeal: {
    yes: ['그래, 지금이라도 적어. 뭐 먹었는지 한 줄이면 돼', '좋아. 기록부터. 안 적으면 오늘 없던 일이 돼'],
    no: ['안 적었으면 지금 적어. 기억날 때', '아니라니. 그럼 오늘 아무것도 안 먹은 거야?'],
    yet: ['아직이면 지금 적어. 뭐 먹은 거 없어?', '아직이라니. 그럼 지금부터 한 줄 적으면 돼'],
    any: ['기록이 없으면 나도 반박할 게 없어. 한 줄만 적어 봐', '오늘 먹은 거 하나만 적자. 그것부터']
  },
  weightUp: {
    yes: ['그래, 숫자는 숫자야. 오늘 짠 거부터 줄여', '응. 물 늘리고 국물은 줄여. 이틀이면 빠져'],
    no: ['그럼 부기겠네. 하루 이틀 보면 알아', '아니면 좋고. 그래도 짠 거는 조심해'],
    any: ['저울 숫자는 하루로 판단하지 마. 흐름으로 봐', '체중은 결과야. 원인은 어제 {when}이지']
  },
  luteal: {
    yes: ['그래, 이 시기엔 다들 그래. 네 의지 문제 아니야', '응. 그래서 지금은 참는 것보다 미리 정해 두는 게 나아'],
    no: ['아니면 더 좋고. 그래도 단 거 당기면 물부터', '그럼 몸이 편한 거지. 오늘은 그대로 가'],
    any: ['이 시기엔 체중이 올라도 정상이야. 숫자에 울지 마', '호르몬이 부르는 단 거, 물로 달래']
  },
  onTrack: {
    yes: ['그래, 오늘 잘 가고 있어. {when}만 그대로', '좋아. 이 흐름 유지하면 저울이 조용해져'],
    no: ['그럼 지금부터 다시 잡으면 돼. 늦지 않았어', '아니면 오늘 남은 끼니가 기회야'],
    any: ['오늘 기록 좋던데. 밥만 안 더하면 완벽이야', '이대로만 가자. 내가 뭐라 할 것도 없네']
  },
  morning: {
    yes: ['좋아. 아침은 계란·베이컨으로 가. 탄수 없이', '그래. 커피만 말고 단백질 하나는 챙겨'],
    no: ['아니면 지금이라도 계란 하나. 그게 점심을 살려', '안 먹었으면 점심에 몰아 먹지 말고 나눠'],
    any: ['아침부터 빵 생각나지? 계란부터 가', '아침 거르면 점심에 몰아 먹어. 조금이라도 챙겨']
  },
  lunch: {
    yes: ['그래. 점심은 고기 위주로, 밥은 반 공기만', '좋아. 국물은 건더기 위주로 먹어'],
    no: ['안 먹었으면 지금 단백질부터. 면은 말고', '점심 걸렀으면 {when}에 몰아 먹지 마'],
    any: ['점심 먹고 졸리면 탄수 탓이야', '식당에서 밥그릇 먼저 비우지 마']
  },
  afternoon: {
    yes: ['그래. 오후엔 물 한 잔, 커피는 한 잔만', '좋아. 간식 대신 물부터'],
    no: ['그럼 지금이라도 물. 3시 습관은 끊어', '아니면 좋고. 대신 냉장고 문은 닫아 둬'],
    any: ['오후 3시에 습관적으로 냉장고 열지?', '단 거 당기는 건 잠이 부족해서야']
  },
  evening: {
    yes: ['그래. {when}은 고기랑 채소로 가', '좋아. 밥은 반 공기, 아니면 아예 빼'],
    no: ['그럼 지금 정해. 배달 앱 켜기 전에', '아니면 뭐 먹을 건데? 지금 말해'],
    any: ['{when} 메뉴 지금 미리 정해 둬. 나중엔 배달 앱 켜게 돼', '{when} 늦게 먹으면 아침에 부어']
  },
  night: {
    yes: ['그래, 그럼 양치하고 주방 문 닫아', '좋아. 물 한 잔만 마시고 자'],
    no: ['안 먹었으면 그걸로 됐어. 이제 자', '아니면 좋고. 내일 아침 저울이 조용하겠네'],
    any: ['이 시간엔 배고픈 게 아니라 피곤한 거야', '야식 생각나면 양치부터 해']
  },
  common: {
    yes: ['그래. 그럼 오늘 남은 끼니만 잘 잡자', '좋아. 말로만 끝내지 말고 기록까지'],
    no: ['아니면 뭔데? 말해 봐, 안 물고 늘어질게', '그럼 지금 상태부터 정리하자'],
    any: ['그래서 오늘 {when}은 뭐야?', '기록부터 보자. 거기 답이 있어']
  },
  hungry: {
    yes: ['그래, 배고픈 거면 계란. 탄수 말고', '좋아. 물 한 잔 먼저, 5분만 기다려'],
    no: ['그럼 심심한 거지. 그건 밥으로 풀면 안 돼', '아니면 물만 마셔. 진짜 배고픔이면 다시 와'],
    any: ['배고픈 거랑 심심한 거, 구분하고 있지?', '{main:를} 반만 먹어 두면 {when}에 안 터져']
  },
  deny: {
    yes: ['그래, 그럼 기록해. 안 적으면 없는 거야', '좋아. 억울하면 적어 둬'],
    no: ['그럼 뭐 먹은 건데? 말해 봐', '아니라니. 오늘 식단 비어 있는데?'],
    any: ['기록이 없으면 반박도 없어', '억울하면 오늘 먹은 거 적어 봐']
  },
  defend: {
    yes: ['그래, 그건 인정. 곁들임만 조심해', '좋아. 옆에 밥그릇만 없으면 완벽'],
    no: ['아니면 뭐? 굶었어?', '안 먹었다고? 그럼 기운은 어디서 나'],
    any: ['고기 먹었으면 됐어. 디저트만 참아', '{when}도 그렇게 가']
  },
  praise: {
    yes: ['그래, 잘했어. 근데 내일 아침이 진짜야', '좋아. 그 정도면 봐줄 만하지'],
    no: ['아니면 뭐야. 뭐 먹었는데?', '칭찬 회수. 뭐 먹었는지 말해'],
    any: ['잘 참았네. 대신 방심은 금지', '그 한 끼가 내일 저울에서 말해 줄 거야']
  },
  giveUp: {
    yes: ['그래, 망한 날도 있지. 다음 끼니만 잡아', '응. 오늘 다 망한 거 아니야. 남은 끼니 있어'],
    no: ['안 망했으면 좋고. 그럼 계속 가', '그럼 뭐가 문제야? 하나만 말해'],
    any: ['포기하는 순간부터가 진짜야. 지금 하나만 정하자', '에라 모르겠다 하면 배달 앱부터 켜지더라']
  },
  tired: {
    yes: ['그래, 피곤하면 단 거 땡기지. 그래서 미리 정하는 거야', '응. 그럴 땐 밥보다 잠이야'],
    no: ['아니면 좋고. 그래도 물은 마셔', '그럼 오늘은 무리하지 마'],
    any: ['힘든 거 알아. 그래도 탄수는 답이 아니야', '10분만 걸어 봐. 냉장고보다 낫다']
  },
  weight: {
    yes: ['그래, 숫자 오른 건 부기일 수도 있어. 짠 거 줄여', '응. 내일 아침 공복에 다시 재 봐'],
    no: ['안 쪘으면 좋고. 흐름만 보면 돼', '그럼 어제 뭐 먹었는지나 보자'],
    any: ['저울은 거짓말 안 해. 어제 {when}이 답이야', '체중은 결과야. 원인은 식단이지']
  },
  hormone: {
    yes: ['그래, 그 시기엔 네 탓 아니야. 대신 탄수만 참아', '응. 체중 올라도 정상이니까 숫자에 울지 마'],
    no: ['아니면 좋고. 몸 상태만 봐', '그럼 오늘 컨디션은 어때'],
    any: ['호르몬 탓인 건 맞아. 근데 과자는 아니야', '이 시기엔 미리 정해 두는 게 제일 편해']
  },
  move: {
    yes: ['그래, 걸었으면 밥은 더 조심', '좋아. 물까지 챙기면 오늘 합격'],
    no: ['안 걸었으면 지금 10분만. 그게 제일 싸', '그럼 {when} 먹고라도 한 바퀴 돌아'],
    any: ['운동했다고 치팅은 없어. 거래가 아니야', '만 보 걸었으면 {when}은 고기로']
  },
  small: {
    yes: ['그래, 한 입. 그게 쌓이면 한 끼야', '좋아. 그 한 입이 오늘로 끝나면 봐줄게'],
    no: ['안 먹었으면 됐어. 그걸로 끝', '그럼 그 얘기는 접자'],
    any: ['한 입은 없어. 입에 들어가면 한 끼야', '조금씩 먹다가 오늘 다 먹지']
  },
  later: {
    yes: ['그래, 내일은 오늘의 다른 이름이야', '응. 내일 말고 오늘 {when}부터'],
    no: ['안 미루면 좋고. 그럼 지금 정하자', '그럼 오늘 뭐 할 건데?'],
    any: ['그 내일, 몇 번째 미루는 거야?', '내일부터는 지난주에도 들었어']
  },
  ask: {
    yes: ['그래, 내 말이 맞아. 기록이 그렇게 말해', '응. 그래서 지금 정하자는 거야'],
    no: ['아니면 네 말이 맞나 보지. 뭐가 달라?', '그럼 어떻게 생각하는데'],
    any: ['왜냐면 탄수는 배고픔을 다시 불러', '답은 네 기록에 있어. 같이 볼까']
  },
  greet: {
    yes: ['그래, 왔으면 오늘 기록부터 보자', '좋아. 오늘 {when}은 뭐야?'],
    no: ['그럼 뭐 하고 있었어?', '아니면 말고. 오늘 먹은 건?'],
    any: ['오늘 탄수 몇 번 갔는지부터 말해 봐', '심심하면 메뉴판이나 봐']
  },
  tease: {
    yes: ['그래, 미워해도 돼. {when}에 밥 안 먹으면 조용해질게', '좋아. 잔소리는 여기까지'],
    no: ['그럼 내가 뭐라 해야 하는데? 기록이 그렇잖아', '아니면 말고. 대신 메뉴는 골라'],
    any: ['나는 그냥 기록 읽는 애야. 네가 쓴 거', '시끄러우면 기록을 안 남기지 그래']
  },
  idk: {
    yes: ['그래, 몰라도 돼. 내가 정해 줄게. {main}', '좋아. {main:를} 담아 두고 생각해'],
    no: ['모르면 메뉴판 열어. 고민 길면 결국 탄수야', '몰라 하지 말고 하나만 골라'],
    any: ['몰라 하면 내가 정해 줄게. {main}', '모르겠으면 메뉴판 열어']
  },
  drink: {
    yes: ['그래, 물 좋아. 커피는 두 잔까지', '좋아. 그 습관이 제일 싸게 먹혀'],
    no: ['안 마셨으면 지금 한 잔. 그것부터', '그럼 물부터 마셔'],
    any: ['물 마셨어? 밥보다 물부터', '커피에 시럽 넣었지?']
  },
  alcohol: {
    yes: ['그래, 마실 거면 물 한 잔씩 사이에 끼워', '좋아. 안주만 고기로'],
    no: ['안 마셨으면 그게 제일 좋아', '그럼 오늘은 물로 가'],
    any: ['술은 다음 날 몸이 붙어. 안주가 문제야', '맥주는 액체 빵이야']
  },
  nightSnack: {
    yes: ['그래, 그럼 양치부터. 그게 제일 빨라', '좋아. 물 한 잔 마시고 10분만 버텨'],
    no: ['안 먹었으면 잘했어. 이제 자', '그럼 주방 문 닫고 들어와'],
    any: ['이 시간엔 배고픈 게 아니라 피곤한 거야', '야식 하나가 내일 아침 저울에 남아']
  },
  generic: {
    yes: ['그래, 그럼 오늘 남은 끼니나 정하자', '좋아. 그 말 믿는다'],
    no: ['아니면 뭔데? 말해 봐', '그럼 지금 상태부터 정리하자'],
    yet: ['아직이면 지금 정하면 돼. {when} 뭐 먹을 거야?', '그럼 지금부터 하자. 기록 한 줄이면 돼'],
    any: ['그래서 오늘 {when}은 뭐야?', '그 말 하러 온 거 아니지. 메뉴 골라']
  }
};

const ECHO_IDK = [
  '몰라 하면 내가 정해 줄게. {main}',
  '모르겠으면 메뉴판 열어. 고민 길어지면 결국 탄수야',
  '글쎄? 그럼 오늘 기록이나 봐. 답 거기 있어',
  '몰라도 돼. 대신 지금 뭐 먹을지는 정하자'
];
const ECHO_LAUGH = [
  'ㅋㅋ 웃지 말고 대답해. 오늘 {when} 뭐 먹을 거야?',
  '웃을 일이야? {when}은 아직 안 정했잖아',
  'ㅋㅋ 좋아, 그 웃음 유지하고 메뉴판에서 하나 골라',
  'ㅋㅋ 넘어가려는 거 다 보여. 기록은?'
];
const ECHO_SIGH = [
  'ㅠ 하지 마. {main:이라도} 담아. 먹고 나면 기분 낫다',
  '울지 말고. 오늘 기록 아직 안 끝났어',
  '그 표정이면 단 거 당기는 거지. 물부터',
  'ㅠㅠ 보여도 밥은 안 된다. 대신 고기'
];
const ECHO_TIRED = [
  '귀찮은 거 알아. 그래서 메뉴 미리 정해 두는 거야. {main}',
  '귀찮으면 기록만 해. 먹은 거 한 줄',
  '그 귀찮음이 결국 배달 앱 켜. 메뉴판부터 열어',
  '하기 싫은 날은 물만 챙겨도 절반은 한 거야'
];
const ECHO_THANKS = [
  '고맙긴. {when}에 밥 안 늘었으면 됐어',
  '고마우면 {when}에 밥 안 먹는 걸로 갚아',
  '됐고, 물 마셔',
  '그 말 들으려고 잔소리하는 거 아니야. 근데 기분은 좋네'
];
const ECHO_DEEP = {
  yes: ['응, 그럼 정한 거야. 메뉴판에서 {main:를} 담아. 말로 끝내면 안 돼',
    '그래. 두 번 말 안 할게. {main}, 지금 담아'],
  no: ['아니면 말고. 대신 지금 뭐 할 건데?', '그럼 안 하는 거지. 기록에도 안 남는 거고'],
  any: ['말은 됐고 행동 하나만 해. 메뉴판 열거나 물 한 잔',
    '이 얘기 세 번째야. 지금 하나만 정하자']
};

/* 같은 말을 두 번 보낼 때 — 대화가 막혔다는 신호로 읽는다 */
const REPLY_REPEAT = [
  '같은 말 또 하네. 그만큼 간절한 거야?',
  '방금 그 말 했어. 나는 기억해',
  '두 번 말할 거면 한 번만 행동해. {main} 어때?',
  '반복하면 통할 줄 알았지? 기록은 안 바뀌어',
  '같은 얘기 두 번은 나도 대답이 똑같아. {when} 메뉴나 정하자',
  '그 말 세 번째면 나도 물러설 데가 없네. {main:로} 가자',
  '같은 말을 반복하는 동안 {when}은 가까워져',
  '한 번 더 하면 나는 {main:를} 대신 담아 줄게'
];

/* ---------- 대화 상태 읽기 ---------- */

/* 캐릭터(잔소리·대꾸)가 마지막으로 한 말 */
function lastThemMsg() {
  const msgs = chatStore().messages;
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role !== 'user') return msgs[i];
  return null;
}
function lastUserMsg() {
  const msgs = chatStore().messages;
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === 'user') return msgs[i];
  return null;
}
const isEchoTag = tag => String(tag || '').indexOf('echo') === 0;

/* 직전 '주제'가 있는 캐릭터 말 — 추임새 답장은 건너뛰고 실제 화제를 찾는다 */
function lastTopicMsg() {
  const msgs = chatStore().messages;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.role === 'user' || isEchoTag(m.tag)) continue;
    return m;
  }
  return null;
}

/* 연속 추임새 깊이 — '응'만 두 번 반복하면 더 구체적으로 밀어붙인다 */
function echoStreak() {
  const msgs = chatStore().messages;
  let n = 0;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.role === 'user') continue;
    if (isEchoTag(m.tag)) { n++; continue; }
    break;
  }
  return n;
}

/* 최근 캐릭터 답장(잔소리 포함) — 같은 문장을 다시 쓰지 않으려고 */
function recentThemTexts(n) {
  const msgs = chatStore().messages;
  const out = [];
  for (let i = msgs.length - 1; i >= 0 && out.length < n; i--) {
    if (msgs[i].role !== 'user') out.push(msgs[i].text);
  }
  return out;
}

/* 오늘 안 먹은 메뉴에서 두 개 — 마지막으로 권한 메뉴는 다시 권하지 않는다 */
let lastMenuIdea = '';
function suggestMenus(c) {
  const eaten = new Set((c.meals || []).map(m => menuShort(m.menu)));
  let pool = allMenus().filter(m => !isCarbMenu(m.name) && !eaten.has(menuShort(m.name)));
  if (!pool.length) pool = allMenus().filter(m => !isCarbMenu(m.name));
  if (!pool.length) pool = allMenus();
  const prefer = MENU_PREFER[c.phase] || [];
  const pref = pool.filter(m => prefer.indexOf(m.cat) >= 0);
  let base = (pref.length ? pref : pool).filter(m => m.name !== lastMenuIdea);
  if (!base.length) base = pool;
  const first = base[Math.floor(Math.random() * base.length)];
  lastMenuIdea = first.name;
  const rest = pool.filter(m => m.key !== first.key && m.name !== first.name);
  const second = rest.length ? rest[Math.floor(Math.random() * rest.length)] : first;
  return { main: stripParen(first.name).replace(/\s+/g, ' ').trim(), alt: stripParen(second.name).replace(/\s+/g, ' ').trim() };
}

/* 문장 안에서 가장 긴 음식 이름 하나 (없으면 빈 문자열) */
function foodIn(t) {
  let found = '';
  for (const w of FOOD_WORDS) {
    if (t.indexOf(w) >= 0 && w.length > found.length) found = w;
  }
  return found;
}

/* 시간대·식단·체중·주기 + 직전 대화 + 추천 메뉴를 한 덩어리로 */
function chatContext(t) {
  const c = nudgeContext();
  const cycle = cycleDayFor(todayStr());
  const cycleLabel = cycle ? `${CYCLE_PHASES[phaseKeyFor(cycle.day, cycle.len)].label} ${cycle.day}일차` : '';
  const idea = suggestMenus(c);
  const josaPairs = { '은': ['은', '는'], '는': ['은', '는'], '이': ['이', '가'], '가': ['이', '가'],
    '을': ['을', '를'], '를': ['을', '를'], '과': ['과', '와'], '와': ['과', '와'], '로': ['으로', '로'],
    '이라도': ['이라도', '라도'] };
  const us = chatStore().messages.filter(m => m.role === 'user');
  const repeat = us.length >= 2 && String(us[us.length - 1].text).trim() === String(us[us.length - 2].text).trim();
  const askedMeal = ['아침', '점심', '저녁', '야식', '간식'].find(w => t.indexOf(w) >= 0);
  return Object.assign(c, {
    text: t,
    food: foodIn(t),
    hit: '',
    main: idea.main,
    alt: idea.alt,
    carbMenu: c.carbMeal ? menuShort(c.carbMeal.menu) : '',
    kg: c.weightUp ? c.weightUp.delta.toFixed(1) : '0.5',
    n: (c.meals || []).length,
    when: askedMeal || WHEN_WORD[c.phase] || '저녁',
    cycleLabel,
    josaPairs,
    repeat,
    turns: us.filter(m => localYmdOf(m.at) === todayStr()).length,
    lastThem: lastThemMsg(),
    lastUser: lastUserMsg()
  });
}

/* {main:를} 같은 토큰을 실제 값으로 — 조사는 받침에 맞춰 붙인다 */
function fillReply(line, c) {
  return String(line == null ? '' : line).replace(/\{(\w+)(?::([은는이가을를과와로]|이라도))?\}/g, (m, key, j) => {
    let v;
    if (key === 'hit') v = c.hit || c.food || '그거';
    else if (key === 'food') v = c.food || c.hit || '그거';
    else v = c[key];
    if (v == null || v === '') return '';
    if (!j) return String(v);
    const p = (c.josaPairs && c.josaPairs[j]) || ['', ''];
    return josa(String(v), p[0], p[1]);
  });
}

/* 최근 답장 10개와 최근 8개 문장 틀을 피해서 한 줄 고르기 (토큰만 바뀐 같은 문장도 반복으로 본다) */
let recentTemplates = [];
function pickChatLine(pool, c, avoidN = 10) {
  const avoid = recentThemTexts(avoidN);
  const last = chatStore().lastReply;
  if (last && avoid.indexOf(last) < 0) avoid.push(last);
  const src = (pool || []).filter(l => recentTemplates.indexOf(l) < 0);
  const from = src.length ? src : (pool || []);
  const filled = from
    .map(l => ({ l, t: fillReply(l, c) }))
    .filter(x => x.t && x.t.indexOf('{') < 0);
  const fresh = filled.filter(x => !avoid.some(a => a === x.t || a.indexOf(x.t) === 0 || x.t.indexOf(a) === 0));
  const list = fresh.length ? fresh : filled;
  if (!list.length) return '';
  const pick = list[Math.floor(Math.random() * list.length)];
  recentTemplates.push(pick.l);
  if (recentTemplates.length > 8) recentTemplates.shift();
  return pick.t;
}

/* 가끔 끝에 되묻기를 붙인다 (이미 물음표가 있으면 안 붙임) */
function withTail(text, c) {
  if (!text || text.indexOf('?') >= 0) return text;
  if (Math.random() >= (c.turns >= 5 ? 0.55 : 0.4)) return text;
  const avoid = recentThemTexts(4);
  const KEYS = ['물', '메뉴판', '기록', '배고', '아침', '점심', '저녁', '야식', '한 줄', '뽑아', '마실', '대신'];
  const tails = REPLY_TAILS.map(x => fillReply(x, c))
    .filter(x => x.indexOf('{') < 0 && !avoid.some(a => a.indexOf(x.replace(/[?.]$/, '')) >= 0))
    .filter(x => !KEYS.some(k => text.indexOf(k) >= 0 && x.indexOf(k) >= 0));
  if (!tails.length) return text;
  const tail = tails[Math.floor(Math.random() * tails.length)];
  if (text.length + tail.length > 130) return text;
  const joiner = /[.!?~]$/.test(text) ? ' ' : '. ';
  return text + joiner + tail;
}

/* 짧은 추임새 판정 */
function echoKeyOf(text) {
  const s = String(text || '').replace(/[\s.,!?~…"'()]/g, '');
  if (!s || s.length > 8) return null;
  if (/^[ㅋㅎ]+$/.test(s)) return 'laugh';
  if (/^[ㅠㅜ]+$/.test(s)) return 'sigh';
  if (/^[ㅋㅎㅠㅜ]+$/.test(s)) return 'sigh';
  if (/^(응|어|네|그래|맞아)+$/.test(s)) return 'yes';
  for (const set of ECHO_SETS) {
    for (const w of set.words) {
      if (s === w.replace(/\s/g, '')) return set.key;
    }
  }
  return null;
}

/* 추임새 → 직전 주제에 이어 붙이는 대꾸 */
function echoReply(t, c) {
  const key = echoKeyOf(t);
  if (!key) return null;
  const prev = c.lastThem;
  if (!prev || !prev.text) return null;
  const streak = echoStreak();
  let pool;
  let tag = 'echo-' + key;
  if (streak >= 2) {
    pool = ECHO_DEEP[key] || ECHO_DEEP.any;
    tag = 'echo-deep';
  } else if (key === 'idk') {
    pool = ECHO_IDK;
  } else if (key === 'laugh') {
    pool = ECHO_LAUGH;
  } else if (key === 'sigh') {
    pool = ECHO_SIGH;
  } else if (key === 'tired') {
    pool = ECHO_TIRED;
  } else if (key === 'thanks') {
    pool = ECHO_THANKS;
  } else {
    const topic = lastTopicMsg() || prev;
    const fu = FOLLOW_UP[topic.tag] || FOLLOW_UP.generic;
    if (key === 'yes') pool = fu.yes || fu.any;
    else if (key === 'yet') pool = fu.yet || fu.no || fu.any;   // '아직'은 아직 안 한 쪽으로
    else pool = fu.no || fu.any;
  }
  const text = withTail(pickChatLine(pool, c, 8), c);
  if (!text) return null;
  chatStore().lastReply = text;
  return { text, tag };
}

function makeReply(raw) {
  const t = String(raw || '').toLowerCase().trim();
  const c = chatContext(t);
  if (!t) return { text: '', tag: 'free' };

  const echo = echoReply(t, c);
  if (echo) return echo;

  if (c.repeat) {
    const rp = pickChatLine(REPLY_REPEAT, c);
    if (rp) {
      const text = withTail(rp, c);
      chatStore().lastReply = text;
      return { text, tag: 'repeat' };
    }
  }

  let best = null;
  let bestScore = 0;
  let bestHit = '';
  for (const rule of REPLY_RULES) {
    let score = 0;
    let hit = '';
    for (const w of rule.words) {
      if (t.includes(w.toLowerCase())) {
        score += 1;
        if (!hit) hit = w;
      }
    }
    if (score > bestScore) { best = rule; bestScore = score; bestHit = hit; }
  }
  c.hit = bestHit;
  const pool = best
    ? (typeof best.lines === 'function' ? best.lines(t, c) : best.lines)
    : REPLY_FALLBACK(t, c);
  const text = withTail(pickChatLine(pool, c), c);
  chatStore().lastReply = text;
  return { text, tag: best ? best.key : 'free' };
}

function sendChat(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  pushChat('user', text);
  const reply = makeReply(text);
  return pushChat('reply', reply.text, reply.tag);
}

const hhmm = iso => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
/* 메시지 시각은 ISO(UTC)로 저장하므로 날짜 구분·오늘 판정은 이 기기 시간대로 바꿔서 본다 */
const localYmdOf = iso => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : ymd(d);
};

function renderChat() {
  const log = $('#chatLog');
  if (!log) return;
  const msgs = chatStore().messages;
  if (!msgs.length) {
    log.innerHTML = '<p class="chat-empty">아직 대화가 없어요.<br>잠시 기다리거나 <b>한 마디 더</b>를 눌러 보세요.</p>';
    return;
  }
  let html = '';
  let lastDate = '';
  for (const m of msgs) {
    const ds = localYmdOf(m.at);
    if (ds && ds !== lastDate) {
      html += `<div class="chat-day">${fmtDate(ds)}</div>`;
      lastDate = ds;
    }
    const mine = m.role === 'user';
    html += `<div class="chat-row ${mine ? 'me' : 'them'}${m.role === 'nudge' ? ' nudge' : ''}">`
      + (mine ? '' : `<span class="chat-ava" aria-hidden="true">${CHAT_FACE_SVG}</span>`)
      + `<div class="chat-bubble"><span class="chat-text">${esc(m.text)}</span>`
      + `<span class="chat-time">${hhmm(m.at)}</span></div></div>`;
  }
  log.innerHTML = html;
  log.scrollTop = log.scrollHeight;
}

function renderNudgeBubble() {
  const el = $('#nudgeBubble');
  if (!el) return;
  const m = latestChatMsg('nudge');
  const fresh = !!(m && localYmdOf(m.at) === todayStr());
  const txt = $('#nudgeText');
  if (!fresh) {
    el.hidden = true;
    el.classList.remove('show');
    return;
  }
  if (txt && txt.textContent !== m.text) txt.textContent = m.text;
  el.hidden = false;
  el.setAttribute('aria-label', `캐릭터: ${m.text} — 눌러서 1:1 대화로`);
  requestAnimationFrame(() => el.classList.add('show'));
}

/* 말풍선 → Diet · 대화 서브탭 */
function openChatView() {
  dietTab = 'chat';
  openView('diet');
  const log = $('#chatLog');
  if (log) log.scrollTop = log.scrollHeight;
}

$('#nudgeBubble').addEventListener('click', openChatView);

$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const ta = $('#chatInput');
  const text = ta.value.trim();
  if (!text) { ta.focus(); return; }
  sendChat(text);
  ta.value = '';
});

$('#chatQuick').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-quick]');
  if (!chip) return;
  sendChat(chip.dataset.quick);
});

$('#chatMore').addEventListener('click', () => {
  addNudge({});
  const log = $('#chatLog');
  if (log) log.scrollTop = log.scrollHeight;
});

/* 데스크톱에서만 Enter 로 전송 (모바일은 줄바꿈·한글 조합 보호) */
$('#chatInput').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  if (!window.matchMedia('(min-width: 900px)').matches) return;
  e.preventDefault();
  $('#chatForm').requestSubmit();
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) nudgeTick();
});

let nudgeTimer = null;
function startNudgeClock() {
  clearInterval(nudgeTimer);
  nudgeTimer = setInterval(() => { nudgeTick(); }, 60 * 1000);
}

/* =========================================================
   ☁️ 기기 간 자동 동기화 (비공개 GitHub Gist)
   ---------------------------------------------------------
   - 서재 기록(state)만 비공개 Gist 에 올린다.
   - 토큰·Gist ID 는 SYNC_KEY 에만 보관해 백업 JSON·공개 저장소와 섞이지 않는다.
   ========================================================= */
const SYNC_KEY = 'walnut-pixel-sync-v1';
const PRE_SYNC_KEY = 'walnut-pixel-library-v1.pre-sync';
const GIST_FILE = 'walnut-pixel-library.json';
const GH_API = 'https://api.github.com';
const PUSH_DELAY = 1200;      // 저장 후 올리기까지 디바운스
const PULL_COOLDOWN = 8000;   // 탭 복귀·포커스 시 확인 최소 간격
const SYNC_ARRAYS = ['todos', 'events', 'shopping', 'ideas', 'videos', 'meals', 'weights', 'menus', 'links'];

class SyncError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SyncError';
    this.code = code;
  }
}

function emptySync() {
  return { token: '', gistId: '', lastSyncAt: null, lastPullAt: 0, deviceId: uid() };
}

function loadSync() {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (!raw) return emptySync();
    const p = JSON.parse(raw) || {};
    return {
      token: typeof p.token === 'string' ? p.token : '',
      gistId: typeof p.gistId === 'string' ? p.gistId : '',
      lastSyncAt: typeof p.lastSyncAt === 'string' ? p.lastSyncAt : null,
      lastPullAt: Number(p.lastPullAt) || 0,
      deviceId: typeof p.deviceId === 'string' && p.deviceId ? p.deviceId : uid()
    };
  } catch (e) {
    console.warn('동기화 설정을 읽지 못했어요.', e);
    return emptySync();
  }
}

let sync = loadSync();
let syncStatus = 'off';       // off | idle | syncing | ok | error | offline
let syncStatusMsg = '';
let syncBusy = false;
let syncDirty = false;
let syncApplying = false;
let pushTimer = null;
let lastPullAttempt = 0;

const isConnected = () => !!(sync.token && sync.gistId);
const tsOf = iso => {
  const t = Date.parse(iso || '');
  return isFinite(t) ? t : 0;
};
const remoteIsNewer = remote => tsOf(remote && remote.updatedAt) > tsOf(state.updatedAt);
const isLocalPristine = () => !localTouch;
const SYNC_LABELS = { off: '연결 안 됨', idle: '연결됨', syncing: '동기화 중', ok: '동기화됨', error: '동기화 오류', offline: '오프라인' };

function saveSync() {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(sync));
  } catch (e) {
    console.warn('동기화 설정을 저장하지 못했어요.', e);
  }
}

function fmtWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const h24 = d.getHours();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${h24 < 12 ? '오전' : '오후'} ${h24 % 12 || 12}:${pad2(d.getMinutes())}`;
}

function setSyncStatus(next, msg) {
  syncStatus = next;
  if (typeof msg === 'string') syncStatusMsg = msg;
  else if (next !== 'error' && next !== 'offline') syncStatusMsg = '';
  renderSyncUI();
}

function markSynced() {
  sync.lastSyncAt = new Date().toISOString();
  sync.lastPullAt = Date.now();
  saveSync();
  setSyncStatus('ok');
}

function renderSyncUI() {
  const connected = isConnected();
  const pill = $('#syncPill');
  if (pill) {
    const label = SYNC_LABELS[syncStatus] || '';
    pill.hidden = !(connected && syncStatus !== 'off');
    pill.classList.toggle('is-syncing', syncStatus === 'syncing');
    pill.classList.toggle('is-error', syncStatus === 'error');
    pill.classList.toggle('is-offline', syncStatus === 'offline');
    pill.classList.toggle('is-ok', syncStatus === 'ok' || syncStatus === 'idle');
    const txt = pill.querySelector('.sync-pill-text');
    if (txt) txt.textContent = label;
    pill.setAttribute('aria-label', `동기화 상태: ${label}${syncStatusMsg ? ' — ' + syncStatusMsg : ''}`);
    pill.title = syncStatusMsg || (syncStatus === 'ok' && sync.lastSyncAt ? `마지막 ${fmtWhen(sync.lastSyncAt)}` : label);
  }

  const box = $('#syncStatusText');
  if (box) {
    let text = '';
    let cls = '';
    if (!connected) text = '연결되지 않음 · 지금은 이 기기에만 저장돼요.';
    else if (syncStatus === 'syncing') text = '동기화 중…';
    else if (syncStatus === 'error') { text = `오류 · ${syncStatusMsg}`; cls = ' is-error'; }
    else if (syncStatus === 'offline') { text = '오프라인 · 온라인이 되면 자동으로 맞춰요.'; cls = ' is-offline'; }
    else if (sync.lastSyncAt) { text = `동기화됨 · 마지막 ${fmtWhen(sync.lastSyncAt)}`; cls = ' is-ok'; }
    else text = '연결됨 · 동기화를 기다리는 중이에요.';
    box.textContent = text;
    box.className = 'sync-status' + cls;
  }

  const pullBtn = $('#btnSyncPull');
  const pushBtn = $('#btnSyncPush');
  const discBtn = $('#btnSyncDisconnect');
  const copyBtn = $('#syncGistCopy');
  if (pullBtn) pullBtn.disabled = !connected;
  if (pushBtn) pushBtn.disabled = !connected;
  if (discBtn) discBtn.hidden = !connected;
  if (copyBtn) copyBtn.disabled = !sync.gistId;
  const restoreBtn = $('#btnSyncRestore');
  if (restoreBtn) {
    let hasBackup = false;
    try { hasBackup = !!localStorage.getItem(PRE_SYNC_KEY); } catch (e) { /* 저장소 접근 실패 */ }
    restoreBtn.hidden = !hasBackup;
  }
}

function handleSyncError(e, opts) {
  const o = opts || {};
  const msg = (e && e.message) ? e.message : '동기화에 실패했어요.';
  console.warn('동기화 실패', e);
  if (e && e.code === 'network') {
    setSyncStatus('offline', msg);
    return;
  }
  setSyncStatus('error', msg);
  if (!o.silent && !o.auto) showToast(msg);
}

/* GitHub REST API — 캐시를 타지 않도록 no-store 로 항상 새로 확인한다 */
async function ghRequest(path, init) {
  const opts = init || {};
  const headers = {
    'Accept': 'application/vnd.github+json',
    'Authorization': `Bearer ${sync.token}`
  };
  if (opts.body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(GH_API + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body,
      cache: 'no-store',
      credentials: 'omit'
    });
  } catch (e) {
    throw new SyncError('network', '네트워크에 연결하지 못했어요. 연결된 뒤 다시 시도해 주세요.');
  }
  if (!res.ok) {
    let detail = '';
    try {
      const j = await res.json();
      if (j && j.message) detail = String(j.message);
    } catch (e) { /* 본문 없음 */ }
    const known = {
      401: '토큰이 올바르지 않거나 만료됐어요 (401).',
      403: '권한이 없거나 호출 한도를 넘었어요 (403). 토큰에 gist 권한이 있는지 확인해 주세요.',
      404: 'Gist를 찾을 수 없어요 (404). Gist ID를 확인해 주세요.',
      422: 'Gist 요청을 처리하지 못했어요 (422).'
    };
    throw new SyncError(res.status, `${known[res.status] || `GitHub 응답 오류 (${res.status}).`}${detail ? ' ' + detail : ''}`);
  }
  try {
    return await res.json();
  } catch (e) {
    return null;
  }
}

/* Gist 파일 내용 → 서재 state (형식이 다르면 데이터를 건드리지 않는다) */
function parseRemote(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new SyncError('format', 'Gist 안의 파일을 읽지 못했어요. 서재 백업 형식이 아니에요.');
  }
  if (!data || typeof data !== 'object') throw new SyncError('format', 'Gist 안의 파일이 서재 백업 형식이 아니에요.');
  if (!SYNC_ARRAYS.some(k => Array.isArray(data[k])) && !(data.cycle && typeof data.cycle === 'object')) {
    throw new SyncError('format', 'Gist 안의 파일이 서재 백업 형식이 아니에요.');
  }
  const next = emptyState();
  for (const k of SYNC_ARRAYS) next[k] = Array.isArray(data[k]) ? data[k] : [];
  next.cycle = normalizeCycle(data.cycle);
  next.dietChat = normalizeChat(data.dietChat);
  next.seeded = data.seeded !== false;
  next.updatedAt = typeof data.updatedAt === 'string' ? data.updatedAt : null;
  return next;
}

async function gistState(gist) {
  const file = gist && gist.files ? gist.files[GIST_FILE] : null;
  if (!file) return null;
  let content = typeof file.content === 'string' ? file.content : '';
  if (file.truncated && file.raw_url) {
    try {
      const raw = await fetch(file.raw_url, { cache: 'no-store', headers: { 'Authorization': `Bearer ${sync.token}` } });
      if (raw.ok) content = await raw.text();
    } catch (e) {
      throw new SyncError('network', 'Gist 파일을 내려받지 못했어요. 연결된 뒤 다시 시도해 주세요.');
    }
  }
  if (!content.trim()) return null;
  return parseRemote(content);
}

async function createGist() {
  state.updatedAt = new Date().toISOString();
  save({ fromRemote: true });
  return ghRequest('/gists', {
    method: 'POST',
    body: JSON.stringify({
      description: 'walnut-pixel-library · 월넛 픽셀 서재 자동 동기화',
      public: false,
      files: { [GIST_FILE]: { content: JSON.stringify(state) } }
    })
  });
}

/* 원격 기록 반영 — 이전 이 기기 기록은 첫 반영 때 한 번만 따로 보관한다 */
function applyRemote(remote) {
  if (JSON.stringify(state) === JSON.stringify(remote)) {
    if (remote.updatedAt) {
      state.updatedAt = remote.updatedAt;
      save({ fromRemote: true });
    }
    return false;
  }
  try {
    if (!localStorage.getItem(PRE_SYNC_KEY) && localStorage.getItem(STORE_KEY)) {
      localStorage.setItem(PRE_SYNC_KEY, JSON.stringify(state));
    }
  } catch (e) {
    console.warn(e);
  }
  syncApplying = true;
  state = remote;
  save({ fromRemote: true });
  syncApplying = false;
  syncDirty = false;
  renderAll();
  return true;
}

function schedulePush() {
  if (!isConnected() || syncApplying) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { pushNow({ silent: true }); }, PUSH_DELAY);
}

async function pushNow(opts) {
  const o = opts || {};
  if (!isConnected()) {
    if (!o.silent) showToast('먼저 토큰과 Gist ID를 연결해 주세요');
    return false;
  }
  if (syncBusy) return false;
  if (!navigator.onLine) {
    syncDirty = true;
    setSyncStatus('offline');
    return false;
  }
  clearTimeout(pushTimer);
  syncBusy = true;
  setSyncStatus('syncing');
  try {
    state.updatedAt = new Date().toISOString();
    save({ fromRemote: true });
    await ghRequest(`/gists/${encodeURIComponent(sync.gistId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ files: { [GIST_FILE]: { content: JSON.stringify(state) } } })
    });
    syncDirty = false;
    markSynced();
    if (!o.silent) showToast('서재 기록을 Gist에 올렸어요');
    return true;
  } catch (e) {
    handleSyncError(e, o);
    return false;
  } finally {
    syncBusy = false;
  }
}

async function pullNow(opts) {
  const o = opts || {};
  if (!isConnected()) {
    if (!o.silent && !o.auto) showToast('먼저 토큰과 Gist ID를 연결해 주세요');
    return false;
  }
  if (syncBusy) return false;
  if (!navigator.onLine) {
    setSyncStatus('offline');
    return false;
  }
  if (o.auto) {
    const now = Date.now();
    if (now - lastPullAttempt < PULL_COOLDOWN) return false;
    lastPullAttempt = now;
  }

  syncBusy = true;
  setSyncStatus('syncing');
  let action = 'same';
  let changed = false;
  try {
    const gist = await ghRequest(`/gists/${encodeURIComponent(sync.gistId)}`);
    const remote = await gistState(gist);
    if (!remote) action = 'push';
    else if (remoteIsNewer(remote) || isLocalPristine()) {
      changed = applyRemote(remote);
      action = 'pulled';
    } else {
      action = syncDirty ? 'push' : 'same';
    }
  } catch (e) {
    syncBusy = false;
    handleSyncError(e, o);
    return false;
  }
  syncBusy = false;

  if (action === 'push') return pushNow({ silent: !!o.auto || !!o.silent });
  markSynced();
  if (changed && !o.auto && !o.silent) showToast('Gist의 최신 기록을 불러왔어요');
  return true;
}

async function connectSync() {
  const tokenEl = $('#syncToken');
  const gistEl = $('#syncGistId');
  const token = tokenEl.value.trim();
  const gistId = gistEl.value.trim();
  if (!token) {
    setSyncStatus('error', 'GitHub 토큰을 먼저 넣어 주세요.');
    showToast('GitHub 토큰을 먼저 넣어 주세요.');
    tokenEl.focus();
    return;
  }
  if (/\s/.test(token)) {
    setSyncStatus('error', '토큰에 공백이 들어 있어요. 다시 붙여 넣어 주세요.');
    showToast('토큰에 공백이 들어 있어요. 다시 붙여 넣어 주세요.');
    tokenEl.focus();
    return;
  }
  if (gistId && !/^[A-Za-z0-9]+$/.test(gistId)) {
    setSyncStatus('error', 'Gist ID는 영문·숫자 조합이에요.');
    showToast('Gist ID는 영문·숫자 조합이에요.');
    gistEl.focus();
    return;
  }
  if (syncBusy) return;

  sync.token = token;
  sync.gistId = gistId;
  saveSync();
  syncBusy = true;
  setSyncStatus('syncing');
  try {
    if (!gistId) {
      /* 첫 기기: 토큰만 있으면 비공개 Gist 를 만들어 ID 를 자동 저장한다 */
      const created = await createGist();
      if (!created || !created.id) throw new SyncError('format', 'Gist를 만들었지만 ID를 받지 못했어요. 다시 시도해 주세요.');
      sync.gistId = created.id;
      gistEl.value = created.id;
      saveSync();
      syncDirty = false;
      markSynced();
      showToast('비공개 Gist를 만들었어요. 다른 기기에는 이 Gist ID를 넣어 주세요.');
      return;
    }

    /* 두 번째 기기: 원격을 먼저 확인하고 더 최신인 쪽을 남긴다 */
    const remote = await gistState(await ghRequest(`/gists/${encodeURIComponent(gistId)}`));
    if (remote && !isLocalPristine() && !remoteIsNewer(remote)) {
      syncBusy = false;
      await pushNow({});
      return;
    }
    if (remote) {
      const changed = applyRemote(remote);
      markSynced();
      showToast(changed ? 'Gist의 기록을 이 기기에 불러왔어요' : '이미 같은 기록이에요');
      return;
    }
    syncBusy = false;
    await pushNow({});
  } catch (e) {
    handleSyncError(e, {});
  } finally {
    syncBusy = false;
  }
}

/* 동기화로 기록을 덮어쓰기 전, 이 기기에 있던 기록을 한 번만 따로 보관해 두고 되살린다 */
function restorePreSync() {
  let raw = null;
  try { raw = localStorage.getItem(PRE_SYNC_KEY); } catch (e) { /* 접근 실패 */ }
  if (!raw) { showToast('되살릴 기록이 없어요'); renderSyncUI(); return; }
  if (!window.confirm('동기화 전에 이 기기에 있던 기록으로 되돌릴까요?\n지금 화면의 기록이 바뀌고, Gist에는 자동으로 올리지 않아요.')) return;
  let next;
  try {
    next = parseRemote(raw);
  } catch (e) {
    showToast('되살릴 기록을 읽지 못했어요');
    return;
  }
  next.updatedAt = new Date().toISOString();
  state = next;
  save({ fromRemote: true });
  syncDirty = false;
  renderAll();
  showToast('동기화 전 기록으로 되돌렸어요. Gist에 올리려면 [올리기]를 눌러 주세요.');
}

function disconnectSync() {
  if (!window.confirm('이 기기의 동기화 연결을 끊을까요?\nGist에 올린 기록과 이 기기의 기록은 그대로 남아요. 다시 연결하려면 토큰을 새로 넣어야 해요.')) return;
  clearTimeout(pushTimer);
  sync = emptySync();
  saveSync();
  syncDirty = false;
  syncBusy = false;
  $('#syncToken').value = '';
  $('#syncGistId').value = '';
  setSyncStatus('off');
  showToast('동기화 연결을 끊었어요');
}

function initSync() {
  if (sync.token) $('#syncToken').value = sync.token;
  if (sync.gistId) $('#syncGistId').value = sync.gistId;
  setSyncStatus(isConnected() ? 'idle' : 'off');
  if (isConnected()) pullNow({ auto: true });
}

$('#syncTokenToggle').addEventListener('click', () => {
  const el = $('#syncToken');
  const btn = $('#syncTokenToggle');
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  btn.textContent = show ? '숨기기' : '보기';
  btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  btn.setAttribute('aria-label', show ? '토큰 숨기기' : '토큰 보기');
});

$('#syncGistCopy').addEventListener('click', async () => {
  const id = ($('#syncGistId').value || sync.gistId || '').trim();
  if (!id) { showToast('복사할 Gist ID가 아직 없어요'); return; }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(id);
    } else {
      const el = $('#syncGistId');
      el.select();
      document.execCommand('copy');
    }
    showToast('Gist ID를 복사했어요');
  } catch (e) {
    showToast('복사하지 못했어요. 입력칸을 길게 눌러 복사해 주세요.');
  }
});

$('#btnSyncConnect').addEventListener('click', connectSync);
$('#btnSyncPull').addEventListener('click', () => { pullNow({}); });
$('#btnSyncPush').addEventListener('click', () => { pushNow({}); });
$('#btnSyncDisconnect').addEventListener('click', disconnectSync);
$('#btnSyncRestore').addEventListener('click', restorePreSync);

/* 자동 확인: 앱 시작 · 탭 복귀(focus/visibilitychange) · 네트워크 복구 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !isConnected()) return;
  pullNow({ auto: true });
});
window.addEventListener('focus', () => {
  if (isConnected()) pullNow({ auto: true });
});
window.addEventListener('online', () => {
  if (!isConnected()) return;
  lastPullAttempt = 0;
  pullNow({ auto: true });
});

/* =========================================================
   설정 · 백업
   ========================================================= */
$('#btnSettings').addEventListener('click', () => {
  updateBadges();
  renderSyncUI();
  openModal($('#settingsModal'));
});

$('#btnExport').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `walnut-library-${todayStr().replace(/-/g, '')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  showToast('백업 파일을 내보냈어요');
});

$('#btnImport').addEventListener('click', () => $('#importFile').click());

$('#importFile').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object') throw new Error('형식이 달라요');
      const keys = ['todos', 'events', 'shopping', 'ideas', 'videos', 'meals', 'weights', 'menus', 'links'];
      if (!keys.some(k => Array.isArray(data[k])) && !(data.cycle && typeof data.cycle === 'object')) throw new Error('서재 백업이 아니에요');
      if (!window.confirm('지금 서재 기록을 이 백업 파일로 바꿀까요?\n지금 기록은 사라지고 파일 내용으로 채워져요.')) return;
      const next = emptyState();
      for (const k of keys) {
        if (Array.isArray(data[k])) next[k] = data[k];
      }
      next.cycle = normalizeCycle(data.cycle);
      next.dietChat = normalizeChat(data.dietChat);
      state = next;
      save();
      renderAll();
      closeModal($('#settingsModal'));
      showToast('백업을 불러왔어요');
    } catch (err) {
      console.warn(err);
      showToast('이 파일은 서재 백업 형식이 아니에요');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

$('#btnReset').addEventListener('click', () => {
  if (!window.confirm('서재의 모든 기록을 지울까요? 되돌릴 수 없어요. (백업 파일이 있으면 나중에 복원할 수 있어요)')) return;
  state = emptyState();
  save();
  renderAll();
  closeModal($('#settingsModal'));
  showToast('서재를 비웠어요');
});

/* =========================================================
   오늘의 서재 카드
   ========================================================= */
function renderNote() {
  const t = todayStr();
  $('#todayLabel').textContent = fmtDate(t);
  $('#noteDate').textContent = fmtDate(t);
  const evs = eventsOn(t);
  const list = $('#noteEvents');
  if (evs.length === 0) {
    list.innerHTML = '<li class="none">오늘은 적어 둔 일정이 없어요.</li>';
  } else {
    list.innerHTML = evs.slice(0, 4).map(e => `<li class="${e.done ? 'done' : ''}">${esc(e.text)}</li>`).join('');
  }
}

/* =========================================================
   픽셀 방 (room.js)
   ========================================================= */
room = window.WalnutRoom.create(document.getElementById('room'));

document.addEventListener('visibilitychange', () => {
  if (document.hidden) room.pause();
  else if (currentView === 'room') room.start();
});

/* =========================================================
   곰인형 대화
   ========================================================= */
const bearLines = {
  chair: [
    '오늘도 파이팅! 🧸',
    '여기 앉아서 잠깐 쉬어 가~',
    '하나만 해도 오늘 잘한 거야!',
    '물 한 잔 마시는 거 잊지 마!'
  ],
  shelf: [
    '서재 지킴이 곰이에요!',
    '책장 위에서 다 보고 있어요 👀',
    '오늘 기분은 어때요?'
  ],
  rug: [
    '쿨쿨... 러그가 제일 좋아요',
    '같이 낮잠 잘래요?',
    '바닥이 따뜻해요 🌰'
  ]
};
const bearIndex = { chair: 0, shelf: 0, rug: 0 };
let bubbleTimer = null;

function speakBear(name, anchor) {
  const lines = bearLines[name];
  const text = lines[bearIndex[name] % lines.length];
  bearIndex[name] += 1;
  const bubble = $('#bubble');
  bubble.textContent = text;
  const atRight = anchor.left > 72;
  bubble.classList.toggle('at-right', atRight);
  if (atRight) {
    bubble.style.left = 'auto';
    bubble.style.right = '2%';
  } else {
    bubble.style.left = anchor.left + '%';
    bubble.style.right = 'auto';
  }
  bubble.style.top = anchor.top + '%';
  bubble.classList.add('show');
  room.hopBear(name);
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2600);
}

$('#bearChair').addEventListener('click', () => speakBear('chair', { left: 78, top: 49 }));
$('#bearShelf').addEventListener('click', () => speakBear('shelf', { left: 94, top: 13 }));
$('#bearRug').addEventListener('click', () => speakBear('rug', { left: 57, top: 82 }));

/* =========================================================
   초기화
   ========================================================= */
function renderAll() {
  renderTodos();
  renderCalendar();
  renderShopping();
  renderIdeas();
  renderVideos();
  renderLinks();
  renderDiet();
  renderNote();
  renderNudgeBubble();
  updateBadges();
}

renderAll();
openView('room');
room.start();
initSync();

/* 2~3시간마다 책상 앞 캐릭터가 한 마디 — 처음 열 때도 한 번 확인한다 */
nudgeTick();
startNudgeClock();

// 서비스 워커
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW 등록 실패', err));
  });
}
