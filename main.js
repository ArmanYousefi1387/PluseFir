/* =========================================================
   1. CONFIGURATION
========================================================= */
const CONFIG = {
  dbName: 'peishran_db',
  dbVersion: 1,
  stores: ['programs', 'days', 'exercises', 'media', 'history'],
  weekdaysFa: ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'],
  weekdaysShortFa: ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'],
  jalaliMonths: ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'],
  colors: ['#2F6FED','#2FB86A','#F5A524','#F0555A','#8B5CF6','#0EA5B7','#EC4899','#64748B'],
  icons: ['💪','🏋️','🏃','🦵','🔥','⚡','🧘','🚴','🥊','🤸'],
  motivations: [
    'بهترین نسخه‌ی خودت را همین امروز بساز.',
    'پیشرفت کوچک هم پیشرفت است.',
    'بدنت را برای زندگی‌ای که می‌خواهی بساز.',
    'ثبات، رمز موفقیت واقعی است.',
    'امروز تلاش کن، فردا افتخار کن.',
    'هر تمرین یک قدم به هدف نزدیک‌تر است.',
    'انضباط یعنی انتخاب بین آنچه می‌خواهی حالا و آنچه بیشتر می‌خواهی.'
  ]
};

/* =========================================================
   2. UTILITIES
========================================================= */
const Utils = {
  uid: () => 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9),
  now: () => Date.now(),
  faDigits: (n) => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]),
  pad2: (n) => String(n).padStart(2, '0'),
  formatDuration(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${Utils.pad2(m)}:${Utils.pad2(s)}`;
  },
  escapeHTML(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  vibrate(ms) {
    try {
      if (Settings.get('vibrate', true) && navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  },
  clamp: (v, a, b) => Math.min(Math.max(v, a), b),
  sameDay(ts1, ts2) {
    const a = new Date(ts1), b = new Date(ts2);
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  },
  dayStart(ts) {
    const d = new Date(ts); d.setHours(0,0,0,0); return d.getTime();
  }
};

/* ---- Jalali (Persian) calendar conversion ---- */
const Jalali = {
  toJalali(gy, gm, gd) {
    const g_d_m = [0,31,59,90,120,151,181,212,243,273,304,334];
    let jy = (gy <= 1600) ? 0 : 979;
    gy -= (gy <= 1600) ? 621 : 1600;
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) +
      Math.floor((gy2 + 399) / 400) - 80 + gd + g_d_m[gm - 1];
    jy += 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return [jy, jm, jd];
  },
  toGregorian(jy, jm, jd) {
    jy += 1595;
    let days = -355668 + (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    let gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    let gd = days + 1;
    const sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm;
    for (gm = 0; gm < 13; gm++) {
      if (gd <= sal_a[gm]) break;
      gd -= sal_a[gm];
    }
    return [gy, gm, gd];
  },
  isLeap(jy) {
    return this.toGregorian(jy + 1, 1, 1)[0] - this.toGregorian(jy, 1, 1)[0] === 365 ? false : true;
  },
  monthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    // month 12
    const nextY = this.toGregorian(jy, 1, 1);
    const thisY = this.toGregorian(jy, 12, 30);
    return 29; // approx, safe default; leap handled via daysInMonth check below
  },
  daysInMonth(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const g1 = this.toGregorian(jy, 1, 1);
    const g2 = this.toGregorian(jy + 1, 1, 1);
    const d1 = new Date(g1[0], g1[1]-1, g1[2]);
    const d2 = new Date(g2[0], g2[1]-1, g2[2]);
    const totalDays = Math.round((d2 - d1) / 86400000);
    return totalDays - (5*31 + 6*30);
  },
  fromTimestamp(ts) {
    const d = new Date(ts);
    return this.toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  },
  toTimestamp(jy, jm, jd) {
    const [gy, gm, gd] = this.toGregorian(jy, jm, jd);
    return new Date(gy, gm - 1, gd).getTime();
  },
  weekdayIndex(ts) {
    // Saturday = 0 ... Friday = 6
    const d = new Date(ts).getDay(); // Sunday=0
    return (d + 1) % 7;
  }
};

/* =========================================================
   3. LOCALSTORAGE MANAGER
========================================================= */
const LS = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('pw_' + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem('pw_' + key, JSON.stringify(val)); } catch (e) {}
  }
};

const Settings = {
  defaults: { theme: 'light', animations: true, username: 'کاربر', defaultRest: 60, vibrate: true, lastPage: 'home', statsRange: 'week' },
  data: null,
  load() { this.data = Object.assign({}, this.defaults, LS.get('settings', {})); return this.data; },
  get(key, fb) { if (!this.data) this.load(); return this.data[key] !== undefined ? this.data[key] : fb; },
  set(key, val) { if (!this.data) this.load(); this.data[key] = val; LS.set('settings', this.data); }
};

/* =========================================================
   4. INDEXEDDB MANAGER
========================================================= */
const DB = {
  db: null,
  open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(CONFIG.dbName, CONFIG.dbVersion);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('programs')) db.createObjectStore('programs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('days')) db.createObjectStore('days', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('exercises')) db.createObjectStore('exercises', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id' });
      };
      req.onsuccess = (e) => { this.db = e.target.result; resolve(this.db); };
      req.onerror = (e) => reject(e);
    });
  },
  tx(store, mode = 'readonly') {
    return this.db.transaction(store, mode).objectStore(store);
  },
  getAll(store) {
    return new Promise((resolve, reject) => {
      try {
        const req = this.tx(store).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = (e) => reject(e);
      } catch (e) { reject(e); }
    });
  },
  get(store, id) {
    return new Promise((resolve, reject) => {
      try {
        const req = this.tx(store).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = (e) => reject(e);
      } catch (e) { reject(e); }
    });
  },
  put(store, obj) {
    return new Promise((resolve, reject) => {
      try {
        const req = this.tx(store, 'readwrite').put(obj);
        req.onsuccess = () => resolve(obj);
        req.onerror = (e) => reject(e);
      } catch (e) { reject(e); }
    });
  },
  delete(store, id) {
    return new Promise((resolve, reject) => {
      try {
        const req = this.tx(store, 'readwrite').delete(id);
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e);
      } catch (e) { reject(e); }
    });
  },
  clear(store) {
    return new Promise((resolve, reject) => {
      try {
        const req = this.tx(store, 'readwrite').clear();
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e);
      } catch (e) { reject(e); }
    });
  }
};

/* =========================================================
   5. DATA MODELS
========================================================= */
const Models = {
  program(data) {
    const ts = Utils.now();
    return Object.assign({
      id: Utils.uid(), name: '', color: CONFIG.colors[0], icon: CONFIG.icons[0],
      description: '', archived: false, order: ts, createdAt: ts, updatedAt: ts
    }, data);
  },
  day(data) {
    const ts = Utils.now();
    return Object.assign({
      id: Utils.uid(), programId: '', name: '', order: ts, duration: 30,
      targetMuscle: '', color: CONFIG.colors[0], icon: '📅', notes: '',
      createdAt: ts, updatedAt: ts
    }, data);
  },
  exercise(data) {
    const ts = Utils.now();
    return Object.assign({
      id: Utils.uid(), programId: '', dayId: '', name: '', sets: 3, reps: 12, weight: 0,
      restTime: Settings.get('defaultRest', 60), targetMuscle: '', equipment: '', difficulty: 'متوسط',
      notes: '', favorite: false, imageId: null, videoId: null, order: ts,
      createdAt: ts, updatedAt: ts
    }, data);
  },
  historyEntry(data) {
    const ts = Utils.now();
    return Object.assign({
      id: Utils.uid(), programId: '', dayId: '', dayName: '', date: ts, duration: 0,
      exerciseCount: 0, completedCount: 0, completionPercent: 0, volume: 0, notes: '', createdAt: ts
    }, data);
  }
};

/* =========================================================
   6. APPLICATION STATE
========================================================= */
const State = {
  page: 'home',
  programs: [], days: [], exercises: [], history: [],
  currentProgramId: null, currentDayId: null,
  session: null,
  calendarYear: null, calendarMonth: null,
  statsRange: 'week',
  searchProgramsOpen: false,
};

/* =========================================================
   9. UI COMPONENTS — Toast / Dialog / Bottom Sheet
========================================================= */
const UI = {
  toast(message, type = 'default') {
    const c = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast' + (type !== 'default' ? ' ' + type : '');
    el.textContent = message;
    c.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => el.remove(), 300);
    }, 2200);
  },
  dialog({ title, text, confirmText = 'تأیید', cancelText = 'انصراف', danger = false, onConfirm }) {
    const overlay = document.getElementById('dialog-overlay');
    const box = document.getElementById('dialog-box');
    box.innerHTML = `
      <div class="dialog-title">${Utils.escapeHTML(title)}</div>
      <div class="dialog-text">${Utils.escapeHTML(text)}</div>
      <div class="dialog-actions">
        <button class="btn-secondary" id="dlg-cancel">${Utils.escapeHTML(cancelText)}</button>
        <button class="${danger ? 'btn-primary btn-danger' : 'btn-primary'}" id="dlg-confirm">${Utils.escapeHTML(confirmText)}</button>
      </div>`;
    overlay.classList.remove('hidden');
    const close = () => overlay.classList.add('hidden');
    box.querySelector('#dlg-cancel').onclick = close;
    box.querySelector('#dlg-confirm').onclick = () => { close(); onConfirm && onConfirm(); };
    overlay.onclick = (e) => { if (e.target === overlay) close(); };
  },
  sheet(contentHTML, { onOpen } = {}) {
    const overlay = document.getElementById('sheet-overlay');
    const content = document.getElementById('sheet-content');
    content.innerHTML = contentHTML;
    overlay.classList.remove('hidden');
    overlay.onclick = (e) => { if (e.target === overlay) UI.closeSheet(); };
    if (onOpen) onOpen(content);
  },
  closeSheet() {
    document.getElementById('sheet-overlay').classList.add('hidden');
  },
  closeDialog() {
    document.getElementById('dialog-overlay').classList.add('hidden');
  },
  skeletonCard() {
    return `<div class="skeleton" style="height:76px;"></div>`;
  }
};

/* =========================================================
   17. IMAGE / 18. VIDEO MANAGER
========================================================= */
const Media = {
  readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },
  compressImage(dataURL, maxW = 900, quality = 0.8) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxW) { height = Math.round(height * (maxW / width)); width = maxW; }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataURL);
      img.src = dataURL;
    });
  },
  async saveImage(file) {
    const raw = await this.readFileAsDataURL(file);
    const compressed = await this.compressImage(raw);
    const id = Utils.uid();
    await DB.put('media', { id, type: 'image', data: compressed, createdAt: Utils.now() });
    return id;
  },
  async saveVideo(file) {
    const raw = await this.readFileAsDataURL(file);
    const id = Utils.uid();
    await DB.put('media', { id, type: 'video', data: raw, createdAt: Utils.now() });
    return id;
  },
  cache: {},
  async get(id) {
    if (!id) return null;
    if (this.cache[id]) return this.cache[id];
    const rec = await DB.get('media', id);
    if (rec) this.cache[id] = rec;
    return rec;
  }
};

/* =========================================================
   THEME MANAGER
========================================================= */
const Theme = {
  apply(dark) {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#0F1420' : '#2F6FED');
  },
  init() {
    const dark = Settings.get('theme', 'light') === 'dark';
    this.apply(dark);
    document.getElementById('toggle-dark').checked = dark;
  },
  toggle(dark) {
    Settings.set('theme', dark ? 'dark' : 'light');
    this.apply(dark);
  }
};

/* =========================================================
   DATA ACCESS HELPERS
========================================================= */
const Data = {
  async loadAll() {
    [State.programs, State.days, State.exercises, State.history] = await Promise.all([
      DB.getAll('programs'), DB.getAll('days'), DB.getAll('exercises'), DB.getAll('history')
    ]);
  },
  programsSorted() { return [...State.programs].filter(p => !p.archived).sort((a,b) => a.order - b.order); },
  daysOf(programId) { return State.days.filter(d => d.programId === programId).sort((a,b) => a.order - b.order); },
  exercisesOf(dayId) { return State.exercises.filter(e => e.dayId === dayId).sort((a,b) => a.order - b.order); },
  program(id) { return State.programs.find(p => p.id === id); },
  day(id) { return State.days.find(d => d.id === id); },
  exercise(id) { return State.exercises.find(e => e.id === id); },
  historyForDay(dayId) { return State.history.filter(h => h.dayId === dayId).sort((a,b) => b.date - a.date); },
  historyOnDate(ts) { return State.history.filter(h => Utils.sameDay(h.date, ts)); },
  latestHistory() { return [...State.history].sort((a,b) => b.date - a.date)[0] || null; },
  todaysDay() {
    // pick the day whose weekday matches today's, cyclically across the most recently updated program
    const programs = this.programsSorted();
    if (!programs.length) return null;
    const p = programs[0];
    const days = this.daysOf(p.id);
    if (!days.length) return null;
    const wd = new Date().getDay();
    const idx = wd % days.length;
    return { program: p, day: days[idx] };
  }
};

/* =========================================================
   NAVIGATION
========================================================= */
const Nav = {
  go(page, opts = {}) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.remove('hidden');
    State.page = page;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.nav === page));
    const showNav = ['home','programs','calendar','stats','settings'].includes(page);
    document.getElementById('bottom-nav').classList.toggle('hidden', !showNav);
    document.getElementById('fab').classList.toggle('hidden', !['home','programs','days','exercises'].includes(page) || page==='home');
    Settings.set('lastPage', page);
    Render.page(page, opts);
    window.scrollTo(0,0);
  }
};

/* =========================================================
   8. RENDERING ENGINE
========================================================= */
const Render = {
  page(page, opts) {
    if (page === 'home') this.home();
    else if (page === 'programs') this.programs();
    else if (page === 'days') this.days();
    else if (page === 'exercises') this.exercises();
    else if (page === 'calendar') this.calendar();
    else if (page === 'stats') this.stats();
    else if (page === 'settings') {}
  },

  home() {
    const now = new Date();
    const h = now.getHours();
    const greet = h < 12 ? 'صبح بخیر' : h < 18 ? 'ظهر بخیر' : 'شب بخیر';
    document.getElementById('home-greeting').textContent = `${greet}، ${Settings.get('username','کاربر')}`;
    const [jy, jm, jd] = Jalali.fromTimestamp(Utils.now());
    document.getElementById('home-date').textContent = `${CONFIG.weekdaysFa[Jalali.weekdayIndex(Utils.now())]} ${Utils.faDigits(jd)} ${CONFIG.jalaliMonths[jm-1]}`;
    const quoteIdx = new Date().getDate() % CONFIG.motivations.length;
    document.getElementById('home-quote').textContent = CONFIG.motivations[quoteIdx];
    document.getElementById('avatar-letter').textContent = (Settings.get('username','ک')[0] || 'ک');

    // hero card
    const info = Data.todaysDay();
    const hero = document.getElementById('hero-card');
    if (!info) {
      hero.className = 'hero-card hero-rest';
      hero.innerHTML = `
        <div class="hero-eyebrow">امروز</div>
        <div class="hero-title">هنوز برنامه‌ای نساخته‌ای</div>
        <div class="hero-meta">یک برنامه بساز تا تمرین امروزت اینجا نمایش داده شود</div>
        <button class="hero-btn" id="hero-create-btn">ساخت برنامه</button>`;
      hero.querySelector('#hero-create-btn').onclick = () => Nav.go('programs');
    } else {
      const { program, day } = info;
      const exList = Data.exercisesOf(day.id);
      const isRest = exList.length === 0;
      if (isRest) {
        hero.className = 'hero-card hero-rest';
        hero.innerHTML = `
          <div class="hero-eyebrow">${Utils.escapeHTML(program.name)}</div>
          <div class="hero-title">امروز روز استراحت است 🌙</div>
          <div class="hero-meta">بدنت را برای تمرین بعدی آماده نگه‌دار</div>`;
      } else {
        hero.className = 'hero-card';
        hero.innerHTML = `
          <div class="hero-eyebrow">${Utils.escapeHTML(program.name)}</div>
          <div class="hero-title">${Utils.escapeHTML(day.name)}</div>
          <div class="hero-meta"><span>${Utils.faDigits(exList.length)} حرکت</span><span>~${Utils.faDigits(day.duration||30)} دقیقه</span></div>
          <button class="hero-btn" id="hero-start-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 3l16 9-16 9V3z" fill="currentColor"/></svg>
            شروع تمرین
          </button>`;
        hero.querySelector('#hero-start-btn').onclick = () => Session.start(program.id, day.id);
      }
    }

    // quick grid
    const quick = [
      { label: 'برنامه‌ها', icon: '📋', action: () => Nav.go('programs') },
      { label: 'تقویم', icon: '🗓️', action: () => Nav.go('calendar') },
      { label: 'آمار', icon: '📊', action: () => Nav.go('stats') },
      { label: 'تنظیمات', icon: '⚙️', action: () => Nav.go('settings') },
    ];
    const qg = document.getElementById('quick-grid');
    qg.innerHTML = quick.map((q,i) => `<button class="quick-item" data-qi="${i}"><span class="quick-icon">${q.icon}</span><span class="quick-label">${q.label}</span></button>`).join('');
    [...qg.children].forEach((btn,i) => btn.onclick = quick[i].action);

    // week card
    const week = document.getElementById('week-card');
    const todayIdx = Jalali.weekdayIndex(Utils.now());
    week.innerHTML = CONFIG.weekdaysShortFa.map((wd, i) => {
      const dayTs = Utils.now() + (i - todayIdx) * 86400000;
      let cls = 'week-dot', label = '-';
      if (i === todayIdx) { cls += ' today'; label='●'; }
      else if (Data.historyOnDate(dayTs).length) { cls += ' done'; label='✓'; }
      else if (i < todayIdx) { cls += ' missed'; label='✕'; }
      return `<div class="week-day"><span class="${cls}">${label}</span><span>${wd}</span></div>`;
    }).join('');

    // latest workout
    const latest = Data.latestHistory();
    const latestEl = document.getElementById('latest-card');
    if (!latest) {
      latestEl.outerHTML = `<div class="latest-card" id="latest-card"><div class="empty-inline">هنوز تمرینی ثبت نکرده‌ای.</div></div>`;
    } else {
      const [jy2,jm2,jd2] = Jalali.fromTimestamp(latest.date);
      latestEl.innerHTML = `
        <div class="latest-icon">🏆</div>
        <div>
          <div class="latest-title">${Utils.escapeHTML(latest.dayName)}</div>
          <div class="latest-sub">${Utils.faDigits(jd2)} ${CONFIG.jalaliMonths[jm2-1]} · ${Utils.formatDuration(latest.duration)} · ${Utils.faDigits(latest.completionPercent)}٪ تکمیل</div>
        </div>`;
    }
  },

  programs() {
    const list = document.getElementById('programs-list');
    const q = (document.getElementById('programs-search').value || '').trim();
    let programs = Data.programsSorted();
    if (q) programs = programs.filter(p => p.name.includes(q));
    if (!programs.length) {
      list.innerHTML = `<div class="empty-state">
        <div class="empty-illustration">📋</div>
        <div class="empty-title">هنوز برنامه‌ای نساخته‌ای</div>
        <div class="empty-text">برای شروع، یک برنامه‌ی تمرینی جدید بساز.</div>
        <button class="btn-primary" id="empty-create-program">ساخت برنامه</button>
      </div>`;
      list.querySelector('#empty-create-program').onclick = () => Forms.programSheet();
      return;
    }
    list.innerHTML = programs.map(p => {
      const days = Data.daysOf(p.id);
      const exCount = days.reduce((s,d) => s + Data.exercisesOf(d.id).length, 0);
      return `<div class="entity-card" data-program="${p.id}">
        <div class="entity-swatch" style="background:${p.color}">${p.icon}</div>
        <div class="entity-body">
          <div class="entity-title">${Utils.escapeHTML(p.name)}</div>
          <div class="entity-sub"><span>${Utils.faDigits(days.length)} روز</span><span>${Utils.faDigits(exCount)} حرکت</span></div>
        </div>
        <button class="entity-menu-btn" data-menu="${p.id}">⋮</button>
      </div>`;
    }).join('');
    list.querySelectorAll('[data-program]').forEach(el => {
      el.onclick = (e) => { if (e.target.closest('[data-menu]')) return; Nav.go('days', { programId: el.dataset.program }); };
    });
    list.querySelectorAll('[data-menu]').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); Forms.programMenu(btn.dataset.menu); };
    });
  },

  days(opts) {
    if (opts && opts.programId) State.currentProgramId = opts.programId;
    const program = Data.program(State.currentProgramId);
    if (!program) { Nav.go('programs'); return; }
    document.getElementById('days-title').textContent = program.name;
    const list = document.getElementById('days-list');
    const days = Data.daysOf(program.id);
    if (!days.length) {
      list.innerHTML = `<div class="empty-state">
        <div class="empty-illustration">🗓️</div>
        <div class="empty-title">روزی اضافه نشده</div>
        <div class="empty-text">روزهای تمرین این برنامه را اضافه کن.</div>
        <button class="btn-primary" id="empty-create-day">افزودن روز</button>
      </div>`;
      list.querySelector('#empty-create-day').onclick = () => Forms.daySheet(program.id);
      return;
    }
    list.innerHTML = days.map(d => {
      const exCount = Data.exercisesOf(d.id).length;
      const hist = Data.historyForDay(d.id);
      const completion = hist.length ? Math.round(hist.reduce((s,h)=>s+h.completionPercent,0)/hist.length) : 0;
      return `<div class="entity-card" data-day="${d.id}">
        <div class="entity-swatch" style="background:${d.color}">${d.icon}</div>
        <div class="entity-body">
          <div class="entity-title">${Utils.escapeHTML(d.name)}</div>
          <div class="entity-sub"><span>${Utils.faDigits(exCount)} حرکت</span><span>~${Utils.faDigits(d.duration||30)} دقیقه</span><span>${Utils.faDigits(completion)}٪</span></div>
        </div>
        <button class="entity-menu-btn" data-menu="${d.id}">⋮</button>
      </div>`;
    }).join('');
    list.querySelectorAll('[data-day]').forEach(el => {
      el.onclick = (e) => { if (e.target.closest('[data-menu]')) return; Nav.go('exercises', { dayId: el.dataset.day }); };
    });
    list.querySelectorAll('[data-menu]').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); Forms.dayMenu(btn.dataset.menu); };
    });
  },

  async exercises(opts) {
    if (opts && opts.dayId) State.currentDayId = opts.dayId;
    const day = Data.day(State.currentDayId);
    if (!day) { Nav.go('programs'); return; }
    document.getElementById('exercises-title').textContent = day.name;
    const list = document.getElementById('exercises-list');
    const items = Data.exercisesOf(day.id);
    if (!items.length) {
      list.innerHTML = `<div class="empty-state">
        <div class="empty-illustration">💪</div>
        <div class="empty-title">حرکتی اضافه نشده</div>
        <div class="empty-text">اولین حرکت این روز را اضافه کن.</div>
        <button class="btn-primary" id="empty-create-ex">افزودن حرکت</button>
      </div>`;
      list.querySelector('#empty-create-ex').onclick = () => Forms.exerciseSheet(day.id);
      return;
    }
    list.innerHTML = items.map(ex => `<div class="exercise-card" data-ex="${ex.id}" draggable="true">
        <span class="drag-handle">⠿</span>
        <div class="ex-thumb-wrap" data-thumb="${ex.id}"><div class="exercise-thumb-fallback">🏋️</div></div>
        <div class="exercise-body">
          <div class="exercise-title-row">
            <span class="exercise-title">${Utils.escapeHTML(ex.name)}</span>
            ${ex.favorite ? '<span class="badge-fav">★</span>' : ''}
            ${ex.videoId ? '<span class="badge-video">▶</span>' : ''}
          </div>
          <div class="exercise-sub">${Utils.faDigits(ex.sets)} ست × ${Utils.faDigits(ex.reps)} تکرار${ex.weight ? ' · ' + Utils.faDigits(ex.weight) + ' کیلوگرم' : ''}</div>
        </div>
      </div>`).join('');

    items.forEach(async ex => {
      if (ex.imageId) {
        const media = await Media.get(ex.imageId);
        const wrap = list.querySelector(`[data-thumb="${ex.id}"]`);
        if (media && wrap) wrap.innerHTML = `<img class="exercise-thumb" src="${media.data}" alt="">`;
      }
    });

    list.querySelectorAll('[data-ex]').forEach(el => {
      el.onclick = () => Forms.exerciseDetailSheet(el.dataset.ex);
    });
    DragDrop.enable(list, '[data-ex]', async (orderedIds) => {
      for (let i = 0; i < orderedIds.length; i++) {
        const ex = Data.exercise(orderedIds[i]);
        ex.order = i;
        await DB.put('exercises', ex);
      }
      await Data.loadAll();
    });

    document.getElementById('btn-start-from-exercises').onclick = () => {
      if (!items.length) { UI.toast('این روز حرکتی ندارد'); return; }
      Session.start(day.programId, day.id);
    };
  },

  calendar() {
    if (State.calendarYear === null) {
      const [jy, jm] = Jalali.fromTimestamp(Utils.now());
      State.calendarYear = jy; State.calendarMonth = jm;
    }
    const jy = State.calendarYear, jm = State.calendarMonth;
    document.getElementById('cal-month-title').textContent = `${CONFIG.jalaliMonths[jm-1]} ${Utils.faDigits(jy)}`;
    const wdEl = document.getElementById('cal-weekdays');
    wdEl.innerHTML = CONFIG.weekdaysShortFa.map(w => `<span>${w}</span>`).join('');
    const firstTs = Jalali.toTimestamp(jy, jm, 1);
    const startOffset = Jalali.weekdayIndex(firstTs);
    const daysInMonth = Jalali.daysInMonth(jy, jm);
    const [ty, tm, td] = Jalali.fromTimestamp(Utils.now());
    const grid = document.getElementById('cal-grid');
    let html = '';
    for (let i = 0; i < startOffset; i++) html += `<div class="cal-cell empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const ts = Jalali.toTimestamp(jy, jm, d);
      const isToday = (jy===ty && jm===tm && d===td);
      const hist = Data.historyOnDate(ts);
      let cls = 'cal-cell';
      if (isToday) cls += ' today';
      else if (hist.length) cls += ' done';
      else if (ts < Utils.dayStart(Utils.now()) && State.history.length) {
        // only mark missed if there is at least one program (avoid noise before app usage)
      }
      html += `<div class="${cls}" data-ts="${ts}">${Utils.faDigits(d)}</div>`;
    }
    grid.innerHTML = html;
    grid.querySelectorAll('[data-ts]').forEach(cell => {
      cell.onclick = () => Forms.calendarDaySheet(parseInt(cell.dataset.ts));
    });
  },

  stats() {
    const range = State.statsRange;
    document.querySelectorAll('#stats-range .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.range === range));
    const now = Utils.now();
    let sinceTs;
    if (range === 'week') sinceTs = now - 7*86400000;
    else if (range === 'month') sinceTs = now - 30*86400000;
    else sinceTs = now - 365*86400000;
    const items = State.history.filter(h => h.date >= sinceTs);
    const totalWorkouts = items.length;
    const totalDuration = items.reduce((s,h) => s + h.duration, 0);
    const avgCompletion = items.length ? Math.round(items.reduce((s,h)=>s+h.completionPercent,0)/items.length) : 0;
    const totalVolume = items.reduce((s,h) => s + (h.volume||0), 0);

    document.getElementById('stat-grid').innerHTML = `
      <div class="stat-card"><div class="stat-value">${Utils.faDigits(totalWorkouts)}</div><div class="stat-label">تمرین انجام‌شده</div></div>
      <div class="stat-card"><div class="stat-value">${Utils.faDigits(Math.round(totalDuration/60))}</div><div class="stat-label">دقیقه تمرین</div></div>
      <div class="stat-card"><div class="stat-value">${Utils.faDigits(avgCompletion)}٪</div><div class="stat-label">میانگین تکمیل</div></div>
      <div class="stat-card"><div class="stat-value">${Utils.faDigits(Math.round(totalVolume))}</div><div class="stat-label">حجم تمرین (کیلوگرم)</div></div>`;

    // streak
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const ts = now - i*86400000;
      if (Data.historyOnDate(ts).length) streak++;
      else if (i > 0) break;
      else continue;
    }
    document.getElementById('streak-card').innerHTML = `
      <div class="streak-num">${Utils.faDigits(streak)}</div>
      <div><div style="font-weight:700">روز پیوسته</div><div style="font-size:12.5px;color:var(--c-text-dim)">به همین روند ادامه بده!</div></div>`;

    Charts.activity(document.getElementById('chart-activity'), range);
  }
};

/* =========================================================
   DRAG & DROP
========================================================= */
const DragDrop = {
  enable(container, selector, onReorder) {
    let dragEl = null;
    container.querySelectorAll(selector).forEach(item => {
      item.addEventListener('dragstart', () => { dragEl = item; item.classList.add('dragging'); });
      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        const ids = [...container.querySelectorAll(selector)].map(el => el.dataset.ex || el.dataset.day || el.dataset.program);
        onReorder(ids);
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (!dragEl || dragEl === item) return;
        const rect = item.getBoundingClientRect();
        const next = (e.clientY - rect.top) / rect.height > 0.5;
        container.insertBefore(dragEl, next ? item.nextSibling : item);
      });
    });
  }
};

/* =========================================================
   CHARTS (canvas)
========================================================= */
const Charts = {
  activity(canvas, range) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 300, cssH = 180;
    canvas.width = cssW * dpr; canvas.height = cssH * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,cssW,cssH);

    let buckets = [], labels = [];
    const now = Utils.now();
    if (range === 'week') {
      for (let i = 6; i >= 0; i--) {
        const ts = now - i*86400000;
        buckets.push(Data.historyOnDate(ts).length);
        labels.push(CONFIG.weekdaysShortFa[Jalali.weekdayIndex(ts)]);
      }
    } else if (range === 'month') {
      for (let i = 29; i >= 0; i -= 3) {
        let count = 0;
        for (let k = i; k > i-3 && k >= 0; k--) count += Data.historyOnDate(now - k*86400000).length;
        buckets.push(count);
        labels.push('');
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const monthAgo = now - i*30*86400000;
        const count = State.history.filter(h => h.date >= monthAgo - 15*86400000 && h.date < monthAgo + 15*86400000).length;
        buckets.push(count);
        labels.push('');
      }
    }
    const max = Math.max(1, ...buckets);
    const barW = cssW / buckets.length;
    const isDark = document.documentElement.classList.contains('dark');
    buckets.forEach((v, i) => {
      const h = (v / max) * (cssH - 30);
      const x = i * barW + barW*0.22;
      const w = barW*0.56;
      const y = cssH - 24 - h;
      const grad = ctx.createLinearGradient(0,y,0,cssH-24);
      grad.addColorStop(0, '#2F6FED'); grad.addColorStop(1, '#6AA8FF');
      ctx.fillStyle = v > 0 ? grad : (isDark ? '#2A3242' : '#EFF3FA');
      radiusRect(ctx, x, y, w, Math.max(h,4), 6);
      ctx.fill();
      if (labels[i]) {
        ctx.fillStyle = isDark ? '#9AA6B8' : '#6C7788';
        ctx.font = '11px Vazirmatn, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + w/2, cssH - 8);
      }
    });
    function radiusRect(ctx,x,y,w,h,r) {
      ctx.beginPath();
      ctx.moveTo(x+r,y);
      ctx.arcTo(x+w,y,x+w,y+h,r);
      ctx.arcTo(x+w,y+h,x,y+h,r);
      ctx.arcTo(x,y+h,x,y,r);
      ctx.arcTo(x,y,x+w,y,r);
      ctx.closePath();
    }
  }
};

/* =========================================================
   FORMS — bottom sheet builders (Program / Day / Exercise)
========================================================= */
const Forms = {
  programSheet(existing) {
    const p = existing || null;
    UI.sheet(`
      <div class="sheet-title">${p ? 'ویرایش برنامه' : 'برنامه جدید'}</div>
      <div class="form-group"><label class="form-label">نام برنامه</label>
        <input class="form-input" id="f-name" value="${p ? Utils.escapeHTML(p.name) : ''}" placeholder="مثلاً برنامه قدرتی"></div>
      <div class="form-group"><label class="form-label">توضیحات (اختیاری)</label>
        <textarea class="form-textarea" id="f-desc" placeholder="توضیح کوتاه...">${p ? Utils.escapeHTML(p.description||'') : ''}</textarea></div>
      <div class="form-group"><label class="form-label">رنگ</label>
        <div class="color-row" id="f-colors">${CONFIG.colors.map(c => `<span class="color-dot ${p&&p.color===c?'active':(!p&&c===CONFIG.colors[0]?'active':'')}" data-color="${c}" style="background:${c}"></span>`).join('')}</div></div>
      <div class="form-group"><label class="form-label">آیکون</label>
        <div class="chip-row" id="f-icons">${CONFIG.icons.map(ic => `<span class="chip ${p&&p.icon===ic?'active':(!p&&ic===CONFIG.icons[0]?'active':'')}" data-icon="${ic}">${ic}</span>`).join('')}</div></div>
      <button class="btn-primary btn-block" id="f-save" style="margin-top:12px">ذخیره</button>
    `, { onOpen: (content) => {
      let color = p ? p.color : CONFIG.colors[0];
      let icon = p ? p.icon : CONFIG.icons[0];
      content.querySelectorAll('[data-color]').forEach(el => el.onclick = () => {
        content.querySelectorAll('[data-color]').forEach(x => x.classList.remove('active'));
        el.classList.add('active'); color = el.dataset.color;
      });
      content.querySelectorAll('[data-icon]').forEach(el => el.onclick = () => {
        content.querySelectorAll('[data-icon]').forEach(x => x.classList.remove('active'));
        el.classList.add('active'); icon = el.dataset.icon;
      });
      content.querySelector('#f-save').onclick = async () => {
        const name = content.querySelector('#f-name').value.trim();
        if (!name) { UI.toast('نام برنامه را وارد کن', 'danger'); return; }
        const desc = content.querySelector('#f-desc').value.trim();
        if (p) {
          Object.assign(p, { name, description: desc, color, icon, updatedAt: Utils.now() });
          await DB.put('programs', p);
          UI.toast('برنامه به‌روزرسانی شد', 'success');
        } else {
          const np = Models.program({ name, description: desc, color, icon });
          await DB.put('programs', np);
          UI.toast('برنامه ساخته شد', 'success');
        }
        await Data.loadAll();
        UI.closeSheet();
        Render.programs();
      };
    }});
  },

  programMenu(id) {
    const p = Data.program(id);
    if (!p) return;
    UI.sheet(`
      <div class="sheet-title">${Utils.escapeHTML(p.name)}</div>
      <div class="list-container" style="margin-top:0">
        <button class="settings-action" id="m-edit"><span>ویرایش</span><span>✏️</span></button>
        <button class="settings-action" id="m-dup"><span>تکثیر</span><span>📄</span></button>
        <button class="settings-action" id="m-archive"><span>${p.archived?'بازگردانی':'بایگانی'}</span><span>🗃️</span></button>
        <button class="settings-action danger" id="m-del"><span>حذف برنامه</span><span>🗑️</span></button>
      </div>
    `, { onOpen: (content) => {
      content.querySelector('#m-edit').onclick = () => { UI.closeSheet(); Forms.programSheet(p); };
      content.querySelector('#m-dup').onclick = async () => {
        const np = Models.program({ ...p, id: undefined, name: p.name + ' (کپی)' });
        np.id = Utils.uid();
        await DB.put('programs', np);
        for (const d of Data.daysOf(p.id)) {
          const nd = Models.day({ ...d, id: undefined, programId: np.id });
          nd.id = Utils.uid();
          await DB.put('days', nd);
          for (const ex of Data.exercisesOf(d.id)) {
            const nex = Models.exercise({ ...ex, id: undefined, programId: np.id, dayId: nd.id });
            nex.id = Utils.uid();
            await DB.put('exercises', nex);
          }
        }
        await Data.loadAll();
        UI.closeSheet(); Render.programs();
        UI.toast('برنامه تکثیر شد', 'success');
      };
      content.querySelector('#m-archive').onclick = async () => {
        p.archived = !p.archived; await DB.put('programs', p); await Data.loadAll();
        UI.closeSheet(); Render.programs();
        UI.toast(p.archived ? 'بایگانی شد' : 'بازگردانی شد', 'success');
      };
      content.querySelector('#m-del').onclick = () => {
        UI.closeSheet();
        UI.dialog({ title: 'حذف برنامه', text: `آیا از حذف «${p.name}» مطمئن هستی؟ تمام روزها و حرکات آن نیز حذف می‌شوند.`, danger: true, confirmText: 'حذف', onConfirm: async () => {
          for (const d of Data.daysOf(p.id)) {
            for (const ex of Data.exercisesOf(d.id)) await DB.delete('exercises', ex.id);
            await DB.delete('days', d.id);
          }
          await DB.delete('programs', p.id);
          await Data.loadAll();
          Render.programs();
          UI.toast('برنامه حذف شد', 'success');
        }});
      };
    }});
  },

  daySheet(programId, existing) {
    const d = existing || null;
    UI.sheet(`
      <div class="sheet-title">${d ? 'ویرایش روز' : 'روز جدید'}</div>
      <div class="form-group"><label class="form-label">نام روز</label>
        <input class="form-input" id="f-name" value="${d?Utils.escapeHTML(d.name):''}" placeholder="مثلاً سینه و سه‌سر"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">زمان تقریبی (دقیقه)</label>
          <input type="number" class="form-input" id="f-duration" value="${d?d.duration:30}" min="0"></div>
        <div class="form-group"><label class="form-label">عضله هدف</label>
          <input class="form-input" id="f-muscle" value="${d?Utils.escapeHTML(d.targetMuscle||''):''}" placeholder="مثلاً سینه"></div>
      </div>
      <div class="form-group"><label class="form-label">رنگ</label>
        <div class="color-row" id="f-colors">${CONFIG.colors.map(c => `<span class="color-dot ${d&&d.color===c?'active':(!d&&c===CONFIG.colors[0]?'active':'')}" data-color="${c}" style="background:${c}"></span>`).join('')}</div></div>
      <button class="btn-primary btn-block" id="f-save" style="margin-top:12px">ذخیره</button>
    `, { onOpen: (content) => {
      let color = d ? d.color : CONFIG.colors[0];
      content.querySelectorAll('[data-color]').forEach(el => el.onclick = () => {
        content.querySelectorAll('[data-color]').forEach(x => x.classList.remove('active'));
        el.classList.add('active'); color = el.dataset.color;
      });
      content.querySelector('#f-save').onclick = async () => {
        const name = content.querySelector('#f-name').value.trim();
        if (!name) { UI.toast('نام روز را وارد کن', 'danger'); return; }
        const duration = parseInt(content.querySelector('#f-duration').value) || 0;
        const muscle = content.querySelector('#f-muscle').value.trim();
        if (d) {
          Object.assign(d, { name, duration, targetMuscle: muscle, color, updatedAt: Utils.now() });
          await DB.put('days', d);
        } else {
          const nd = Models.day({ programId, name, duration, targetMuscle: muscle, color });
          await DB.put('days', nd);
        }
        await Data.loadAll();
        UI.closeSheet();
        Render.days();
        UI.toast('ذخیره شد', 'success');
      };
    }});
  },

  dayMenu(id) {
    const d = Data.day(id);
    if (!d) return;
    UI.sheet(`
      <div class="sheet-title">${Utils.escapeHTML(d.name)}</div>
      <div class="list-container" style="margin-top:0">
        <button class="settings-action" id="m-edit"><span>ویرایش</span><span>✏️</span></button>
        <button class="settings-action" id="m-dup"><span>تکثیر</span><span>📄</span></button>
        <button class="settings-action danger" id="m-del"><span>حذف روز</span><span>🗑️</span></button>
      </div>
    `, { onOpen: (content) => {
      content.querySelector('#m-edit').onclick = () => { UI.closeSheet(); Forms.daySheet(d.programId, d); };
      content.querySelector('#m-dup').onclick = async () => {
        const nd = Models.day({ ...d, id: undefined, name: d.name + ' (کپی)' });
        nd.id = Utils.uid();
        await DB.put('days', nd);
        for (const ex of Data.exercisesOf(d.id)) {
          const nex = Models.exercise({ ...ex, id: undefined, dayId: nd.id });
          nex.id = Utils.uid();
          await DB.put('exercises', nex);
        }
        await Data.loadAll();
        UI.closeSheet(); Render.days();
        UI.toast('روز تکثیر شد', 'success');
      };
      content.querySelector('#m-del').onclick = () => {
        UI.closeSheet();
        UI.dialog({ title: 'حذف روز', text: `آیا از حذف «${d.name}» مطمئن هستی؟`, danger: true, confirmText: 'حذف', onConfirm: async () => {
          for (const ex of Data.exercisesOf(d.id)) await DB.delete('exercises', ex.id);
          await DB.delete('days', d.id);
          await Data.loadAll();
          Render.days();
          UI.toast('روز حذف شد', 'success');
        }});
      };
    }});
  },

  exerciseSheet(dayId, existing) {
    const ex = existing || null;
    const day = Data.day(dayId);
    UI.sheet(`
      <div class="sheet-title">${ex ? 'ویرایش حرکت' : 'حرکت جدید'}</div>
      <div class="form-section-label">اطلاعات پایه</div>
      <div class="form-group"><label class="form-label">نام حرکت</label>
        <input class="form-input" id="f-name" value="${ex?Utils.escapeHTML(ex.name):''}" placeholder="مثلاً پرس سینه"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">عضله هدف</label>
          <input class="form-input" id="f-muscle" value="${ex?Utils.escapeHTML(ex.targetMuscle||''):''}"></div>
        <div class="form-group"><label class="form-label">تجهیزات</label>
          <input class="form-input" id="f-equip" value="${ex?Utils.escapeHTML(ex.equipment||''):''}"></div>
      </div>

      <div class="form-section-label">تصویر و ویدیو</div>
      <div class="form-group">
        <div class="image-picker" id="f-image-picker">
          ${ex && ex.imageId ? `<div class="image-picker-remove" id="f-image-remove">✕</div>` : ''}
          <span id="f-image-placeholder">📷 افزودن تصویر</span>
        </div>
        <input type="file" accept="image/*" id="f-image-input" class="hidden">
      </div>
      <div class="form-group">
        <label class="form-label">ویدیو (اختیاری)</label>
        <button class="settings-action" id="f-video-btn"><span id="f-video-label">${ex && ex.videoId ? 'ویدیو انتخاب شده ✓' : 'انتخاب ویدیو'}</span><span>🎬</span></button>
        <input type="file" accept="video/*" id="f-video-input" class="hidden">
      </div>

      <div class="form-section-label">داده‌های تمرین</div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">ست</label><input type="number" class="form-input" id="f-sets" value="${ex?ex.sets:3}" min="0"></div>
        <div class="form-group"><label class="form-label">تکرار</label><input type="number" class="form-input" id="f-reps" value="${ex?ex.reps:12}" min="0"></div>
        <div class="form-group"><label class="form-label">وزنه (kg)</label><input type="number" class="form-input" id="f-weight" value="${ex?ex.weight:0}" min="0"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">استراحت (ثانیه)</label><input type="number" class="form-input" id="f-rest" value="${ex?ex.restTime:Settings.get('defaultRest',60)}" min="0"></div>
        <div class="form-group"><label class="form-label">سختی</label>
          <select class="form-select" id="f-difficulty">
            ${['آسان','متوسط','سخت'].map(lv => `<option ${ex&&ex.difficulty===lv?'selected':''}>${lv}</option>`).join('')}
          </select></div>
      </div>

      <div class="form-section-label">یادداشت</div>
      <div class="form-group"><textarea class="form-textarea" id="f-notes" placeholder="نکات فرم حرکت...">${ex?Utils.escapeHTML(ex.notes||''):''}</textarea></div>

      <div class="form-group fav-toggle">
        <label class="switch"><input type="checkbox" id="f-fav" ${ex&&ex.favorite?'checked':''}><span class="switch-track"><span class="switch-thumb"></span></span></label>
        <span>افزودن به علاقه‌مندی‌ها</span>
      </div>

      <button class="btn-primary btn-block" id="f-save" style="margin-top:8px">ذخیره حرکت</button>
    `, { onOpen: async (content) => {
      let imageId = ex ? ex.imageId : null;
      let videoId = ex ? ex.videoId : null;
      const picker = content.querySelector('#f-image-picker');
      const imageInput = content.querySelector('#f-image-input');
      const renderImagePreview = async () => {
        if (imageId) {
          const media = await Media.get(imageId);
          if (media) {
            picker.innerHTML = `<img src="${media.data}" alt=""><div class="image-picker-remove" id="f-image-remove">✕</div>`;
            picker.querySelector('#f-image-remove').onclick = (e) => { e.stopPropagation(); imageId = null; renderImagePreview(); };
            return;
          }
        }
        picker.innerHTML = `<span>📷 افزودن تصویر</span>`;
      };
      await renderImagePreview();
      picker.onclick = (e) => { if (e.target.id !== 'f-image-remove') imageInput.click(); };
      imageInput.onchange = async () => {
        const file = imageInput.files[0];
        if (!file) return;
        UI.toast('در حال ذخیره تصویر...');
        imageId = await Media.saveImage(file);
        await renderImagePreview();
        UI.toast('تصویر ذخیره شد', 'success');
      };

      const videoInput = content.querySelector('#f-video-input');
      content.querySelector('#f-video-btn').onclick = () => videoInput.click();
      videoInput.onchange = async () => {
        const file = videoInput.files[0];
        if (!file) return;
        UI.toast('در حال ذخیره ویدیو...');
        videoId = await Media.saveVideo(file);
        content.querySelector('#f-video-label').textContent = 'ویدیو انتخاب شده ✓';
        UI.toast('ویدیو ذخیره شد', 'success');
      };

      content.querySelector('#f-save').onclick = async () => {
        const name = content.querySelector('#f-name').value.trim();
        if (!name) { UI.toast('نام حرکت را وارد کن', 'danger'); return; }
        const payload = {
          name,
          targetMuscle: content.querySelector('#f-muscle').value.trim(),
          equipment: content.querySelector('#f-equip').value.trim(),
          sets: Math.max(0, parseInt(content.querySelector('#f-sets').value) || 0),
          reps: Math.max(0, parseInt(content.querySelector('#f-reps').value) || 0),
          weight: Math.max(0, parseFloat(content.querySelector('#f-weight').value) || 0),
          restTime: Math.max(0, parseInt(content.querySelector('#f-rest').value) || 0),
          difficulty: content.querySelector('#f-difficulty').value,
          notes: content.querySelector('#f-notes').value.trim(),
          favorite: content.querySelector('#f-fav').checked,
          imageId, videoId,
          updatedAt: Utils.now()
        };
        if (ex) {
          Object.assign(ex, payload);
          await DB.put('exercises', ex);
        } else {
          const nex = Models.exercise({ ...payload, programId: day.programId, dayId: day.id });
          await DB.put('exercises', nex);
        }
        await Data.loadAll();
        UI.closeSheet();
        Render.exercises();
        UI.toast('حرکت ذخیره شد', 'success');
      };
    }});
  },

  async exerciseDetailSheet(id) {
    const ex = Data.exercise(id);
    if (!ex) return;
    let imgHTML = '';
    if (ex.imageId) {
      const media = await Media.get(ex.imageId);
      if (media) imgHTML = `<img src="${media.data}" style="width:100%;border-radius:18px;margin-bottom:14px;cursor:zoom-in" id="detail-img">`;
    }
    let vidHTML = '';
    if (ex.videoId) {
      const vmedia = await Media.get(ex.videoId);
      if (vmedia) vidHTML = `<video src="${vmedia.data}" controls style="width:100%;border-radius:14px;margin-bottom:14px;background:#000"></video>`;
    }
    UI.sheet(`
      ${imgHTML}
      ${vidHTML}
      <div class="sheet-title">${Utils.escapeHTML(ex.name)} ${ex.favorite ? '★' : ''}</div>
      <div class="entity-sub" style="margin-bottom:14px">
        <span>${Utils.faDigits(ex.sets)} ست</span> · <span>${Utils.faDigits(ex.reps)} تکرار</span>
        ${ex.weight ? ' · <span>' + Utils.faDigits(ex.weight) + ' کیلوگرم</span>' : ''}
        ${ex.restTime ? ' · <span>استراحت ' + Utils.faDigits(ex.restTime) + ' ثانیه</span>' : ''}
      </div>
      ${ex.targetMuscle ? `<div class="form-group"><span class="form-label">عضله هدف</span><div>${Utils.escapeHTML(ex.targetMuscle)}</div></div>` : ''}
      ${ex.equipment ? `<div class="form-group"><span class="form-label">تجهیزات</span><div>${Utils.escapeHTML(ex.equipment)}</div></div>` : ''}
      ${ex.notes ? `<div class="form-group"><span class="form-label">یادداشت</span><div>${Utils.escapeHTML(ex.notes)}</div></div>` : ''}
      <div class="form-row" style="margin-top:16px">
        <button class="btn-secondary" id="d-edit">ویرایش</button>
        <button class="btn-primary btn-danger" id="d-del">حذف</button>
      </div>
    `, { onOpen: (content) => {
      const imgEl = content.querySelector('#detail-img');
      if (imgEl) imgEl.onclick = () => {
        document.getElementById('image-viewer-img').src = imgEl.src;
        document.getElementById('image-viewer').classList.remove('hidden');
      };
      content.querySelector('#d-edit').onclick = () => { UI.closeSheet(); Forms.exerciseSheet(ex.dayId, ex); };
      content.querySelector('#d-del').onclick = () => {
        UI.closeSheet();
        UI.dialog({ title: 'حذف حرکت', text: `آیا از حذف «${ex.name}» مطمئن هستی؟`, danger: true, confirmText: 'حذف', onConfirm: async () => {
          await DB.delete('exercises', ex.id);
          await Data.loadAll();
          Render.exercises();
          UI.toast('حرکت حذف شد', 'success');
        }});
      };
    }});
  },

  calendarDaySheet(ts) {
    const items = Data.historyOnDate(ts);
    const [jy, jm, jd] = Jalali.fromTimestamp(ts);
    if (!items.length) {
      UI.sheet(`
        <div class="sheet-title">${Utils.faDigits(jd)} ${CONFIG.jalaliMonths[jm-1]} ${Utils.faDigits(jy)}</div>
        <div class="empty-state" style="padding:24px 4px">
          <div class="empty-illustration">📭</div>
          <div class="empty-title">تمرینی ثبت نشده</div>
        </div>`);
      return;
    }
    UI.sheet(`
      <div class="sheet-title">${Utils.faDigits(jd)} ${CONFIG.jalaliMonths[jm-1]} ${Utils.faDigits(jy)}</div>
      <div class="list-container" style="margin-top:0">
        ${items.map(h => `
          <div class="entity-card">
            <div class="entity-swatch" style="background:var(--c-success)">✓</div>
            <div class="entity-body">
              <div class="entity-title">${Utils.escapeHTML(h.dayName)}</div>
              <div class="entity-sub"><span>${Utils.formatDuration(h.duration)}</span><span>${Utils.faDigits(h.completedCount)}/${Utils.faDigits(h.exerciseCount)} حرکت</span><span>${Utils.faDigits(h.completionPercent)}٪</span></div>
            </div>
          </div>`).join('')}
      </div>`);
  }
};

/* =========================================================
   14. WORKOUT ENGINE — Session
========================================================= */
const Session = {
  timerInterval: null,
  restInterval: null,

  async start(programId, dayId) {
    const day = Data.day(dayId);
    const exercises = Data.exercisesOf(dayId);
    if (!exercises.length) { UI.toast('این روز حرکتی ندارد'); return; }
    State.session = {
      programId, dayId, dayName: day.name,
      startTime: Utils.now(),
      exercises: exercises.map(e => ({ id: e.id, name: e.name, sets: e.sets, weight: e.weight, doneSets: new Array(e.sets).fill(false) })),
      currentIndex: 0
    };
    Nav.go('session');
    this.renderSession();
    this.timerInterval = setInterval(() => {
      const el = Math.floor((Utils.now() - State.session.startTime) / 1000);
      document.getElementById('session-timer').textContent = Utils.faDigits(Utils.formatDuration(el));
    }, 1000);
  },

  renderSession() {
    const s = State.session;
    document.getElementById('session-title').textContent = s.dayName;
    const list = document.getElementById('session-list');
    list.innerHTML = s.exercises.map((e, i) => `
      <div class="exercise-card session-item ${i===s.currentIndex?'current':''}" data-idx="${i}">
        <div class="exercise-body" style="width:100%">
          <div class="exercise-title-row"><span class="exercise-title">${Utils.escapeHTML(e.name)}</span></div>
          <div class="exercise-sub">${e.weight ? Utils.faDigits(e.weight) + ' کیلوگرم' : ''}</div>
          <div class="set-row">
            ${e.doneSets.map((done, si) => `<span class="set-pill ${done?'done':''}" data-set="${si}">${Utils.faDigits(si+1)}</span>`).join('')}
          </div>
        </div>
      </div>`).join('');
    this.updateProgress();

    list.querySelectorAll('.session-item').forEach(card => {
      const idx = parseInt(card.dataset.idx);
      card.querySelectorAll('[data-set]').forEach(pill => {
        pill.onclick = (e) => {
          e.stopPropagation();
          const si = parseInt(pill.dataset.set);
          const ex = s.exercises[idx];
          ex.doneSets[si] = !ex.doneSets[si];
          pill.classList.toggle('done', ex.doneSets[si]);
          Utils.vibrate(20);
          if (ex.doneSets[si]) this.maybeStartRest(ex);
          this.updateProgress();
          if (ex.doneSets.every(Boolean)) {
            s.currentIndex = Math.min(s.currentIndex + 1, s.exercises.length - 1);
            this.renderSession();
          }
        };
      });
      card.onclick = () => { s.currentIndex = idx; this.renderSession(); };
    });
  },

  maybeStartRest(ex) {
    UI.toast('ست ثبت شد ✓', 'success');
  },

  updateProgress() {
    const s = State.session;
    const totalSets = s.exercises.reduce((sum,e) => sum + e.doneSets.length, 0);
    const doneSets = s.exercises.reduce((sum,e) => sum + e.doneSets.filter(Boolean).length, 0);
    const pct = totalSets ? Math.round(doneSets/totalSets*100) : 0;
    document.getElementById('session-progress-fill').style.width = pct + '%';
    document.getElementById('session-progress-label').textContent = `${Utils.faDigits(pct)}٪`;
  },

  exit() {
    UI.dialog({ title: 'خروج از تمرین', text: 'پیشرفت این تمرین ذخیره نخواهد شد. مطمئنی؟', danger: true, confirmText: 'خروج', onConfirm: () => {
      clearInterval(this.timerInterval);
      State.session = null;
      Nav.go('home');
    }});
  },

  async finish() {
    const s = State.session;
    clearInterval(this.timerInterval);
    const duration = Math.floor((Utils.now() - s.startTime)/1000);
    const totalSets = s.exercises.reduce((sum,e) => sum + e.doneSets.length, 0);
    const doneSets = s.exercises.reduce((sum,e) => sum + e.doneSets.filter(Boolean).length, 0);
    const completionPercent = totalSets ? Math.round(doneSets/totalSets*100) : 0;
    const volume = s.exercises.reduce((sum,e) => sum + e.doneSets.filter(Boolean).length * (e.weight||0), 0);
    const entry = Models.historyEntry({
      programId: s.programId, dayId: s.dayId, dayName: s.dayName, date: Utils.now(),
      duration, exerciseCount: s.exercises.length, completedCount: s.exercises.filter(e=>e.doneSets.every(Boolean)).length,
      completionPercent, volume
    });
    await DB.put('history', entry);
    await Data.loadAll();
    Utils.vibrate([30,50,30]);

    document.getElementById('complete-sub').textContent = s.dayName;
    document.getElementById('complete-stats').innerHTML = `
      <div class="complete-stat"><div class="complete-stat-value">${Utils.faDigits(Utils.formatDuration(duration))}</div><div class="complete-stat-label">زمان تمرین</div></div>
      <div class="complete-stat"><div class="complete-stat-value">${Utils.faDigits(entry.completedCount)}/${Utils.faDigits(entry.exerciseCount)}</div><div class="complete-stat-label">حرکات کامل</div></div>
      <div class="complete-stat"><div class="complete-stat-value">${Utils.faDigits(completionPercent)}٪</div><div class="complete-stat-label">درصد تکمیل</div></div>
      <div class="complete-stat"><div class="complete-stat-value">${Utils.faDigits(Math.round(volume))}</div><div class="complete-stat-label">حجم (کیلوگرم)</div></div>`;
    document.getElementById('complete-motivation').textContent = CONFIG.motivations[Math.floor(Math.random()*CONFIG.motivations.length)];
    State.session = null;
    Nav.go('complete');
  }
};

/* =========================================================
   15. BACKUP & RESTORE
========================================================= */
const Backup = {
  async exportData() {
    const [programs, days, exercises, media, history] = await Promise.all([
      DB.getAll('programs'), DB.getAll('days'), DB.getAll('exercises'), DB.getAll('media'), DB.getAll('history')
    ]);
    const payload = { version: 1, exportedAt: Utils.now(), settings: Settings.data, programs, days, exercises, media, history };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `peishran-backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    UI.toast('پشتیبان ساخته شد', 'success');
  },
  async importData(file) {
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (!payload.programs) throw new Error('invalid');
      UI.dialog({ title: 'بازیابی داده‌ها', text: `این عملیات ${payload.programs.length} برنامه، ${payload.exercises?.length||0} حرکت و ${payload.history?.length||0} رکورد تاریخچه را جایگزین داده فعلی می‌کند.`, confirmText: 'جایگزینی', danger: true, onConfirm: async () => {
        for (const store of ['programs','days','exercises','media','history']) await DB.clear(store);
        for (const p of payload.programs||[]) await DB.put('programs', p);
        for (const d of payload.days||[]) await DB.put('days', d);
        for (const e of payload.exercises||[]) await DB.put('exercises', e);
        for (const m of payload.media||[]) await DB.put('media', m);
        for (const h of payload.history||[]) await DB.put('history', h);
        if (payload.settings) { Settings.data = payload.settings; LS.set('settings', Settings.data); }
        await Data.loadAll();
        Theme.init();
        UI.toast('داده‌ها با موفقیت بازیابی شد', 'success');
        Nav.go('home');
      }});
    } catch (e) {
      UI.toast('فایل پشتیبان نامعتبر است', 'danger');
    }
  }
};

/* =========================================================
   11. EVENT SYSTEM / 20. APP INITIALIZATION
========================================================= */
function bindGlobalEvents() {
  document.querySelectorAll('.nav-item').forEach(btn => btn.onclick = () => Nav.go(btn.dataset.nav));

  document.getElementById('btn-back-days').onclick = () => Nav.go('programs');
  document.getElementById('btn-back-exercises').onclick = () => Nav.go('days', { programId: State.currentProgramId });
  document.getElementById('btn-exit-session').onclick = () => Session.exit();
  document.getElementById('btn-complete-done').onclick = () => Nav.go('home');

  document.getElementById('btn-search-programs').onclick = () => {
    const wrap = document.getElementById('programs-search-wrap');
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) document.getElementById('programs-search').focus();
  };
  document.getElementById('programs-search').addEventListener('input', () => Render.programs());

  document.getElementById('fab').onclick = () => {
    if (State.page === 'programs') Forms.programSheet();
    else if (State.page === 'days') Forms.daySheet(State.currentProgramId);
    else if (State.page === 'exercises') Forms.exerciseSheet(State.currentDayId);
  };

  document.querySelectorAll('#stats-range .seg-btn').forEach(btn => btn.onclick = () => {
    State.statsRange = btn.dataset.range;
    Render.stats();
  });

  document.getElementById('cal-prev').onclick = () => {
    State.calendarMonth--; if (State.calendarMonth < 1) { State.calendarMonth = 12; State.calendarYear--; }
    Render.calendar();
  };
  document.getElementById('cal-next').onclick = () => {
    State.calendarMonth++; if (State.calendarMonth > 12) { State.calendarMonth = 1; State.calendarYear++; }
    Render.calendar();
  };

  // settings
  document.getElementById('toggle-dark').onchange = (e) => Theme.toggle(e.target.checked);
  document.getElementById('toggle-anim').onchange = (e) => Settings.set('animations', e.target.checked);
  document.getElementById('toggle-vibrate').onchange = (e) => Settings.set('vibrate', e.target.checked);
  document.getElementById('setting-username').oninput = (e) => { Settings.set('username', e.target.value || 'کاربر'); };
  document.getElementById('setting-rest').onchange = (e) => Settings.set('defaultRest', parseInt(e.target.value) || 60);

  document.getElementById('btn-export').onclick = () => Backup.exportData();
  document.getElementById('btn-import').onclick = () => document.getElementById('import-file').click();
  document.getElementById('import-file').onchange = (e) => { if (e.target.files[0]) Backup.importData(e.target.files[0]); };
  document.getElementById('btn-clear-data').onclick = () => {
    UI.dialog({ title: 'پاک کردن تمام داده‌ها', text: 'تمام برنامه‌ها، حرکات، تصاویر و تاریخچه‌ی تمرین برای همیشه حذف می‌شود. این عملیات قابل بازگشت نیست.', danger: true, confirmText: 'پاک کردن همه', onConfirm: async () => {
      for (const store of CONFIG.stores) await DB.clear(store);
      await Data.loadAll();
      UI.toast('تمام داده‌ها پاک شد', 'success');
      Nav.go('home');
    }});
  };

  document.getElementById('image-viewer-close').onclick = () => document.getElementById('image-viewer').classList.add('hidden');

  // FAB hide on scroll
  let lastScroll = 0;
  window.addEventListener('scroll', () => {
    const cur = window.scrollY;
    const fab = document.getElementById('fab');
    if (cur > lastScroll && cur > 60) fab.classList.add('fab-hidden');
    else fab.classList.remove('fab-hidden');
    lastScroll = cur;
  }, { passive: true });

  // session complete trigger: long-press timer area completes when all done — provide explicit button via progress tap
  document.getElementById('session-progress-fill').parentElement.addEventListener('dblclick', () => {});
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { UI.closeSheet(); UI.closeDialog(); } });
}

// finish-session floating action inside session list (append a finish button dynamically)
const _origRenderSession = Session.renderSession.bind(Session);
Session.renderSession = function () {
  _origRenderSession();
  const list = document.getElementById('session-list');
  const finishWrap = document.createElement('div');
  finishWrap.style.marginTop = '20px';
  finishWrap.innerHTML = `<button class="btn-primary btn-block" id="btn-finish-session">پایان تمرین</button>`;
  list.appendChild(finishWrap);
  document.getElementById('btn-finish-session').onclick = () => {
    UI.dialog({ title: 'پایان تمرین', text: 'آیا می‌خواهی این تمرین را به پایان برسانی؟', confirmText: 'پایان', onConfirm: () => Session.finish() });
  };
};

async function initApp() {
  Settings.load();
  Theme.init();
  document.getElementById('setting-username').value = Settings.get('username','کاربر');
  document.getElementById('setting-rest').value = Settings.get('defaultRest', 60);
  document.getElementById('toggle-anim').checked = Settings.get('animations', true);
  document.getElementById('toggle-vibrate').checked = Settings.get('vibrate', true);

  try {
    await DB.open();
    await Data.loadAll();
  } catch (e) {
    UI.toast('خطا در بارگذاری پایگاه داده', 'danger');
  }

  bindGlobalEvents();

  const startPage = Settings.get('lastPage', 'home');
  Nav.go(['home','programs','calendar','stats','settings'].includes(startPage) ? startPage : 'home');

  // splash out
  setTimeout(() => {
    document.getElementById('splash').classList.add('fade-out');
    document.getElementById('app').classList.remove('hidden');
    setTimeout(() => document.getElementById('splash').remove(), 450);
  }, 1400);

  // register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', initApp);
