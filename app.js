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
    safe.updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;
    return safe;
  } catch (e) {
    console.warn('저장된 기록을 읽지 못했어요.', e);
    return sampleState();
  }
}

let state = loadState();

/* 저장할 때마다 updatedAt(ISO)을 남겨 로컬·원격 Gist 의 최신본을 비교한다.
   fromRemote: 동기화로 받아온 기록을 그대로 덮어쓸 때 (타임스탬프를 새로 찍지 않고 푸시도 하지 않음) */
function save(opts) {
  const fromRemote = !!(opts && opts.fromRemote);
  if (!fromRemote) state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn(e);
    showToast('저장 공간이 가득 찼어요. 썸네일을 줄이거나 백업 후 정리해 주세요.');
  }
  if (!fromRemote) {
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
  renderMeals();
  renderMenuBoard();
  renderWeights();
  renderCycle();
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
const isLocalPristine = () => localStorage.getItem(STORE_KEY) === null;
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
  updateBadges();
}

renderAll();
openView('room');
room.start();
initSync();

// 서비스 워커
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW 등록 실패', err));
  });
}
