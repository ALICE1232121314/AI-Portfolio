/**
 * River Note - Core Client Application Logic
 * Focuses on high-performance animations, fluid spring interactions,
 * local data models, and Canvas pixel-art weather loops.
 */

// ==========================================
// 1. 本地数据模型与持久化封装 (Data Model & Storage)
// ==========================================

const DB_KEYS = {
  NOTES: 'river_note_notes',
  CATEGORIES: 'river_note_categories',
  DIARIES: 'river_note_diaries',
  THEME: 'river_note_theme'
};

// 预置默认数据，保证首次打开具有高颜值展示
const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: '工作', color: 'hsl(210, 10%, 60%)' },
  { id: 'cat-2', name: '生活', color: 'hsl(210, 10%, 60%)' },
  { id: 'cat-3', name: '灵感', color: 'hsl(210, 10%, 60%)' },
  { id: 'cat-4', name: '随笔', color: 'hsl(210, 10%, 60%)' }
];

const DEFAULT_NOTES = [
  {
    id: 'note-1',
    title: '极简哲学',
    content: '极简主义不意味着空无一物，而是将注意力精确地聚焦在最核心的要素上。River Note 的设计哲学就是如此。',
    categoryId: 'cat-3',
    createdAt: Date.now() - 3600000 * 2,
    updatedAt: Date.now() - 3600000 * 2
  },
  {
    id: 'note-2',
    title: '交互终稿',
    content: '下周一需要提交 River Note 视觉交互规范终稿。记得和开发确认 Haptic 物理马达的震动延迟控制在 10ms 内。',
    categoryId: 'cat-1',
    createdAt: Date.now() - 3600000 * 5,
    updatedAt: Date.now() - 3600000 * 5
  },
  {
    id: 'note-3',
    title: '随笔事项',
    content: '买一束白色郁金香，换掉书桌上的旧花。晚上海边散步。',
    categoryId: 'cat-2',
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now() - 3600000 * 24
  }
];

const DEFAULT_DIARIES = [
  {
    id: 'diary-1',
    content: '今天黄昏时分下了一场暴雨。坐在窗前写代码，听着雨水拍打着芭蕉叶的声音。像素天气的小雨滴动画卡点滴落，非常治愈。希望这款应用能像一条平静流淌的河，默默承载用户的每一份心绪。',
    weatherType: 'rainy',
    createdAt: Date.now()
  },
  {
    id: 'diary-2',
    content: '清晨微风徐徐，阳光洒在键盘上，泛起温柔的光。完成了悬浮窗的弹性物理引擎调试，松手吸附的那一刻，阻尼回弹效果非常细腻。全部本地存储，没有云端的嘈杂，只有此刻的纯粹。',
    weatherType: 'sunny',
    createdAt: Date.now() - 86400000
  }
];

const Storage = {
  get(key, defaultValue) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.error('Local Storage read error', e);
      return defaultValue;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Local Storage write error', e);
    }
  }
};

// ==========================================
// 2. 状态机管理定义 (State Machines)
// ==========================================

// 悬浮窗状态定义
const WindowStates = {
  DOCKED: 'Docked',            // 贴边闲置
  DRAGGING: 'Dragging',        // 拖拽中
  EXPANDED: 'Expanded',        // 点击展开为编辑面板
  LONGPRESSING: 'LongPressing' // 长按唤出分类归档盘
};

class AppState {
  constructor() {
    this.notes = Storage.get(DB_KEYS.NOTES, DEFAULT_NOTES);
    this.categories = Storage.get(DB_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    this.diaries = Storage.get(DB_KEYS.DIARIES, DEFAULT_DIARIES);
    this.theme = Storage.get(DB_KEYS.THEME, 'light');
    this.lang = Storage.get('river_note_language', 'zh');

    // 当前视图状态
    this.currentTab = 'notes'; // 'notes' | 'diaries'
    this.activeCategoryFilter = 'all'; // notes 筛选

    // 悬浮窗状态
    this.windowState = WindowStates.DOCKED;
    this.activeNoteId = null; // 当前编辑中的 note id (null 表示新建)

    // UI状态：当前新建的日记天气选择
    this.selectedDiaryWeather = 'sunny';
    this.editingDiaryId = null; // 编辑日记 id
  }

  saveLanguage() {
    Storage.set('river_note_language', this.lang);
  }

  saveNotes() {
    Storage.set(DB_KEYS.NOTES, this.notes);
    const currentBridge = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins.NoteBridgePlugin : null;
    if (currentBridge) {
      currentBridge.saveNotes({ value: JSON.stringify(this.notes) });
    }
  }
  saveCategories() {
    Storage.set(DB_KEYS.CATEGORIES, this.categories);
    const currentBridge = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins.NoteBridgePlugin : null;
    if (currentBridge) {
      currentBridge.saveCategories({ value: JSON.stringify(this.categories) });
    }
  }
  saveDiaries() { Storage.set(DB_KEYS.DIARIES, this.diaries); }
  saveTheme() { Storage.set(DB_KEYS.THEME, this.theme); }
}

const state = new AppState();

// ==========================================
// 3. 弹性物理引擎 (Spring Physics Simulator)
// ==========================================

class SpringSimulator {
  /**
   * @param {number} stiffness 刚度 (弹簧拉力系数)
   * @param {number} damping 阻尼 (空气/材料摩擦力)
   * @param {number} mass 质量 (惯性)
   */
  constructor(stiffness = 180, damping = 15, mass = 1.0) {
    this.k = stiffness;
    this.c = damping;
    this.m = mass;

    this.x = 0;      // 当前位置
    this.v = 0;      // 当前速度
    this.target = 0; // 目标位置
    this.isAnimating = false;
  }

  snapTo(current, target, currentVelocity = 0) {
    this.x = current;
    this.target = target;
    this.v = currentVelocity;
    this.isAnimating = true;
  }

  // 步进模拟，返回新的值以及是否已稳定
  update(dt = 0.016) {
    if (!this.isAnimating) return { val: this.x, done: true };

    const displacement = this.x - this.target;
    // 弹簧胡克定律力 F = -k * x
    const springForce = -this.k * displacement;
    // 阻尼力 F = -c * v
    const dampingForce = -this.c * this.v;
    // 牛顿第二定律 F = m * a -> a = F / m
    const acceleration = (springForce + dampingForce) / this.m;

    // 速度与位置更新
    this.v += acceleration * dt;
    this.x += this.v * dt;

    // 稳定阀值检查 (速度极低且非常接近目标)
    if (Math.abs(this.v) < 0.1 && Math.abs(this.x - this.target) < 0.05) {
      this.x = this.target;
      this.v = 0;
      this.isAnimating = false;
      return { val: this.x, done: true };
    }

    return { val: this.x, done: false };
  }
}

// ==========================================
// 4. 像素天气动画渲染引擎 (Pixel Art Render Ticker)
// ==========================================

const PixelWeatherRenderer = {
  // 基础 24x24 渲染规范
  resolution: 24,

  // 定义天气调色板
  colors: {
    sunCenter: 'hsl(45, 100%, 55%)',
    sunRays: 'hsl(32, 100%, 55%)',
    cloudBody: 'hsl(210, 12%, 75%)',
    cloudBodyDark: 'hsl(220, 15%, 55%)',
    cloudShadow: 'hsl(210, 10%, 60%)',
    rainDrop: 'hsl(205, 85%, 65%)',
    lightning: 'hsl(55, 100%, 65%)',
    snowFlake: 'hsl(0, 0%, 98%)'
  },

  // 逐帧数据与几何运算
  drawSunny(ctx, time, width, height) {
    const scale = 1 + Math.sin(time * 0.005) * 0.04; // 微微缩放呼吸感
    const rotate = (time * 0.0005) % (Math.PI * 2);  // 极缓慢旋转

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rotate);
    ctx.scale(scale, scale);

    // 绘制太阳核心 (圆形像素块模拟)
    ctx.fillStyle = this.colors.sunCenter;
    // 画一个直径为 8 像素的近似圆
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.fillRect(-2, -4, 4, 8);

    // 绘制 4 条核心射线
    ctx.fillStyle = this.colors.sunRays;
    ctx.fillRect(-1, -7, 2, 2); // 上
    ctx.fillRect(-1, 5, 2, 2);  // 下
    ctx.fillRect(-7, -1, 2, 2); // 左
    ctx.fillRect(5, -1, 2, 2);  // 右

    // 呼吸节奏的辅助射线
    const pulseOffset = Math.sin(time * 0.01) > 0 ? 1 : 0;
    ctx.fillRect(-5 - pulseOffset, -5 - pulseOffset, 1, 1);
    ctx.fillRect(4 + pulseOffset, -5 - pulseOffset, 1, 1);
    ctx.fillRect(-5 - pulseOffset, 4 + pulseOffset, 1, 1);
    ctx.fillRect(4 + pulseOffset, 4 + pulseOffset, 1, 1);

    ctx.restore();
  },

  drawCloudy(ctx, time, width, height) {
    // 双乌云缓慢错开漂浮
    const driftX1 = Math.sin(time * 0.001) * 1.5;
    const driftX2 = Math.cos(time * 0.0012) * 1.2;

    // 后云
    ctx.fillStyle = this.colors.cloudBodyDark;
    ctx.fillRect(4 + driftX2, 5, 12, 6);
    ctx.fillRect(6 + driftX2, 3, 8, 8);

    // 前云
    ctx.fillStyle = this.colors.cloudShadow;
    ctx.fillRect(2 + driftX1, 8, 14, 6);
    ctx.fillStyle = this.colors.cloudBody;
    ctx.fillRect(3 + driftX1, 7, 12, 6);
    ctx.fillRect(5 + driftX1, 5, 8, 8);
  },

  drawRainy(ctx, time, width, height) {
    // 乌云底座
    ctx.fillStyle = this.colors.cloudShadow;
    ctx.fillRect(3, 4, 15, 6);
    ctx.fillStyle = this.colors.cloudBodyDark;
    ctx.fillRect(4, 3, 13, 6);
    ctx.fillRect(6, 1, 9, 8);

    // 雨滴卡点滴下 (帧周期管理)
    ctx.fillStyle = this.colors.rainDrop;
    const speed = 0.12;
    // 两滴交替下落
    const drop1Y = 8 + ((time * speed) % 12);
    const drop2Y = 8 + (((time + 300) * speed) % 12);

    if (drop1Y < 20) {
      ctx.fillRect(7, Math.floor(drop1Y), 1, 2);
    }
    if (drop2Y < 20) {
      ctx.fillRect(13, Math.floor(drop2Y), 1, 2);
    }
  },

  drawSnowy(ctx, time, width, height) {
    // 乌云底座
    ctx.fillStyle = this.colors.cloudBody;
    ctx.fillRect(3, 4, 15, 6);
    ctx.fillRect(5, 2, 10, 8);

    // 雪花摇曳飘落
    ctx.fillStyle = this.colors.snowFlake;
    const speed = 0.05;
    const snow1Y = 8 + ((time * speed) % 11);
    const snow1X = 6 + Math.sin(time * 0.01) * 1.5;

    const snow2Y = 8 + (((time + 500) * speed) % 11);
    const snow2X = 14 + Math.cos(time * 0.012) * 1.5;

    // 画像素十字雪花
    ctx.fillRect(Math.floor(snow1X), Math.floor(snow1Y), 1, 1);
    ctx.fillRect(Math.floor(snow2X), Math.floor(snow2Y), 1, 1);
  },

  // 渲染管理器入口
  render(canvas, weatherType, time) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 执行具体天气的像素指令
    switch (weatherType) {
      case 'sunny':
        this.drawSunny(ctx, time, canvas.width, canvas.height);
        break;
      case 'cloudy':
        this.drawCloudy(ctx, time, canvas.width, canvas.height);
        break;
      case 'rainy':
        this.drawRainy(ctx, time, canvas.width, canvas.height);
        break;
      case 'snowy':
        this.drawSnowy(ctx, time, canvas.width, canvas.height);
        break;
      default:
        this.drawSunny(ctx, time, canvas.width, canvas.height);
    }
  }
};

// 全局像素动画帧循环时钟 (统一驱动，极大降低能耗)
class WeatherTicker {
  constructor() {
    this.canvases = new Set();
    this.isTicking = false;
    this.tick = this.tick.bind(this);
  }

  register(canvas, weatherType) {
    // 设置 Canvas 分辨率为 24x24，由 CSS 拉伸至屏幕实际尺寸
    canvas.width = PixelWeatherRenderer.resolution;
    canvas.height = PixelWeatherRenderer.resolution;
    this.canvases.add({ element: canvas, type: weatherType });

    if (!this.isTicking && this.canvases.size > 0) {
      this.isTicking = true;
      requestAnimationFrame(this.tick);
    }
  }

  unregister(canvas) {
    for (let item of this.canvases) {
      if (item.element === canvas) {
        this.canvases.delete(item);
        break;
      }
    }
    if (this.canvases.size === 0) {
      this.isTicking = false;
    }
  }

  clearAll() {
    this.canvases.clear();
    this.isTicking = false;
  }

  tick(timestamp) {
    if (!this.isTicking) return;

    for (let item of this.canvases) {
      // 检查 DOM 是否还在页面上，若不在则自动卸载
      if (!document.body.contains(item.element)) {
        this.canvases.delete(item);
        continue;
      }
      PixelWeatherRenderer.render(item.element, item.type, timestamp);
    }

    requestAnimationFrame(this.tick);
  }
}

const globalWeatherTicker = new WeatherTicker();

// ==========================================
// 5. DOM 绑定、交互手势拦截与物理动效实现
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM 引用获取 ---
  const appContainer = document.getElementById('app-container');
  const themeToggle = document.getElementById('theme-toggle');
  const floatToggleBtn = document.getElementById('float-toggle');

  // 选项卡
  const notesTab = document.getElementById('notes-tab');
  const diariesTab = document.getElementById('diaries-tab');
  const profileTab = document.getElementById('profile-tab');
  const navBtnNotes = document.getElementById('nav-btn-notes');
  const navBtnDiaries = document.getElementById('nav-btn-diaries');
  const navBtnProfile = document.getElementById('nav-btn-profile');

  // 分类与笔记列表
  const categoriesBar = document.getElementById('categories-bar');
  const addCatBtn = document.getElementById('add-cat-btn');
  const notesGrid = document.getElementById('notes-grid');
  const notesEmpty = document.getElementById('notes-empty');

  // 日记流列表
  const diariesTimeline = document.getElementById('diaries-timeline');
  const diariesEmpty = document.getElementById('diaries-empty');
  const newDiaryBtn = document.getElementById('new-diary-btn');

  // 搜索相关 DOM
  const searchToggleBtn = document.getElementById('search-toggle-btn');
  const searchBarContainer = document.getElementById('search-bar-container');
  const searchInput = document.getElementById('search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const dateSearchBtn = document.getElementById('date-search-btn');
  const dateSearchPicker = document.getElementById('date-search-picker');
  const filterStatusBar = document.getElementById('filter-status-bar');
  const filterStatusText = document.getElementById('filter-status-text');
  const clearFilterChipBtn = document.getElementById('clear-filter-chip-btn');

  // 设置页相关 DOM
  const settingLangSelect = document.getElementById('setting-lang-select');
  const btnExportData = document.getElementById('btn-export-data');
  const btnCopyData = document.getElementById('btn-copy-data');

  // 悬浮窗
  const floatingBall = document.getElementById('floating-ball');

  // 扇形分类气泡层
  const radialOverlay = document.getElementById('radial-overlay');
  const radialMenu = document.getElementById('radial-menu');
  const radialCenterDot = document.getElementById('radial-center-dot');

  // 笔记编辑面板
  const editorOverlay = document.getElementById('editor-overlay');
  const editorPanel = document.getElementById('editor-panel');
  const editorCloseBtn = document.getElementById('editor-close-btn');
  const noteTitleInput = document.getElementById('note-title-input');
  const noteTextarea = document.getElementById('note-textarea');
  const noteCatSelect = document.getElementById('note-cat-select');
  const noteSaveBtn = document.getElementById('note-save-btn');
  const noteDeleteBtn = document.getElementById('note-delete-btn');
  const panelTitleText = document.getElementById('panel-title-text');

  // 日记模态框
  const diaryModal = document.getElementById('diary-modal');
  const diaryCloseBtn = document.getElementById('diary-close-btn');
  const diaryTextarea = document.getElementById('diary-textarea');
  const diarySaveBtn = document.getElementById('diary-save-btn');
  const diaryDeleteBtn = document.getElementById('diary-delete-btn');
  const weatherOptions = document.getElementById('weather-options');

  // 新建分类模态框
  const catModal = document.getElementById('cat-modal');
  const catCloseBtn = document.getElementById('cat-close-btn');
  const catNameInput = document.getElementById('cat-name-input');
  const catSaveBtn = document.getElementById('cat-save-btn');

  // 过滤变量
  let filterKeyword = '';
  let filterDate = ''; // YYYY-MM-DD

  // --- 初始化状态 ---
  // 应用主题
  if (state.theme === 'dark') {
    document.body.className = 'theme-dark';
  } else {
    document.body.className = 'theme-light';
  }

  // 弹簧模拟器实例
  const floatXSpring = new SpringSimulator(150, 14, 1); // 横向回弹
  const floatYSpring = new SpringSimulator(150, 14, 1); // 纵向回弹

  // 悬浮窗拖拽与按压相关变量
  let ballX = parseFloat(floatingBall.style.left);
  let ballY = parseFloat(floatingBall.style.top);
  let startTouchX = 0;
  let startTouchY = 0;
  let startBallLeft = 0;
  let startBallTop = 0;
  let isMoving = false;
  let longPressTimeout = null;
  let radialCenterCoord = { x: 0, y: 0 };
  let selectedBubbleCatId = null;

  // --- 列表渲染逻辑 (Render Lists) ---

  // 渲染分类选择栏
  function renderCategoriesBar() {
    // 渲染主页的分类滚动条
    const activeFilter = state.activeCategoryFilter;
    let html = `<button class="category-chip ${activeFilter === 'all' ? 'active' : ''}" data-category="all" id="btn-cat-all">全部</button>`;

    state.categories.forEach(cat => {
      html += `
        <button class="category-chip ${activeFilter === cat.id ? 'active' : ''}" data-category="${escapeHTML(String(cat.id))}" style="--tag-color: ${escapeHTML(cat.color)}; --tag-bg: ${escapeHTML(cat.color.replace(')', ', 0.1)'))}">
          ${escapeHTML(cat.name)}
        </button>
      `;
    });
    categoriesBar.innerHTML = html;

    // 绑定主页分类点击事件
    categoriesBar.querySelectorAll('.category-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeCategoryFilter = btn.dataset.category;
        renderCategoriesBar();
        renderNotesList();
      });
    });

    // 渲染笔记面板里的分类下拉菜单
    let selectHtml = '<option value="">无分类</option>';
    state.categories.forEach(cat => {
      selectHtml += `<option value="${escapeHTML(String(cat.id))}">${escapeHTML(cat.name)}</option>`;
    });
    noteCatSelect.innerHTML = selectHtml;
  }

  // 渲染笔记卡片
  function renderNotesList() {
    let filteredNotes = state.activeCategoryFilter === 'all'
      ? state.notes
      : state.notes.filter(n => n.categoryId === state.activeCategoryFilter);

    // 应用搜索关键词
    if (filterKeyword) {
      const kw = filterKeyword.toLowerCase();
      filteredNotes = filteredNotes.filter(n =>
        (n.title && n.title.toLowerCase().includes(kw)) ||
        (n.content && n.content.toLowerCase().includes(kw))
      );
    }

    // 应用日期定位
    if (filterDate) {
      filteredNotes = filteredNotes.filter(n => {
        const d = new Date(n.updatedAt);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const date = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${date}` === filterDate;
      });
    }

    // 排序：最新的笔记在前面
    filteredNotes.sort((a, b) => b.updatedAt - a.updatedAt);

    if (filteredNotes.length === 0) {
      notesGrid.style.display = 'none';
      notesEmpty.style.display = 'flex';
      return;
    }

    notesGrid.style.display = 'grid';
    notesEmpty.style.display = 'none';

    notesGrid.innerHTML = '';
    filteredNotes.forEach(note => {
      const cat = state.categories.find(c => c.id === note.categoryId);
      const catName = cat ? cat.name : '无';
      const catColor = cat ? cat.color : 'var(--primary-color)';
      const catBg = cat ? cat.color.replace(')', ', 0.12)') : 'var(--primary-light)';

      const card = document.createElement('div');
      card.className = 'note-card';
      card.style.setProperty('--tag-color', catColor);
      card.style.setProperty('--tag-bg', catBg);
      const titleHtml = note.title ? `<div class="note-card-title-text">${escapeHTML(note.title)}</div>` : '';
      card.innerHTML = `
        <div>
          ${titleHtml}
          <div class="note-card-content">${escapeHTML(note.content)}</div>
        </div>
        <div class="note-card-footer">
          <span class="note-card-date">${formatDate(note.updatedAt)}</span>
          ${cat ? `<span class="note-card-tag">${escapeHTML(catName)}</span>` : ''}
        </div>
      `;

      let isLongPressed = false;

      card.addEventListener('pointerdown', (e) => {
        isLongPressed = false;
        const startX = e.clientX;
        const startY = e.clientY;

        const timer = setTimeout(() => {
          isLongPressed = true;
          triggerHapticFeedback();
          if (confirm("确认删除这条碎片笔记吗？")) {
            state.notes = state.notes.filter(n => n.id !== note.id);
            state.saveNotes();
            renderNotesList();
          }
        }, 600);

        const clearTimer = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (Math.hypot(dx, dy) > 10 || ev.type !== 'pointermove') {
            clearTimeout(timer);
          }
        };

        const onPointerUp = (ev) => {
          clearTimeout(timer);
          window.removeEventListener('pointermove', clearTimer);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
        };

        window.addEventListener('pointermove', clearTimer);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
      });

      card.addEventListener('click', (e) => {
        if (isLongPressed) {
          e.preventDefault();
          e.stopPropagation();
          isLongPressed = false;
          return;
        }
        openNoteEditor(note.id);
      });

      notesGrid.appendChild(card);
    });
  }

  // 渲染日记流
  function renderDiariesList() {
    let filteredDiaries = [...state.diaries];

    // 应用关键词搜索
    if (filterKeyword) {
      const kw = filterKeyword.toLowerCase();
      filteredDiaries = filteredDiaries.filter(d =>
        d.content && d.content.toLowerCase().includes(kw)
      );
    }

    // 应用日期定位
    if (filterDate) {
      filteredDiaries = filteredDiaries.filter(d => {
        const dateObj = new Date(d.createdAt);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const date = String(dateObj.getDate()).padStart(2, '0');
        return `${year}-${month}-${date}` === filterDate;
      });
    }

    // 排序：最新的日记在最上面
    const sortedDiaries = filteredDiaries.sort((a, b) => b.createdAt - a.createdAt);

    if (sortedDiaries.length === 0) {
      diariesTimeline.style.display = 'none';
      diariesEmpty.style.display = 'flex';
      return;
    }

    diariesTimeline.style.display = 'flex';
    diariesEmpty.style.display = 'none';

    diariesTimeline.innerHTML = '';

    sortedDiaries.forEach(diary => {
      const card = document.createElement('article');
      card.className = 'diary-card';

      const dateObj = new Date(diary.createdAt);
      const monthStr = `${dateObj.getMonth() + 1}月`;
      const dayStr = `${dateObj.getDate()}日`;
      const fullDate = `${dateObj.getFullYear()}年${monthStr}${dayStr}`;

      card.innerHTML = `
        <div class="diary-time-axis">
          <div class="diary-dot"></div>
          <span class="diary-time-month">${monthStr}</span>
        </div>
        <div class="diary-card-body">
          <div class="diary-card-header">
            <h3 class="diary-card-date">${dayStr}</h3>
            <canvas class="pixel-weather-canvas" data-weather="${escapeHTML(String(diary.weatherType))}" title="${getWeatherCN(diary.weatherType)}"></canvas>
          </div>
          <p class="diary-card-text">${escapeHTML(diary.content)}</p>
        </div>
      `;

      // 绑定编辑日记
      card.querySelector('.diary-card-body').addEventListener('click', (e) => {
        // 如果点击的是 Canvas，只触发天气切换彩蛋动画
        if (e.target.tagName === 'CANVAS') {
          playCanvasBounce(e.target);
          return;
        }
        openDiaryEditor(diary.id);
      });

      diariesTimeline.appendChild(card);

      // 将 canvas 挂载到全局时钟，启动像素循环动画
      const canvas = card.querySelector('.pixel-weather-canvas');
      globalWeatherTicker.register(canvas, diary.weatherType);
    });
  }

  // --- 视图与选项卡切换状态机 (Tab Transition State Machine) ---
  function switchTab(tabId) {
    if (state.currentTab === tabId) return;

    const tabsMap = {
      notes: { tab: notesTab, btn: navBtnNotes },
      diaries: { tab: diariesTab, btn: navBtnDiaries },
      profile: { tab: profileTab, btn: navBtnProfile }
    };

    const oldTabObj = tabsMap[state.currentTab];
    const newTabObj = tabsMap[tabId];

    if (!oldTabObj || !newTabObj) return;

    // 改变活动状态
    oldTabObj.btn.classList.remove('active');
    newTabObj.btn.classList.add('active');

    // 执行平滑切换动效：根据数组顺序判断滑动方向
    const tabsOrder = ['notes', 'diaries', 'profile'];
    const oldIndex = tabsOrder.indexOf(state.currentTab);
    const newIndex = tabsOrder.indexOf(tabId);
    const isSlideLeft = newIndex > oldIndex;

    oldTabObj.tab.style.position = 'absolute';
    oldTabObj.tab.style.width = 'calc(100% - 40px)';

    if (isSlideLeft) {
      // 往左滑出效果
      oldTabObj.tab.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      oldTabObj.tab.style.opacity = '0';
      oldTabObj.tab.style.transform = 'translateX(-40px)';

      newTabObj.tab.style.display = 'block';
      newTabObj.tab.style.opacity = '0';
      newTabObj.tab.style.transform = 'translateX(40px)';
      newTabObj.tab.offsetHeight;
      newTabObj.tab.style.transition = 'opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
      newTabObj.tab.style.opacity = '1';
      newTabObj.tab.style.transform = 'translateX(0)';
    } else {
      // 往右滑出效果
      oldTabObj.tab.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      oldTabObj.tab.style.opacity = '0';
      oldTabObj.tab.style.transform = 'translateX(40px)';

      newTabObj.tab.style.display = 'block';
      newTabObj.tab.style.opacity = '0';
      newTabObj.tab.style.transform = 'translateX(-40px)';
      newTabObj.tab.offsetHeight;
      newTabObj.tab.style.transition = 'opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
      newTabObj.tab.style.opacity = '1';
      newTabObj.tab.style.transform = 'translateX(0)';
    }

    setTimeout(() => {
      oldTabObj.tab.style.display = 'none';
      oldTabObj.tab.style.position = '';
      oldTabObj.tab.style.width = '';
      oldTabObj.tab.style.transform = '';
      oldTabObj.tab.classList.remove('active');

      newTabObj.tab.classList.add('active');
      newTabObj.tab.style.transform = '';

      state.currentTab = tabId;

      // 如果进入日记页，确保日记页的 Canvas 正在正常播放
      if (tabId === 'diaries') {
        renderDiariesList();
      }
    }, 300);
  }

  navBtnNotes.addEventListener('click', () => switchTab('notes'));
  navBtnDiaries.addEventListener('click', () => switchTab('diaries'));
  navBtnProfile.addEventListener('click', () => switchTab('profile'));

  // --- 悬浮窗物理动效交互逻辑 (Floating Ball Logic) ---

  // 重新计算吸附位置与弹簧归档
  function snapBallToEdge() {
    const screenWidth = window.innerWidth;
    const ballWidth = floatingBall.offsetWidth;
    const currentX = parseFloat(floatingBall.style.left);

    // 计算离左边还是右边近
    const targetX = (currentX + ballWidth / 2 < screenWidth / 2)
      ? 20 // 贴左侧
      : screenWidth - ballWidth - 20; // 贴右侧

    const currentY = parseFloat(floatingBall.style.top);
    // 上下边界约束
    const targetY = Math.max(80, Math.min(window.innerHeight - 120, currentY));

    // 启动弹簧模拟
    floatXSpring.snapTo(currentX, targetX);
    floatYSpring.snapTo(currentY, targetY);

    // 动效循环
    function physicsTick() {
      const stepX = floatXSpring.update(0.016);
      const stepY = floatYSpring.update(0.016);

      floatingBall.style.left = `${stepX.val}px`;
      floatingBall.style.top = `${stepY.val}px`;

      if (!stepX.done || !stepY.done) {
        requestAnimationFrame(physicsTick);
      } else {
        // 完成物理贴边，恢复 Docked 状态
        state.windowState = WindowStates.DOCKED;
        floatingBall.style.cursor = 'grab';
      }
    }

    requestAnimationFrame(physicsTick);
  }

  // 长按手势：扇形菜单弹出
  function triggerLongPressMenu(x, y) {
    state.windowState = WindowStates.LONGPRESSING;
    floatingBall.classList.add('expanded-state');

    // 震动触发 (模拟触觉反馈)
    triggerHapticFeedback();

    // 创建长按水波纹视觉效果
    createRippleEffect(x, y);

    // 显示扇形蒙层
    radialOverlay.classList.add('active');
    radialCenterDot.style.left = `${x}px`;
    radialCenterDot.style.top = `${y}px`;
    radialCenterCoord = { x, y };

    // 计算扇形分布参数
    // 我们围绕长按中心点放置 category 气泡
    // 如果长按在屏幕右侧，气泡向左侧扇形展开；反之亦然。
    const isLeft = x < window.innerWidth / 2;
    const startAngle = isLeft ? -Math.PI / 3 : Math.PI - Math.PI / 3;
    const endAngle = isLeft ? Math.PI / 3 : Math.PI + Math.PI / 3;

    radialMenu.innerHTML = '';
    selectedBubbleCatId = null;

    const count = state.categories.length + 1; // 分类气泡数 + 1个“新建”气泡
    const radius = 95; // 扇形展开半径

    for (let i = 0; i < count; i++) {
      const angle = startAngle + (i / (count - 1)) * (endAngle - startAngle);
      const bx = x + Math.cos(angle) * radius;
      const by = y + Math.sin(angle) * radius;

      const bubble = document.createElement('div');
      bubble.className = 'radial-bubble';

      if (i < state.categories.length) {
        const cat = state.categories[i];
        bubble.dataset.type = 'category';
        bubble.dataset.id = cat.id;
        bubble.style.setProperty('--bubble-color', cat.color);
        bubble.style.setProperty('--bubble-color-rgba', cat.color.replace(')', ', 0.3)'));
        bubble.innerText = cat.name;
      } else {
        // 最后一个是新建分类
        bubble.dataset.type = 'new';
        bubble.style.setProperty('--bubble-color', 'var(--text-secondary)');
        bubble.style.setProperty('--bubble-color-rgba', 'rgba(0,0,0,0.1)');
        bubble.innerText = '+';
      }

      bubble.style.left = `${x}px`;
      bubble.style.top = `${y}px`;
      radialMenu.appendChild(bubble);

      // 强制重绘，触发弹出动画 (卡点微动效)
      bubble.offsetHeight;
      setTimeout(() => {
        bubble.classList.add('pop-in');
        bubble.style.left = `${bx}px`;
        bubble.style.top = `${by}px`;
      }, i * 35); // 微妙的交错延迟 (Staggered Delay)
    }
  }

  // 在拖拽过程中检测手指/鼠标是否触碰到了某个气泡
  function updateRadialHoverSelection(currentX, currentY) {
    const bubbles = radialMenu.querySelectorAll('.radial-bubble');
    let closestBubble = null;
    let minDistance = 45; // 只有在 45px 内才会被选中吸附

    bubbles.forEach(bubble => {
      const rect = bubble.getBoundingClientRect();
      const bx = rect.left + rect.width / 2;
      const by = rect.top + rect.height / 2;
      const dist = Math.hypot(currentX - bx, currentY - by);

      bubble.classList.remove('active-hover');

      if (dist < minDistance) {
        minDistance = dist;
        closestBubble = bubble;
      }
    });

    if (closestBubble) {
      closestBubble.classList.add('active-hover');
      if (closestBubble.dataset.type === 'category') {
        selectedBubbleCatId = closestBubble.dataset.id;
        const cat = state.categories.find(c => c.id === selectedBubbleCatId);
        document.getElementById('radial-toast').innerText = `松手即归档至 [${escapeHTML(cat.name)}]`;
      } else {
        selectedBubbleCatId = 'new_cat';
        document.getElementById('radial-toast').innerText = '松手新建分类';
      }
    } else {
      selectedBubbleCatId = null;
      document.getElementById('radial-toast').innerText = '释放以归档';
    }
  }

  // --- 手势拦截与底层指针逻辑 (Pointer Gestures Handling) ---

  function onPointerDown(e) {
    // 仅响应鼠标左键或触摸屏
    if (e.button && e.button !== 0) return;

    // 如果已经在编辑面板展开状态，不做多余拖拽
    if (state.windowState === WindowStates.EXPANDED) return;

    state.windowState = WindowStates.DRAGGING;
    isMoving = false;

    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    startTouchX = clientX;
    startTouchY = clientY;

    startBallLeft = parseFloat(floatingBall.style.left) || 20;
    startBallTop = parseFloat(floatingBall.style.top) || 400;

    // 启动 500ms 长按定时器
    longPressTimeout = setTimeout(() => {
      triggerLongPressMenu(clientX, clientY);
    }, 500);

    // 监听后续指针移动与释放
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function onPointerMove(e) {
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    const dx = clientX - startTouchX;
    const dy = clientY - startTouchY;

    // 如果移动距离超过 8 像素，判定为拖拽，取消长按定时器
    if (Math.hypot(dx, dy) > 8) {
      if (longPressTimeout) {
        clearTimeout(longPressTimeout);
        longPressTimeout = null;
      }
      isMoving = true;
    }

    if (state.windowState === WindowStates.DRAGGING) {
      // 自由拖拽
      let newLeft = startBallLeft + dx;
      let newTop = startBallTop + dy;

      // 限制在屏幕内
      newLeft = Math.max(0, Math.min(window.innerWidth - floatingBall.offsetWidth, newLeft));
      newTop = Math.max(0, Math.min(window.innerHeight - floatingBall.offsetHeight, newTop));

      floatingBall.style.left = `${newLeft}px`;
      floatingBall.style.top = `${newTop}px`;
    }
    else if (state.windowState === WindowStates.LONGPRESSING) {
      // 处于长按状态下，手指在屏幕滑动，计算与各个分类气泡的碰撞吸附
      updateRadialHoverSelection(clientX, clientY);

      // 气泡有微弱的随动惯性 (手指拉力牵引中心点)
      const centerX = radialCenterCoord.x + dx * 0.15;
      const centerY = radialCenterCoord.y + dy * 0.15;
      radialCenterDot.style.left = `${centerX}px`;
      radialCenterDot.style.top = `${centerY}px`;
    }
  }

  function onPointerUp(e) {
    if (longPressTimeout) {
      clearTimeout(longPressTimeout);
      longPressTimeout = null;
    }

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);

    const oldState = state.windowState;

    if (oldState === WindowStates.DRAGGING) {
      if (!isMoving) {
        // 如果没有任何拖拽位移，判定为“纯点击”事件 -> 膨胀展开面板
        openNoteEditor(null);
      } else {
        // 拖动释放 -> 平滑吸附至屏幕最近边缘
        snapBallToEdge();
      }
    }
    else if (oldState === WindowStates.LONGPRESSING) {
      // 长按释放归档处理
      radialOverlay.classList.remove('active');
      floatingBall.classList.remove('expanded-state');

      if (selectedBubbleCatId) {
        if (selectedBubbleCatId === 'new_cat') {
          // 触发新建分类模态框
          openCategoryCreator();
        } else {
          // 将当前未归档或处于最顶层的笔记归档
          archiveLatestNoteToCategory(selectedBubbleCatId);
        }
      }

      // 平滑贴边
      snapBallToEdge();
    }
  }

  // 绑定悬浮窗手势
  floatingBall.addEventListener('pointerdown', onPointerDown);

  // --- 触觉模拟与微动效辅助 (Vibration & Visual Ripples) ---
  function triggerHapticFeedback() {
    if ('vibrate' in navigator) {
      navigator.vibrate(12); // 短暂轻微物理震动
    }
  }

  function createRippleEffect(x, y) {
    const ripple = document.createElement('div');
    ripple.className = 'touch-feedback-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.appendChild(ripple);

    // 播放完成后移除
    setTimeout(() => ripple.remove(), 400);
  }

  function playCanvasBounce(canvas) {
    canvas.style.transform = 'scale(0.85)';
    setTimeout(() => {
      canvas.style.transform = 'scale(1.2)';
      setTimeout(() => {
        canvas.style.transform = '';
      }, 150);
    }, 80);
  }

  // --- 笔记编辑处理流程 (Note Editor) ---
  function openNoteEditor(noteId) {
    state.windowState = WindowStates.EXPANDED;
    state.activeNoteId = noteId;

    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.zh;

    // 如果是编辑旧笔记
    if (noteId) {
      const note = state.notes.find(n => n.id === noteId);
      noteTitleInput.value = note.title || '';
      noteTextarea.value = note.content;
      noteCatSelect.value = note.categoryId || '';
      panelTitleText.innerText = dict.editNoteTitle;
      noteDeleteBtn.style.display = 'block';
    } else {
      // 新建笔记
      noteTitleInput.value = '';
      noteTextarea.value = '';
      noteCatSelect.value = state.activeCategoryFilter !== 'all' ? state.activeCategoryFilter : '';
      panelTitleText.innerText = dict.newNoteTitle;
      noteDeleteBtn.style.display = 'none';
    }

    // 悬浮窗置为展开姿态
    floatingBall.classList.add('expanded-state');
    editorOverlay.classList.add('active');

    // 在弹窗开启时自动聚焦
    setTimeout(() => noteTextarea.focus(), 150);
  }

  function closeNoteEditor() {
    editorOverlay.classList.remove('active');
    floatingBall.classList.remove('expanded-state');

    // 平滑贴边
    snapBallToEdge();
  }

  editorCloseBtn.addEventListener('click', closeNoteEditor);

  // 自定义点击背景关闭
  editorOverlay.addEventListener('click', (e) => {
    if (e.target === editorOverlay) closeNoteEditor();
  });

  // 保存笔记
  noteSaveBtn.addEventListener('click', () => {
    const title = noteTitleInput.value.trim();
    const content = noteTextarea.value.trim();
    if (!content) {
      closeNoteEditor();
      return;
    }

    const categoryId = noteCatSelect.value || null;

    if (state.activeNoteId) {
      // 更新
      const noteIndex = state.notes.findIndex(n => n.id === state.activeNoteId);
      if (noteIndex !== -1) {
        state.notes[noteIndex].title = title;
        state.notes[noteIndex].content = content;
        state.notes[noteIndex].categoryId = categoryId;
        state.notes[noteIndex].updatedAt = Date.now();
      }
    } else {
      // 新增
      const newNote = {
        id: `note-${Date.now()}`,
        title: title,
        content: content,
        categoryId: categoryId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      state.notes.push(newNote);
    }

    state.saveNotes();
    renderNotesList();
    closeNoteEditor();
  });

  // 删除笔记
  noteDeleteBtn.addEventListener('click', () => {
    if (state.activeNoteId) {
      state.notes = state.notes.filter(n => n.id !== state.activeNoteId);
      state.saveNotes();
      renderNotesList();
    }
    closeNoteEditor();
  });

  // 长按释放后，将最新的笔记归档到指定分类
  function archiveLatestNoteToCategory(catId) {
    if (state.notes.length === 0) return;

    // 排序找到最新更新的那个笔记卡片进行归档
    state.notes.sort((a, b) => b.updatedAt - a.updatedAt);
    state.notes[0].categoryId = catId;
    state.notes[0].updatedAt = Date.now();

    state.saveNotes();
    renderNotesList();

    // 气泡选中成功震动反馈
    triggerHapticFeedback();
  }

  // --- 日记处理流程 (Diaries & Pixel Weather Select) ---

  function openDiaryEditor(diaryId = null) {
    state.editingDiaryId = diaryId;

    if (diaryId) {
      const diary = state.diaries.find(d => d.id === diaryId);
      diaryTextarea.value = diary.content;
      state.selectedDiaryWeather = diary.weatherType;
      diaryDeleteBtn.style.display = 'block';
    } else {
      diaryTextarea.value = '';
      state.selectedDiaryWeather = 'sunny';
      diaryDeleteBtn.style.display = 'none';
    }

    // 初始化天气选择视觉高亮
    updateWeatherSelectorUI();

    // 打开模态框
    diaryModal.classList.add('active');
    setTimeout(() => diaryTextarea.focus(), 150);
  }

  function closeDiaryEditor() {
    diaryModal.classList.remove('active');
    state.editingDiaryId = null;
  }

  function updateWeatherSelectorUI() {
    weatherOptions.querySelectorAll('.weather-opt').forEach(opt => {
      const type = opt.dataset.weather;
      opt.classList.toggle('active', type === state.selectedDiaryWeather);
    });
  }

  // 绑定天气预览 Canvas 渲染
  function initWeatherSelectorPreviews() {
    const previews = weatherOptions.querySelectorAll('.weather-preview');
    previews.forEach(p => {
      const type = p.dataset.type;
      // 在每一个天气按钮里创建一个小的像素 Canvas 以展示动画
      const canvas = document.createElement('canvas');
      canvas.className = 'pixel-weather-canvas';
      p.appendChild(canvas);
      globalWeatherTicker.register(canvas, type);
    });
  }

  // 天气选项点击
  weatherOptions.querySelectorAll('.weather-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      state.selectedDiaryWeather = opt.dataset.weather;
      updateWeatherSelectorUI();
      triggerHapticFeedback();
    });
  });

  newDiaryBtn.addEventListener('click', () => openDiaryEditor(null));
  diaryCloseBtn.addEventListener('click', closeDiaryEditor);

  diaryModal.addEventListener('click', (e) => {
    if (e.target === diaryModal) closeDiaryEditor();
  });

  // 保存日记
  diarySaveBtn.addEventListener('click', () => {
    const content = diaryTextarea.value.trim();
    if (!content) {
      closeDiaryEditor();
      return;
    }

    if (state.editingDiaryId) {
      // 修改日记
      const index = state.diaries.findIndex(d => d.id === state.editingDiaryId);
      if (index !== -1) {
        state.diaries[index].content = content;
        state.diaries[index].weatherType = state.selectedDiaryWeather;
      }
    } else {
      // 新建日记
      const newDiary = {
        id: `diary-${Date.now()}`,
        content: content,
        weatherType: state.selectedDiaryWeather,
        createdAt: Date.now()
      };
      state.diaries.push(newDiary);
    }

    state.saveDiaries();
    renderDiariesList();
    closeDiaryEditor();
  });

  // 删除日记
  diaryDeleteBtn.addEventListener('click', () => {
    if (state.editingDiaryId) {
      state.diaries = state.diaries.filter(d => d.id !== state.editingDiaryId);
      state.saveDiaries();
      renderDiariesList();
    }
    closeDiaryEditor();
  });

  // --- 分类新建管理流程 (Category Creation) ---

  function openCategoryCreator() {
    catNameInput.value = '';
    catModal.classList.add('active');
    setTimeout(() => catNameInput.focus(), 150);
  }

  function closeCategoryCreator() {
    catModal.classList.remove('active');
  }

  catCloseBtn.addEventListener('click', closeCategoryCreator);
  catModal.addEventListener('click', (e) => {
    if (e.target === catModal) closeCategoryCreator();
  });

  // 创建分类
  catSaveBtn.addEventListener('click', () => {
    const name = catNameInput.value.trim();
    if (!name) return;

    const newCat = {
      id: `cat-${Date.now()}`,
      name: name,
      color: `hsl(210, 10%, 60%)` // 极简中性灰
    };

    state.categories.push(newCat);
    state.saveCategories();

    // 渲染
    renderCategoriesBar();
    closeCategoryCreator();

    // 如果是编辑面板中的分类选择，也同步刷新并选中它
    if (state.windowState === WindowStates.EXPANDED) {
      noteCatSelect.value = newCat.id;
    }
  });

  // --- 主题切换事件 (卡顿优化版) ---
  themeToggle.addEventListener('click', () => {
    document.body.classList.add('no-transitions');
    if (state.theme === 'light') {
      document.body.className = 'theme-dark no-transitions';
      state.theme = 'dark';
    } else {
      document.body.className = 'theme-light no-transitions';
      state.theme = 'light';
    }
    state.saveTheme();
    triggerHapticFeedback();

    // 强制浏览器刷新布局
    document.body.offsetHeight;

    setTimeout(() => {
      document.body.classList.remove('no-transitions');
    }, 50);
  });

  // --- 绑定新建分类按钮点击事件 (修复上栏无法新建分类 Bug) ---
  addCatBtn.addEventListener('click', openCategoryCreator);

  // --- 系统悬浮窗开关事件与数据同步 (生命周期容错初始化) ---
  let isBridgeInitialized = false;
  let isDataLoaded = false;

  const loadInitialData = (bridgeInstance) => {
    if (isDataLoaded) return;
    isDataLoaded = true;

    if (bridgeInstance) {
      // 移动端优先从 shared json 刷取数据，保障数据双向一致
      bridgeInstance.getCategories().then(res => {
        if (res && res.value) {
          state.categories = JSON.parse(res.value);
        } else {
          // 无数据则保存初始预设分类
          bridgeInstance.saveCategories({ value: JSON.stringify(state.categories) });
        }
        renderCategoriesBar();
        return bridgeInstance.getNotes();
      }).then(res => {
        if (res && res.value) {
          state.notes = JSON.parse(res.value);
        } else {
          bridgeInstance.saveNotes({ value: JSON.stringify(state.notes) });
        }
        renderNotesList();
        renderDiariesList();
      }).catch(err => {
        console.error("Bridge load error, fallback to storage", err);
        fallbackToLocalStorage();
      });
    } else {
      fallbackToLocalStorage();
    }
  };

  const fallbackToLocalStorage = () => {
    renderCategoriesBar();
    renderNotesList();
    renderDiariesList();
  };

  const checkAndInitBridge = () => {
    if (isBridgeInitialized) return;
    const currentBridge = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins.NoteBridgePlugin : null;
    if (currentBridge) {
      isBridgeInitialized = true;

      // 仅在手机 (Capacitor) 环境显示悬浮窗开关按钮
      floatToggleBtn.style.display = 'flex';

      // 初始化检查 Service 开启状态并同步激活高亮样式
      currentBridge.isFloatingWindowEnabled().then(res => {
        if (res && res.value) {
          floatToggleBtn.classList.add('active');
        }
      });

      // 绑定开关点击事件
      floatToggleBtn.addEventListener('click', () => {
        const liveBridge = window.Capacitor.Plugins.NoteBridgePlugin;
        liveBridge.checkOverlayPermission().then(res => {
          if (res && res.value) {
            // 已获权限，切换 Service 开关
            const isActive = floatToggleBtn.classList.contains('active');
            liveBridge.toggleFloatingWindow({ enable: !isActive }).then(() => {
              floatToggleBtn.classList.toggle('active');
              triggerHapticFeedback();
            }).catch(err => {
              alert("切换悬浮窗失败: " + err);
            });
          } else {
            // 未获权限，引导前往系统设置开启
            alert("River Note 需要悬浮窗权限来在您阅读书籍时常驻侧边，请在接下来的设置页中予以授权。");
            liveBridge.requestOverlayPermission();
          }
        });
      });

      // 监听手机前后台切换事件：从阅读应用切回 River Note 时，自动刷新在浮窗中记录的笔记
      document.addEventListener('resume', () => {
        window.Capacitor.Plugins.NoteBridgePlugin.getNotes().then(res => {
          if (res && res.value) {
            state.notes = JSON.parse(res.value);
            renderNotesList();
          }
        });
      });

      // 成功获得 bridge，立即加载数据
      loadInitialData(currentBridge);
    }
  };

  // 定时轮询初始化 Bridge，规避 Capacitor 注入延迟的 Race Condition Bug
  checkAndInitBridge();
  setTimeout(checkAndInitBridge, 100);
  setTimeout(checkAndInitBridge, 300);
  setTimeout(checkAndInitBridge, 600);

  // 兜底策略：如果 800ms 后依然没有检测到 Bridge，则退回 LocalStorage 加载数据
  setTimeout(() => {
    if (!isDataLoaded) {
      loadInitialData(null);
    }
  }, 800);

  // --- 初始化数据同步与加载流程 ---
  initWeatherSelectorPreviews();

  // --- 动态云朵与星空 Canvas 引擎 (Dynamic Background Engine) ---
  const dynamicBgCanvas = document.getElementById('dynamic-bg');
  const dynamicBgCtx = dynamicBgCanvas.getContext('2d');

  let bgWidth = 0;
  let bgHeight = 0;

  function resizeBgCanvas() {
    bgWidth = appContainer.clientWidth;
    bgHeight = appContainer.clientHeight;
    dynamicBgCanvas.width = bgWidth;
    dynamicBgCanvas.height = bgHeight;
  }

  window.addEventListener('resize', resizeBgCanvas);
  resizeBgCanvas();

  // 纵向蜿蜒河流流线初始化
  const riverStreams = [
    { baseRatio: 0.25, amplitude: 35, frequency: 0.0035, speed: 0.0015, width: 2.2, color: 'rgba(74, 144, 226, 0.08)' },
    { baseRatio: 0.50, amplitude: 45, frequency: 0.0028, speed: 0.0010, width: 3.5, color: 'rgba(74, 144, 226, 0.12)' },
    { baseRatio: 0.75, amplitude: 40, frequency: 0.0032, speed: 0.0018, width: 1.8, color: 'rgba(74, 144, 226, 0.06)' }
  ];

  // 星星初始化
  const stars = [];
  const starCount = 45;
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: Math.random() * 600,
      y: Math.random() * 800,
      size: Math.random() * 1.5 + 0.8,
      alpha: Math.random(),
      pulseSpeed: 0.001 + Math.random() * 0.002,
      phase: Math.random() * Math.PI * 2,
      isGrokStar: Math.random() < 0.25
    });
  }

  function resetStarsDistribution() {
    stars.forEach(star => {
      star.x = Math.random() * bgWidth;
      star.y = Math.random() * bgHeight;
    });
  }
  resetStarsDistribution();

  window.addEventListener('resize', resetStarsDistribution);

  function drawGrokStar(ctx, cx, cy, size, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    const armLength = size * 3.5;
    ctx.moveTo(cx, cy - armLength);
    ctx.quadraticCurveTo(cx, cy, cx + armLength, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + armLength);
    ctx.quadraticCurveTo(cx, cy, cx - armLength, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - armLength);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function animateBackground(timestamp) {
    dynamicBgCtx.clearRect(0, 0, bgWidth, bgHeight);

    const isDark = document.body.classList.contains('theme-dark') || state.theme === 'dark';

    if (!isDark) {
      // 绘制流动在背面的纵向蜿蜒河水
      riverStreams.forEach(stream => {
        const phase = timestamp * stream.speed;
        const startX = bgWidth * stream.baseRatio;

        dynamicBgCtx.beginPath();
        dynamicBgCtx.strokeStyle = stream.color;
        dynamicBgCtx.lineWidth = stream.width;
        dynamicBgCtx.lineCap = 'round';

        for (let y = -20; y <= bgHeight + 20; y += 8) {
          const x = startX + Math.sin(y * stream.frequency + phase) * stream.amplitude;
          if (y === -20) {
            dynamicBgCtx.moveTo(x, y);
          } else {
            dynamicBgCtx.lineTo(x, y);
          }
        }
        dynamicBgCtx.stroke();
      });
    } else {
      stars.forEach(star => {
        const currentAlpha = 0.15 + Math.sin(timestamp * star.pulseSpeed + star.phase) * 0.65;
        const alpha = Math.max(0.1, Math.min(0.9, currentAlpha));

        star.x += 0.02;
        if (star.x > bgWidth) {
          star.x = 0;
        }

        if (star.isGrokStar) {
          drawGrokStar(dynamicBgCtx, star.x, star.y, star.size, alpha);
        } else {
          dynamicBgCtx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          dynamicBgCtx.fillRect(star.x, star.y, star.size, star.size);
        }
      });
    }

    requestAnimationFrame(animateBackground);
  }

  requestAnimationFrame(animateBackground);

  // 初始将悬浮球定位于右下角
  const initialBallX = window.innerWidth - 76;
  const initialBallY = window.innerHeight - 150;
  floatingBall.style.left = `${initialBallX}px`;
  floatingBall.style.top = `${initialBallY}px`;

  // --- A. 开屏问候动画淡出逻辑 ---
  const splashScreen = document.getElementById('splash-screen');
  if (splashScreen) {
    setTimeout(() => {
      splashScreen.classList.add('fade-out');
      setTimeout(() => {
        splashScreen.remove();
      }, 800);
    }, 1800);
  }

  // --- B. 搜索逻辑绑定 ---
  searchToggleBtn.addEventListener('click', () => {
    if (searchBarContainer.style.display === 'none') {
      searchBarContainer.style.display = 'flex';
      searchInput.focus();
    } else {
      searchBarContainer.style.display = 'none';
      filterKeyword = '';
      searchInput.value = '';
      updateFilterStatusBar();
      renderNotesList();
      renderDiariesList();
    }
  });

  searchInput.addEventListener('input', () => {
    filterKeyword = searchInput.value.trim();
    updateFilterStatusBar();
    renderNotesList();
    renderDiariesList();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    filterKeyword = '';
    updateFilterStatusBar();
    renderNotesList();
    renderDiariesList();
    searchInput.focus();
  });

  dateSearchBtn.addEventListener('click', () => {
    try {
      dateSearchPicker.showPicker();
    } catch (e) {
      dateSearchPicker.click();
    }
  });

  dateSearchPicker.addEventListener('change', () => {
    filterDate = dateSearchPicker.value;
    updateFilterStatusBar();
    renderNotesList();
    renderDiariesList();
  });

  clearFilterChipBtn.addEventListener('click', () => {
    filterKeyword = '';
    filterDate = '';
    searchInput.value = '';
    dateSearchPicker.value = '';
    updateFilterStatusBar();
    renderNotesList();
    renderDiariesList();
  });

  function updateFilterStatusBar() {
    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.zh;
    if (filterKeyword || filterDate) {
      filterStatusBar.style.display = 'flex';
      let text = '';
      if (filterDate) {
        text += `${dict.filterDateText}${filterDate}`;
      }
      if (filterKeyword) {
        if (text) text += ' | ';
        text += `${dict.filterKeywordText}"${filterKeyword}"`;
      }
      filterStatusText.textContent = text;
    } else {
      filterStatusBar.style.display = 'none';
    }
  }

  // --- C. 语言与数据管理设置绑定 ---
  settingLangSelect.value = state.lang;
  applyLanguage(state.lang);

  settingLangSelect.addEventListener('change', () => {
    state.lang = settingLangSelect.value;
    state.saveLanguage();
    applyLanguage(state.lang);

    // 重新渲染列表以更新翻译文案
    renderNotesList();
    renderDiariesList();
    renderCategoriesBar();
    updateFilterStatusBar();
  });

  btnExportData.addEventListener('click', () => {
    const data = {
      notes: state.notes,
      categories: state.categories,
      diaries: state.diaries
    };
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `river_backup_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.zh;
    alert(dict.alertExportSuccess);
  });

  btnCopyData.addEventListener('click', () => {
    const data = {
      notes: state.notes,
      categories: state.categories,
      diaries: state.diaries
    };
    const dataStr = JSON.stringify(data, null, 2);

    navigator.clipboard.writeText(dataStr).then(() => {
      const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.zh;
      alert(dict.alertCopySuccess);
    }).catch(err => {
      alert('Copy failed: ' + err);
    });
  });
});

// ==========================================
// 6. 国际化与语言包 (Internationalization)
// ==========================================

const TRANSLATIONS = {
  zh: {
    appTitle: "River",
    navNotes: "碎片",
    navDiaries: "日记",
    navProfile: "我的",
    emptyNotes: "记录灵感碎片，从点击悬浮窗开始",
    emptyDiaries: "这一天，留白也是一种笔迹",
    newDiary: "新记一天",
    diaryTimeline: "日记流",
    titleGeneral: "通用设置",
    titleData: "数据管理",
    labelLang: "语言 / Language",
    labelExport: "导出全部数据",
    hintExport: "将所有碎片和日记备份为本地 JSON 文件",
    labelCopy: "复制原始数据",
    hintCopy: "将备份数据复制到剪贴板，方便手动保存",
    userName: "河流旅人",
    userDesc: "在岁月的河流里随手记录",
    searchPlaceholder: "输入关键词搜索笔记...",
    noteTitlePlaceholder: "输入标题 (可选)...",
    noteContentPlaceholder: "随手记下当下的灵感...",
    noteCatLabel: "分类：",
    noteSaveBtn: "存入流中",
    noteDeleteBtn: "删除",
    diaryWeatherLabel: "今日天气：",
    diaryContentPlaceholder: "此刻，写点什么吧...",
    diarySaveBtn: "封存日记",
    catModalTitle: "新建分类",
    catModalPlaceholder: "输入分类名称 (最多4个字)",
    catModalSave: "创建分类",
    newNoteTitle: "新碎片",
    editNoteTitle: "编辑碎片",
    filterDateText: "正在筛选日期: ",
    filterKeywordText: "正在筛选关键词: ",
    clearFilter: "清除筛选",
    alertSaveSuccess: "碎片已记下",
    alertDeleteSuccess: "删除成功",
    alertExportSuccess: "导出成功，已触发文件下载",
    alertCopySuccess: "已成功复制到剪贴板！",
    alertCatEmpty: "分类名称不能为空",
    alertCatLong: "分类名称过长",
    alertCatSuccess: "分类创建成功"
  },
  en: {
    appTitle: "River",
    navNotes: "Notes",
    navDiaries: "Diaries",
    navProfile: "Mine",
    emptyNotes: "Capture fleeting thoughts by tapping the float bar",
    emptyDiaries: "This day, leaving blank is also a kind of record",
    newDiary: "New Entry",
    diaryTimeline: "Diary Flow",
    titleGeneral: "General Settings",
    titleData: "Data Management",
    labelLang: "Language / 语言",
    labelExport: "Export All Data",
    hintExport: "Backup all notes and diaries as a local JSON file",
    labelCopy: "Copy Raw Data",
    hintCopy: "Copy backup data to clipboard for manual saving",
    userName: "River Traveler",
    userDesc: "Recording along the river of time",
    searchPlaceholder: "Search notes by keyword...",
    noteTitlePlaceholder: "Enter title (Optional)...",
    noteContentPlaceholder: "Write down your inspiration...",
    noteCatLabel: "Category: ",
    noteSaveBtn: "Save to Flow",
    noteDeleteBtn: "Delete",
    diaryWeatherLabel: "Today's Weather: ",
    diaryContentPlaceholder: "Write something at this moment...",
    diarySaveBtn: "Archive Diary",
    catModalTitle: "New Category",
    catModalPlaceholder: "Category name (max 8 chars)",
    catModalSave: "Create Category",
    newNoteTitle: "New Note",
    editNoteTitle: "Edit Note",
    filterDateText: "Filtering date: ",
    filterKeywordText: "Filtering keyword: ",
    clearFilter: "Clear Filter",
    alertSaveSuccess: "Note saved to flow",
    alertDeleteSuccess: "Deleted successfully",
    alertExportSuccess: "Exported successfully, downloading file...",
    alertCopySuccess: "Copied to clipboard!",
    alertCatEmpty: "Category name cannot be empty",
    alertCatLong: "Category name is too long",
    alertCatSuccess: "Category created successfully"
  }
};

function applyLanguage(lang) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.zh;

  // 标题
  document.querySelector('.app-title').textContent = dict.appTitle;

  // 导航栏
  document.getElementById('nav-label-notes').textContent = dict.navNotes;
  document.getElementById('nav-label-diaries').textContent = dict.navDiaries;
  document.getElementById('nav-label-profile').textContent = dict.navProfile;

  // 空状态
  document.getElementById('notes-empty').querySelector('p').textContent = dict.emptyNotes;
  document.getElementById('empty-state-diaries-text').textContent = dict.emptyDiaries;

  // 日记流
  document.getElementById('new-diary-btn').innerHTML = `<span class="btn-icon">+</span> ${dict.newDiary}`;
  document.querySelector('.diary-action-bar h2').textContent = dict.diaryTimeline;

  // 我的设置页
  document.getElementById('profile-user-name').textContent = dict.userName;
  document.getElementById('profile-user-desc').textContent = dict.userDesc;
  document.getElementById('settings-title-general').textContent = dict.titleGeneral;
  document.getElementById('setting-label-lang').textContent = dict.labelLang;
  document.getElementById('settings-title-data').textContent = dict.titleData;
  document.getElementById('setting-label-export').textContent = dict.labelExport;
  document.getElementById('setting-hint-export').textContent = dict.hintExport;
  document.getElementById('setting-label-copy').textContent = dict.labelCopy;
  document.getElementById('setting-hint-copy').textContent = dict.hintCopy;

  // 搜索框
  document.getElementById('search-input').placeholder = dict.searchPlaceholder;

  // 笔记编辑框
  document.getElementById('note-title-input').placeholder = dict.noteTitlePlaceholder;
  document.getElementById('note-textarea').placeholder = dict.noteContentPlaceholder;
  document.querySelector('label[for="note-cat-select"]').textContent = dict.noteCatLabel;
  document.getElementById('note-save-btn').textContent = dict.noteSaveBtn;
  document.getElementById('note-delete-btn').textContent = dict.noteDeleteBtn;

  // 日记框
  document.querySelector('.weather-selector .selector-label').textContent = dict.diaryWeatherLabel;
  document.getElementById('diary-textarea').placeholder = dict.diaryContentPlaceholder;
  document.getElementById('diary-save-btn').textContent = dict.diarySaveBtn;
  document.getElementById('diary-delete-btn').textContent = dict.noteDeleteBtn;

  // 分类框
  document.querySelector('#cat-modal h3').textContent = dict.catModalTitle;
  document.getElementById('cat-name-input').placeholder = dict.catModalPlaceholder;
  document.getElementById('cat-save-btn').textContent = dict.catModalSave;
}

// ==========================================
// 7. 工具辅助函数 (Helper Functions)
// ==========================================

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g,
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();

  // 如果是今天，只显示时间
  if (date.toDateString() === now.toDateString()) {
    return `今天 ${padZero(date.getHours())}:${padZero(date.getMinutes())}`;
  }

  // 如果是昨天
  const yesterday = new Date(now - 86400000);
  if (date.toDateString() === yesterday.toDateString()) {
    return `昨天 ${padZero(date.getHours())}:${padZero(date.getMinutes())}`;
  }

  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}

function padZero(num) {
  return num.toString().padStart(2, '0');
}

function getWeatherCN(type) {
  return {
    sunny: '晴朗',
    cloudy: '多云',
    rainy: '下雨',
    snowy: '下雪'
  }[type] || '晴朗';
}
