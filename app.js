// ==========================================
// バージョン＆運営からのお知らせ
// ==========================================
const APP_VERSION = '1.1002';

const NOTICES = [
  {
    id: 'notice_1_1002',
    date: '2026/12/19',
    title: `MOTO LOG ver.${APP_VERSION} 大型アップデート`,
    body: [
      '・オイル交換目安をオプション画面から分離し、車両ごとに距離(km)・稼働時間(h)・期間(ヶ月)を設定可能にしました。',
      '・ODO入力による走行距離・燃費の自動計算に対応しました（二重計上防止）。',
      '・車検/自賠責/任意保険の満期30日前アラート、消耗品スペックメモ、関連URLの自由追加に対応しました。',
      '・キーワード検索＆並び替え、維持費・燃費グラフダッシュボード、ウィッシュリストを追加しました。'
    ].join('\n')
  },
  {
    id: 'notice_1_1001',
    date: '2026/12/19',
    title: 'MOTO LOG ver.1.1001 を公開しました',
    body: '記録の再編集、レース（走行時間h）カテゴリー、複数枚写真の横スライド表示、ツーリングアルバムページを追加しました。'
  }
];

document.getElementById('appVersionHeader').textContent = `ver.${APP_VERSION}`;
document.getElementById('appVersionOption').textContent = `ver.${APP_VERSION}`;
document.getElementById('appVersionFooter').textContent = `ver.${APP_VERSION}`;

function updateNoticeDot() {
  const latestId = NOTICES[0]?.id || '';
  const lastRead = localStorage.getItem('motoLastReadNotice') || '';
  document.getElementById('noticeDot').classList.toggle('unread', Boolean(latestId && latestId !== lastRead));
}

function openNotices() {
  const list = document.getElementById('noticeList');
  list.innerHTML = NOTICES.length === 0
    ? '<div class="option-desc">現在、お知らせはありません。</div>'
    : NOTICES.map(n => `
      <div class="notice-item">
        <div class="notice-date">${escapeHtml(n.date)}</div>
        <div class="notice-title">${escapeHtml(n.title)}</div>
        <div class="notice-body">${escapeHtml(n.body)}</div>
      </div>
    `).join('');
  if (NOTICES[0]) {
    localStorage.setItem('motoLastReadNotice', NOTICES[0].id);
    updateNoticeDot();
  }
  document.getElementById('noticeModal').classList.add('open');
}

function closeNotices() {
  document.getElementById('noticeModal').classList.remove('open');
}

// ==========================================
// 日付・エスケープ・URLユーティリティ
// ==========================================
function getTodayLocalDateStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getNowDateTimeStr() {
  const now = new Date();
  return `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function parseLocalDate(yyyyMmDd) {
  if (!yyyyMmDd) return null;
  const parts = String(yyyyMmDd).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
  try {
    const u = new URL(candidate);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
  } catch (e) {}
  return '';
}

function getUrlHostLabel(href) {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch (e) {
    return 'リンク';
  }
}

function addUrlRow(containerId, label = '', url = '') {
  const container = document.getElementById(containerId);
  const row = document.createElement('div');
  row.className = 'url-row';
  row.innerHTML = `
    <input type="text" class="url-label-inp" placeholder="名前（任意）" value="${escapeHtml(label)}">
    <input type="url" class="url-href-inp" placeholder="https://..." value="${escapeHtml(url)}">
    <button type="button" class="url-row-del" onclick="this.parentElement.remove()" title="削除">×</button>
  `;
  container.appendChild(row);
}

function readUrlRows(containerId) {
  const container = document.getElementById(containerId);
  const list = [];
  container.querySelectorAll('.url-row').forEach(row => {
    const safe = sanitizeUrl(row.querySelector('.url-href-inp')?.value || '');
    if (safe) {
      const label = (row.querySelector('.url-label-inp')?.value || '').trim();
      list.push({ label, url: safe });
    }
  });
  return list;
}

function populateUrlRows(containerId, urls) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  (urls || []).forEach(u => addUrlRow(containerId, u.label || '', u.url || ''));
}

function getLogUrls(log) {
  const list = [];
  if (Array.isArray(log.urls)) {
    log.urls.forEach(u => {
      const safe = sanitizeUrl(u?.url);
      if (safe) list.push({ label: u.label || '', url: safe });
    });
  }
  if (list.length === 0 && log.partUrl) {
    const safe = sanitizeUrl(log.partUrl);
    if (safe) list.push({ label: 'パーツURL', url: safe });
  }
  return list;
}

// ==========================================
// 4ページ切替
// ==========================================
let currentPage = 'garage';

function switchPage(page) {
  currentPage = page;
  ['garage', 'dashboard', 'wishlist', 'album'].forEach(p => {
    const cap = p.charAt(0).toUpperCase() + p.slice(1);
    document.getElementById('page' + cap).style.display = page === p ? 'block' : 'none';
    document.getElementById('navTab' + cap).classList.toggle('active', page === p);
  });
  if (page === 'dashboard') renderDashboardPage();
  else if (page === 'wishlist') renderWishlistPage();
  else if (page === 'album') renderAlbumPage();
  else renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================
// 写真圧縮＆保存（IndexedDB＋クラウド連携）
// ==========================================
const photoMemCache = new Map();

const PhotoStore = (() => {
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('motoLogPhotosDB', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('photos')) {
          req.result.createObjectStore('photos', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function saveLocal(id, dataUrl) {
    photoMemCache.set(id, dataUrl);
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put({ id, dataUrl });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {}
  }

  async function getLocal(id) {
    if (!id) return null;
    if (photoMemCache.has(id)) return photoMemCache.get(id);
    try {
      const db = await openDB();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readonly');
        const req = tx.objectStore('photos').get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (rec?.dataUrl) {
        photoMemCache.set(id, rec.dataUrl);
        return rec.dataUrl;
      }
    } catch (e) {}
    return null;
  }

  async function get(id) {
    const local = await getLocal(id);
    if (local) return local;
    if (window.motoSync?.fetchPhoto) {
      const remote = await window.motoSync.fetchPhoto(id);
      if (remote) {
        await saveLocal(id, remote);
        return remote;
      }
    }
    return null;
  }

  async function remove(id) {
    if (!id) return;
    photoMemCache.delete(id);
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {}
    window.motoSync?.deletePhoto?.(id);
  }

  return { saveLocal, getLocal, get, remove };
})();

window.motoPhotoStore = PhotoStore;

function createPhotoId() {
  return 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

function getPhotoIdsOf(item) {
  if (!item) return [];
  if (Array.isArray(item.photoIds) && item.photoIds.length > 0) return item.photoIds;
  if (item.photoId) return [item.photoId];
  return [];
}

function compressImageFile(file, maxDim = 900, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('読み込み失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像解析失敗'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// カルーセル＆ライトボックス
const galleryGroups = new Map();
let gallerySeq = 0;

function buildPhotoCarouselHtml(photoIds, captionText = '') {
  if (!photoIds || photoIds.length === 0) return '';
  const groupKey = 'g_' + (++gallerySeq);
  galleryGroups.set(groupKey, { photoIds: [...photoIds], caption: captionText });
  const isMulti = photoIds.length > 1;
  const slides = photoIds.map((pid, idx) => `
    <div class="photo-slide ${isMulti ? 'multi' : ''}">
      <img class="photo-slide-img" data-photo-id="${escapeHtml(pid)}" style="display:none;" alt="${escapeHtml(captionText)}" onclick="openLightboxGroup('${groupKey}', ${idx})">
    </div>
  `).join('');

  const controls = isMulti ? `
    <span class="carousel-count-badge" data-carousel-badge="${groupKey}">1 / ${photoIds.length}</span>
    <button type="button" class="carousel-arrow prev" onclick="scrollCarousel('${groupKey}', -1)" aria-label="前の写真">‹</button>
    <button type="button" class="carousel-arrow next" onclick="scrollCarousel('${groupKey}', 1)" aria-label="次の写真">›</button>
  ` : '';

  return `
    <div class="photo-carousel-wrap">
      ${controls}
      <div class="photo-carousel" id="carousel_${groupKey}" onscroll="onCarouselScroll('${groupKey}', ${photoIds.length})">
        ${slides}
      </div>
    </div>
  `;
}

function scrollCarousel(groupKey, dir) {
  const el = document.getElementById('carousel_' + groupKey);
  if (el) el.scrollBy({ left: dir * el.clientWidth * 0.86, behavior: 'smooth' });
}

function onCarouselScroll(groupKey, total) {
  const el = document.getElementById('carousel_' + groupKey);
  const badge = document.querySelector(`[data-carousel-badge="${groupKey}"]`);
  if (!el || !badge) return;
  const idx = Math.min(total, Math.max(1, Math.round(el.scrollLeft / (el.clientWidth * 0.86)) + 1));
  badge.textContent = `${idx} / ${total}`;
}

let lightboxState = { photoIds: [], index: 0, caption: '' };

async function openLightboxGroup(groupKey, startIdx = 0) {
  const group = galleryGroups.get(groupKey);
  if (!group || group.photoIds.length === 0) return;
  lightboxState = { photoIds: group.photoIds, index: startIdx, caption: group.caption || '' };
  await renderLightboxFrame();
  document.getElementById('lightboxModal').classList.add('open');
}

async function renderLightboxFrame() {
  const { photoIds, index, caption } = lightboxState;
  const src = await PhotoStore.get(photoIds[index]);
  if (!src) return;
  document.getElementById('lightboxImg').src = src;
  document.getElementById('lightboxCaption').textContent = caption;
  const controls = document.getElementById('lightboxControls');
  if (photoIds.length > 1) {
    controls.style.display = 'flex';
    document.getElementById('lightboxCounter').textContent = `${index + 1} / ${photoIds.length}`;
  } else {
    controls.style.display = 'none';
  }
}

function stepLightbox(dir) {
  const total = lightboxState.photoIds.length;
  if (total <= 1) return;
  lightboxState.index = (lightboxState.index + dir + total) % total;
  renderLightboxFrame();
}

function closeLightbox() {
  document.getElementById('lightboxModal').classList.remove('open');
  document.getElementById('lightboxImg').src = '';
}

function hydratePhotos() {
  document.querySelectorAll('img[data-photo-id]').forEach(imgEl => {
    const id = imgEl.getAttribute('data-photo-id');
    if (!id) return;
    const cached = photoMemCache.get(id);
    if (cached) {
      imgEl.src = cached;
      imgEl.style.display = 'block';
      return;
    }
    PhotoStore.get(id).then(dataUrl => {
      if (dataUrl && imgEl.getAttribute('data-photo-id') === id) {
        imgEl.src = dataUrl;
        imgEl.style.display = 'block';
      }
    });
  });
}

// ==========================================
// テーマ設定＆オプションモーダル（アカウント・テーマのみ）
// ==========================================
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let currentThemePref = localStorage.getItem('motoTheme') || 'system';

function applyTheme() {
  const effectiveTheme = currentThemePref === 'system'
    ? (systemDarkQuery.matches ? 'dark' : 'light')
    : currentThemePref;

  document.documentElement.setAttribute('data-theme', effectiveTheme);
  document.getElementById('metaThemeColor')?.setAttribute('content', effectiveTheme === 'light' ? '#f4f6f8' : '#121417');

  ['system', 'light', 'dark'].forEach(mode => {
    document.getElementById(`themeBtn-${mode}`)?.classList.toggle('active', currentThemePref === mode);
  });

  const desc = document.getElementById('themeStatusDesc');
  if (desc) {
    if (currentThemePref === 'system') desc.textContent = `現在：端末の設定に連動中（${effectiveTheme === 'light' ? 'ライト' : 'ダーク'}表示）`;
    else if (currentThemePref === 'light') desc.textContent = '現在：常に白（ライト）テーマで表示します。';
    else desc.textContent = '現在：常に黒（ダーク）テーマで表示します。';
  }
}

function setTheme(mode) {
  currentThemePref = mode;
  localStorage.setItem('motoTheme', mode);
  applyTheme();
  triggerCloudSync();
}

systemDarkQuery.addEventListener('change', () => {
  if (currentThemePref === 'system') applyTheme();
});

function openOptions() {
  applyTheme();
  document.getElementById('optionsModal').classList.add('open');
}

function closeOptions() {
  document.getElementById('optionsModal').classList.remove('open');
}

function cloudLogin() { window.motoSync?.login(); }
function cloudLogout() { window.motoSync?.logout(); }
function cloudForcePush() { window.motoSync?.forcePush(); }
function triggerCloudSync() { window.motoSync?.push(); }

applyTheme();
updateNoticeDot();

// ==========================================
// アプリ本体データ＆初期化
// ==========================================
document.getElementById('date').value = getTodayLocalDateStr();
let currentFilter = 'all';
const CURRENT_YEAR = new Date().getFullYear();

let baseBikeCatalog = {};
let bikeCatalog = {};
let customLearnedBikes = JSON.parse(localStorage.getItem('motoLearnedBikes')) || {};
let matchedBikeKey = null;

const legacyOilSettings = JSON.parse(localStorage.getItem('motoSettings')) || { oilLimitKm: 3000, oilLimitMonths: 6 };

function getBikeOilConfig(bike) {
  if (bike?.oilConfig) {
    return {
      limitKm: Number(bike.oilConfig.limitKm ?? 3000),
      limitHours: Number(bike.oilConfig.limitHours ?? 0),
      limitMonths: Number(bike.oilConfig.limitMonths ?? 6)
    };
  }
  const isRacer = bike?.name && /競技専用|EXC|TE150|TE250|TE300|FE250|FE350|EC250|EC300|RR2T|X-Trainer|SHERCO|YZ125|YZ250|CRF250R|CRF450R|KX250|KX450|RM-Z/.test(bike.name);
  if (isRacer) {
    return { limitKm: 1000, limitHours: 15, limitMonths: 6 };
  }
  return {
    limitKm: Number(legacyOilSettings.oilLimitKm ?? 3000),
    limitHours: 0,
    limitMonths: Number(legacyOilSettings.oilLimitMonths ?? 6)
  };
}

let pendingGaragePhotos = [];
let removedGaragePhotoIds = [];
let pendingLogPhotos = [];
let editingLogIndex = -1;
let editLogPhotos = [];
let editLogRemovedPhotoIds = [];
let pendingAlbumPhotos = [];

let garages = JSON.parse(localStorage.getItem('motoGarages'));
if (!garages || garages.length === 0) {
  const oldSingle = JSON.parse(localStorage.getItem('motoGarage'));
  garages = [{
    id: 'bike_1',
    maker: oldSingle?.maker || 'HONDA',
    name: oldSingle?.name || 'マイバイク1号機',
    year: oldSingle?.year || '',
    modelCode: oldSingle?.modelCode || '',
    baseOdo: 0,
    roadPsi: oldSingle?.roadPsi || '未設定',
    dirtPsi: oldSingle?.dirtPsi || '未設定',
    oilConfig: { limitKm: 3000, limitHours: 0, limitMonths: 6 },
    deadlines: { shaken: '', jibaiseki: '', insurance: '' },
    specs: {},
    links: [],
    photoIds: []
  }];
  localStorage.setItem('motoGarages', JSON.stringify(garages));
}

let activeView = garages[0].id;

let logs = JSON.parse(localStorage.getItem('motoLogs')) || [];
let migrated = false;
logs.forEach(log => {
  if (!log.bikeId) {
    log.bikeId = garages[0].id;
    migrated = true;
  }
});
if (migrated) localStorage.setItem('motoLogs', JSON.stringify(logs));

let albums = JSON.parse(localStorage.getItem('motoAlbums')) || [];
let wishlist = JSON.parse(localStorage.getItem('motoWishlist')) || [];

window.getLocalAppData = function() {
  return {
    garages,
    logs,
    albums,
    wishlist,
    customLearnedBikes,
    theme: currentThemePref
  };
};

window.applyCloudData = function(data) {
  if (!data) return;
  if (Array.isArray(data.garages) && data.garages.length > 0) {
    garages = data.garages;
    localStorage.setItem('motoGarages', JSON.stringify(garages));
  }
  if (Array.isArray(data.logs)) {
    logs = data.logs;
    localStorage.setItem('motoLogs', JSON.stringify(logs));
  }
  if (Array.isArray(data.albums)) {
    albums = data.albums;
    localStorage.setItem('motoAlbums', JSON.stringify(albums));
  }
  if (Array.isArray(data.wishlist)) {
    wishlist = data.wishlist;
    localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
  }
  if (data.customLearnedBikes && typeof data.customLearnedBikes === 'object') {
    customLearnedBikes = data.customLearnedBikes;
    localStorage.setItem('motoLearnedBikes', JSON.stringify(customLearnedBikes));
    bikeCatalog = { ...baseBikeCatalog, ...customLearnedBikes };
  }
  if (data.theme && ['system', 'light', 'dark'].includes(data.theme)) {
    currentThemePref = data.theme;
    localStorage.setItem('motoTheme', data.theme);
    applyTheme();
  }
  if (activeView !== 'all' && !garages.some(b => b.id === activeView)) {
    activeView = garages[0].id;
  }
  renderAll();
  if (currentPage === 'dashboard') renderDashboardPage();
  if (currentPage === 'wishlist') renderWishlistPage();
  if (currentPage === 'album') renderAlbumPage();
};

// ==========================================
// ODO計算＆二重計上防止ロジック
// ==========================================
function getLatestOdoForBike(bikeId, onlyFuel = false) {
  const bike = garages.find(b => b.id === bikeId);
  let maxOdo = onlyFuel ? 0 : (Number(bike?.baseOdo) || 0);
  logs.forEach(l => {
    if (l.bikeId !== bikeId) return;
    if (onlyFuel && l.category !== 'fuel') return;
    const odo = Number(l.odo) || 0;
    if (odo > maxOdo) maxOdo = odo;
  });
  return maxOdo;
}

function getChronologicalLogs(bikeLogs) {
  return [...bikeLogs]
    .reverse()
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => (a.item.date || '').localeCompare(b.item.date || '') || a.idx - b.idx)
    .map(x => x.item);
}

// 車両のアプリ記録走行距離（ODOと手入力のハイブリッド・二重計上なし）
function computeBikeTrackedDistance(bike, bikeLogs) {
  const chronological = getChronologicalLogs(bikeLogs);
  let startOdo = Number(bike?.baseOdo) > 0 ? Number(bike.baseOdo) : null;
  let maxOdo = startOdo;
  let manualSinceLastOdo = 0;

  chronological.forEach(log => {
    const odo = Number(log.odo) || 0;
    const dist = Number(log.distance) || 0;
    const isRide = ['touring', 'offroad', 'enduro', 'race'].includes(log.category);

    if (odo > 0) {
      if (startOdo === null) {
        startOdo = dist > 0 && odo >= dist ? odo - dist : odo;
      }
      if (maxOdo === null || odo >= maxOdo) {
        maxOdo = odo;
        manualSinceLastOdo = 0;
      }
    } else if (isRide && dist > 0) {
      manualSinceLastOdo += dist;
    }
  });

  const odoDelta = (startOdo !== null && maxOdo !== null && maxOdo > startOdo) ? (maxOdo - startOdo) : 0;
  return Math.round((odoDelta + manualSinceLastOdo) * 10) / 10;
}

// 前回オイル交換からの距離・稼働時間・日付（ODO優先＋手入力補完・二重計上なし）
function computeOilUsage(bike, bikeLogs) {
  const chronological = getChronologicalLogs(bikeLogs);
  let latestSeenOdo = Number(bike?.baseOdo) > 0 ? Number(bike.baseOdo) : null;
  let baselineOdo = latestSeenOdo;
  let maxOdoSinceOil = latestSeenOdo;
  let manualSinceLastOdo = 0;
  let oilHours = 0;
  let lastOilDateStr = '';

  chronological.forEach(log => {
    const odo = Number(log.odo) || 0;
    const dist = Number(log.distance) || 0;
    const hrs = Number(log.hours) || 0;
    const isRide = ['touring', 'offroad', 'enduro', 'race'].includes(log.category);

    if (odo > 0) {
      latestSeenOdo = latestSeenOdo === null ? odo : Math.max(latestSeenOdo, odo);
    }

    if (log.category === 'oil') {
      baselineOdo = odo > 0 ? odo : latestSeenOdo;
      maxOdoSinceOil = baselineOdo;
      manualSinceLastOdo = 0;
      oilHours = 0;
      lastOilDateStr = log.date || '';
    } else {
      if (odo > 0) {
        if (baselineOdo === null) {
          baselineOdo = dist > 0 && odo >= dist ? odo - dist : odo;
        }
        if (maxOdoSinceOil === null || odo >= maxOdoSinceOil) {
          maxOdoSinceOil = odo;
          manualSinceLastOdo = 0;
        }
      } else if (isRide && dist > 0) {
        manualSinceLastOdo += dist;
      }
      if (hrs > 0) oilHours += hrs;
    }
  });

  const odoDelta = (baselineOdo !== null && maxOdoSinceOil !== null && maxOdoSinceOil > baselineOdo)
    ? (maxOdoSinceOil - baselineOdo)
    : 0;

  return {
    oilDist: Math.round((odoDelta + manualSinceLastOdo) * 10) / 10,
    oilHours: Math.round(oilHours * 10) / 10,
    lastOilDateStr
  };
}

function getActiveFormBikeId() {
  return activeView === 'all'
    ? (document.getElementById('logTargetBikeId').value || garages[0]?.id)
    : activeView;
}

function onTargetBikeSelectChange() {
  toggleCategoryInputs();
}

function updateOdoHelper() {
  const bikeId = getActiveFormBikeId();
  const cat = document.getElementById('category').value;
  const latestOdo = getLatestOdoForBike(bikeId, false);
  const lastFuelOdo = getLatestOdoForBike(bikeId, true);

  const hintEl = document.getElementById('prevOdoHint');
  if (cat === 'fuel') {
    const refOdo = lastFuelOdo > 0 ? lastFuelOdo : latestOdo;
    hintEl.textContent = refOdo > 0
      ? `前回${lastFuelOdo > 0 ? '給油' : ''}ODO: ${refOdo.toLocaleString()} km`
      : '前回ODO: 未記録';
  } else {
    hintEl.textContent = latestOdo > 0
      ? `現在(前回)ODO: ${latestOdo.toLocaleString()} km`
      : '前回ODO: 未記録';
  }
  onOdoInputChange();
}

function onOdoInputChange() {
  const bikeId = getActiveFormBikeId();
  const cat = document.getElementById('category').value;
  const odoVal = Number(document.getElementById('currentOdoInput').value);
  const previewEl = document.getElementById('odoCalcPreview');

  if (!odoVal || odoVal <= 0) {
    previewEl.textContent = 'ODOを入力すると走行距離を自動計算します';
    updateFuelPreview();
    return;
  }

  const refOdo = cat === 'fuel'
    ? (getLatestOdoForBike(bikeId, true) || getLatestOdoForBike(bikeId, false))
    : getLatestOdoForBike(bikeId, false);

  if (refOdo > 0 && odoVal >= refOdo) {
    const diff = Math.round((odoVal - refOdo) * 10) / 10;
    document.getElementById('distance').value = diff;
    previewEl.textContent = `自動計算：+${diff.toLocaleString()} km`;
  } else if (refOdo > 0 && odoVal < refOdo) {
    previewEl.textContent = `前回ODO(${refOdo.toLocaleString()}km)より小さい値です`;
  } else {
    previewEl.textContent = `初回ODO登録（${odoVal.toLocaleString()} km）`;
  }
  updateFuelPreview();
}

function updateFuelPreview() {
  const cat = document.getElementById('category').value;
  if (cat !== 'fuel') return;
  const dist = Number(document.getElementById('distance').value) || 0;
  const fuel = Number(document.getElementById('fuelAmount').value) || 0;
  if (dist > 0 && fuel > 0) {
    document.getElementById('odoCalcPreview').textContent = `トリップ ${dist} km / 燃費 ${(dist / fuel).toFixed(1)} km/L`;
  }
}

// ==========================================
// 車両別オイル交換目安モーダル
// ==========================================
function openOilConfigModal() {
  const bike = garages.find(b => b.id === activeView);
  if (!bike) return;
  const cfg = getBikeOilConfig(bike);
  document.getElementById('oilConfigModalTitle').textContent = `オイル交換目安（${bike.name}）`;
  document.getElementById('modalOilLimitKm').value = cfg.limitKm;
  document.getElementById('modalOilLimitHours').value = cfg.limitHours;
  document.getElementById('modalOilLimitMonths').value = cfg.limitMonths;
  document.getElementById('oilConfigModal').classList.add('open');
}

function closeOilConfigModal() {
  document.getElementById('oilConfigModal').classList.remove('open');
}

function saveBikeOilConfig() {
  const bike = garages.find(b => b.id === activeView);
  if (!bike) return;
  const km = Math.max(0, parseInt(document.getElementById('modalOilLimitKm').value, 10) || 0);
  const hours = Math.max(0, Number(document.getElementById('modalOilLimitHours').value) || 0);
  const months = Math.max(0, Math.min(36, parseInt(document.getElementById('modalOilLimitMonths').value, 10) || 0));
  bike.oilConfig = { limitKm: km, limitHours: hours, limitMonths: months };
  localStorage.setItem('motoGarages', JSON.stringify(garages));
  closeOilConfigModal();
  toggleCategoryInputs();
  renderAll();
  triggerCloudSync();
}

// ==========================================
// 車検・自賠責・任意保険の満期チェック＆アラート
// ==========================================
function getDeadlineDiffDays(dateStr) {
  const target = parseLocalDate(dateStr);
  const today = parseLocalDate(getTodayLocalDateStr());
  if (!target || !today) return null;
  return Math.round((target - today) / 86400000);
}

function renderDeadlineAlerts() {
  const wrap = document.getElementById('deadlineAlertsWrap');
  const alerts = [];
  const defs = [
    { key: 'shaken', label: '車検' },
    { key: 'jibaiseki', label: '自賠責保険' },
    { key: 'insurance', label: '任意保険' }
  ];

  garages.forEach(bike => {
    const dl = bike.deadlines || {};
    defs.forEach(d => {
      const val = dl[d.key];
      if (!val) return;
      const diff = getDeadlineDiffDays(val);
      if (diff !== null && diff <= 30) {
        alerts.push({ bike, label: d.label, date: val, diff });
      }
    });
  });

  if (alerts.length === 0) {
    wrap.style.display = 'none';
    wrap.innerHTML = '';
    return;
  }

  alerts.sort((a, b) => a.diff - b.diff);
  wrap.style.display = 'flex';
  wrap.innerHTML = alerts.map(a => {
    const isUrgent = a.diff <= 7;
    const remainText = a.diff < 0
      ? `${Math.abs(a.diff)}日 期限切れ`
      : (a.diff === 0 ? '本日満期' : `残り ${a.diff}日`);
    const jumpBtn = activeView !== a.bike.id
      ? `<button type="button" class="deadline-alert-jump" onclick="switchBikeView('${escapeHtml(a.bike.id)}')">車両を見る</button>`
      : '';
    return `
      <div class="deadline-alert-item ${isUrgent ? 'urgent' : ''}">
        <span>【満期アラート】${escapeHtml(a.bike.name)} の ${a.label}（${escapeHtml(a.date)}）：${remainText}</span>
        ${jumpBtn}
      </div>
    `;
  }).join('');
}

// ==========================================
// バイクカタログ＆空気圧自動入力
// ==========================================
const SPECIFIC_PSI_MAP = {
  "GSR400": { road: "F 2.25 / R 2.50 (225/250kPa)", dirt: "対象外（オンロード車）" },
  "GSR250": { road: "F 2.25 / R 2.50 (225/250kPa)", dirt: "対象外（オンロード車）" },
  "GSR750": { road: "F 2.50 / R 2.90 (250/290kPa)", dirt: "対象外（オンロード車）" },
  "CRF250L": { road: "F 1.50 / R 1.50 (150/150kPa)", dirt: "F 0.80 / R 0.70 (目安)" },
  "CRF250RALLY": { road: "F 1.50 / R 1.50 (150/150kPa)", dirt: "F 0.90 / R 0.80 (目安)" },
  "セロー250": { road: "F 1.25 / R 1.50 (125/150kPa)", dirt: "F 0.70 / R 0.60 (目安)" },
  "セロー225": { road: "F 1.25 / R 1.50 (125/150kPa)", dirt: "F 0.70 / R 0.60 (目安)" },
  "WR250R": { road: "F 1.50 / R 1.75 (150/175kPa)", dirt: "F 0.80 / R 0.70 (目安)" },
  "WR250X": { road: "F 2.00 / R 2.00 (200/200kPa)", dirt: "対象外（モタード）" },
  "KLX230": { road: "F 1.50 / R 1.75 (150/175kPa)", dirt: "F 0.80 / R 0.70 (目安)" },
  "KLX250": { road: "F 1.50 / R 1.50 (150/150kPa)", dirt: "F 0.80 / R 0.70 (目安)" },
  "DR-Z400S": { road: "F 1.50 / R 1.75 (150/175kPa)", dirt: "F 0.80 / R 0.70 (目安)" },
  "DR-Z400SM": { road: "F 2.00 / R 2.00 (200/200kPa)", dirt: "対象外（モタード）" },
  "CB400SF": { road: "F 2.00 / R 2.50 (200/250kPa)", dirt: "対象外（オンロード車）" },
  "CB400SB": { road: "F 2.00 / R 2.50 (200/250kPa)", dirt: "対象外（オンロード車）" },
  "YZF-R1": { road: "F 2.50 / R 2.90 (250/290kPa)", dirt: "対象外（スーパースポーツ）" },
  "YZF-R25": { road: "F 2.00 / R 2.25 (200/225kPa)", dirt: "対象外（オンロード車）" },
  "CBR250RR": { road: "F 2.00 / R 2.25 (200/225kPa)", dirt: "対象外（オンロード車）" },
  "Ninja 250": { road: "F 2.00 / R 2.25 (200/225kPa)", dirt: "対象外（オンロード車）" },
  "Ninja 400": { road: "F 2.00 / R 2.25 (200/225kPa)", dirt: "対象外（オンロード車）" },
  "Z900RS / Z900RS CAFE": { road: "F 2.50 / R 2.90 (250/290kPa)", dirt: "対象外（オンロード車）" },
  "ハヤブサ (GSX1300R)": { road: "F 2.90 / R 2.90 (290/290kPa)", dirt: "対象外（メガスポーツ）" },
  "スーパーカブ50": { road: "F 1.75 / R 2.00 (175/200kPa)", dirt: "対象外" },
  "スーパーカブ110": { road: "F 1.75 / R 2.25 (175/225kPa)", dirt: "対象外" },
  "CT125 ハンターカブ": { road: "F 1.75 / R 2.00 (175/200kPa)", dirt: "F 1.20 / R 1.20 (オフロード目安)" }
};

function getRecommendedPsi(bikeName, bikeData) {
  if (!bikeName) return null;
  if (bikeData && bikeData.psi) return bikeData.psi;
  if (SPECIFIC_PSI_MAP[bikeName]) return SPECIFIC_PSI_MAP[bikeName];
  if (/競技専用|EXC|TE150|TE250|TE300|FE250|FE350|EC250|EC300|RR2T|X-Trainer|SHERCO/.test(bikeName)) {
    return { road: "公道不可（競技専用）", dirt: "F 0.80 / R 0.80 (標準目安)" };
  }
  if (bikeName.includes('レースベース')) return { road: "サーキット温間 F 2.1 / R 1.9 (目安)", dirt: "対象外（サーキット専用）" };
  if (/^(CRF|XR|XLR|CRM|SL230|KLX|KDX|DR-Z|ジェベル|RMX|セロー|WR250|トリッカー|DT2|シェルパ)/.test(bikeName) &&
      !bikeName.includes('モタード') && !bikeName.includes('Dトラッカー') && !bikeName.includes('WR250X') && !bikeName.includes('SM')) {
    return { road: "F 1.50 / R 1.50〜1.75 (標準目安)", dirt: "F 0.80 / R 0.70 (目安)" };
  }
  if (/(750|800|900|1000|1050|1100|1200|1300|ハヤブサ|KATANA)/.test(bikeName)) {
    return { road: "F 2.50 / R 2.90 (大型標準目安)", dirt: "対象外（オンロード車）" };
  }
  if (bikeData) return { road: "F 2.00〜2.25 / R 2.25〜2.50 (標準目安)", dirt: "対象外（オンロード車）" };
  return null;
}

async function loadBikeCatalog() {
  try {
    const res = await fetch('./bikes.json?v=' + Date.now(), { cache: 'no-store' });
    if (res.ok) baseBikeCatalog = await res.json();
  } catch (e) {
    baseBikeCatalog = {
      "CRF250L": { maker: "HONDA", generations: [{ startYear: 2023, endYear: "current", models: ["8BK-MD47"] }] },
      "YZ125 (競技専用)": { maker: "YAMAHA", generations: [{ startYear: 2022, endYear: "current", models: ["B4U"] }] },
      "GSR400": { maker: "SUZUKI", generations: [{ startYear: 2006, endYear: 2008, models: ["BC-GK7DA"] }, { startYear: 2009, endYear: 2014, models: ["EBL-GK7EA"] }] }
    };
  }
  bikeCatalog = { ...baseBikeCatalog, ...customLearnedBikes };
  onMakerChange();
}

function sortBikeNames(a, b) {
  const isAsciiA = /^[0-9A-Za-z]/.test(a);
  const isAsciiB = /^[0-9A-Za-z]/.test(b);
  if (isAsciiA && !isAsciiB) return -1;
  if (!isAsciiA && isAsciiB) return 1;
  return a.localeCompare(b, 'ja', { numeric: true, sensitivity: 'base' });
}

function expandYears(gen) {
  const end = gen.endYear === 'current' ? CURRENT_YEAR : Number(gen.endYear);
  const years = [];
  for (let y = Number(gen.startYear); y <= end; y++) years.push(`${y}年式`);
  return years;
}

function searchBikeSpecOnWeb(type) {
  const maker = document.getElementById('inputMaker').value;
  const bike = document.getElementById('inputBikeName').value.trim();
  if (!bike) { alert('先に車種を選択または入力してください'); return; }
  const keyword = type === 'psi' ? '指定空気圧 標準空気圧' : '年式 型式 機種コード';
  window.open(`https://www.google.com/search?q=${encodeURIComponent(`${maker} ${bike} ${keyword}`)}`, '_blank');
}

function switchInputMode(target, forceMode = null) {
  if (target === 'bike') {
    const sel = document.getElementById('selectBikeName');
    const inp = document.getElementById('inputBikeName');
    const link = document.getElementById('toggleBikeMode');
    const toManual = forceMode ? forceMode === 'manual' : sel.style.display !== 'none';
    if (toManual) {
      sel.style.display = 'none'; inp.style.display = 'block'; inp.value = ''; inp.focus();
      link.textContent = 'リスト選択に戻る'; onBikeNameInput();
    } else { onMakerChange(); }
  } else if (target === 'year') {
    const sel = document.getElementById('selectYear');
    const inp = document.getElementById('inputYear');
    const link = document.getElementById('toggleYearMode');
    const toManual = forceMode ? forceMode === 'manual' : sel.style.display !== 'none';
    if (toManual) {
      sel.style.display = 'none'; inp.style.display = 'block'; inp.value = ''; inp.focus();
      link.textContent = '年式リストに戻る'; switchInputMode('model', 'manual');
    } else {
      sel.style.display = 'block'; inp.style.display = 'none'; link.textContent = '該当なし（手入力）';
    }
  } else if (target === 'model') {
    const sel = document.getElementById('selectModelCode');
    const inp = document.getElementById('inputModelCode');
    const link = document.getElementById('toggleModelMode');
    const toManual = forceMode ? forceMode === 'manual' : sel.style.display !== 'none';
    if (toManual) {
      sel.style.display = 'none'; inp.style.display = 'block'; inp.value = ''; inp.focus();
      if (sel.options.length > 0) { link.style.display = 'inline-block'; link.textContent = '型式リストに戻る'; }
    } else if (sel.options.length > 0) {
      sel.style.display = 'block'; inp.style.display = 'none';
      inp.value = sel.value === '__custom__' ? '' : sel.value;
      link.textContent = '該当なし（手入力）';
    }
  }
}

function onMakerChange() {
  const selectedMaker = document.getElementById('inputMaker').value;
  const selectBike = document.getElementById('selectBikeName');
  const inputBike = document.getElementById('inputBikeName');
  const toggleBikeLink = document.getElementById('toggleBikeMode');

  const makerBikes = Object.entries(bikeCatalog)
    .filter(([_, data]) => data.maker === selectedMaker)
    .map(([name, _]) => name)
    .sort(sortBikeNames);

  selectBike.innerHTML = '<option value="">-- 車種を選択 --</option>';
  makerBikes.forEach(bikeName => {
    const opt = document.createElement('option');
    opt.value = bikeName; opt.textContent = bikeName; selectBike.appendChild(opt);
  });
  const customOpt = document.createElement('option');
  customOpt.value = '__custom__'; customOpt.textContent = 'その他（キーボードで手入力）';
  selectBike.appendChild(customOpt);

  selectBike.style.display = 'block';
  inputBike.style.display = 'none';
  inputBike.value = '';
  toggleBikeLink.style.display = 'inline-block';
  toggleBikeLink.textContent = '該当車種がない（手入力）';

  document.getElementById('selectYear').style.display = 'none';
  document.getElementById('selectYear').innerHTML = '';
  document.getElementById('inputYear').style.display = 'block';
  document.getElementById('inputYear').value = '';
  document.getElementById('toggleYearMode').style.display = 'none';

  document.getElementById('selectModelCode').style.display = 'none';
  document.getElementById('selectModelCode').innerHTML = '';
  document.getElementById('inputModelCode').style.display = 'block';
  document.getElementById('inputModelCode').value = '';
  document.getElementById('toggleModelMode').style.display = 'none';
  document.getElementById('psiAutoNote').style.display = 'none';
}

function onBikeSelect() {
  const val = document.getElementById('selectBikeName').value;
  if (val === '__custom__') { switchInputMode('bike', 'manual'); return; }
  document.getElementById('inputBikeName').value = val;
  onBikeNameInput(true);
}

function onBikeNameInput(autoFillPsi = true) {
  const rawName = document.getElementById('inputBikeName').value.trim();
  const rawLower = rawName.toLowerCase();
  matchedBikeKey = null;

  for (const [key, data] of Object.entries(bikeCatalog)) {
    if (key.toLowerCase() === rawLower || (data.aliases && data.aliases.includes(rawLower))) {
      matchedBikeKey = key;
      break;
    }
  }

  const selectYear = document.getElementById('selectYear');
  const inputYear = document.getElementById('inputYear');
  const toggleYearLink = document.getElementById('toggleYearMode');
  const selectModel = document.getElementById('selectModelCode');
  const inputModel = document.getElementById('inputModelCode');
  const toggleModelLink = document.getElementById('toggleModelMode');
  const psiNote = document.getElementById('psiAutoNote');

  if (matchedBikeKey) {
    const bikeData = bikeCatalog[matchedBikeKey];
    document.getElementById('inputMaker').value = bikeData.maker;

    if (autoFillPsi) {
      const recPsi = getRecommendedPsi(matchedBikeKey, bikeData);
      if (recPsi) {
        document.getElementById('inputRoadPsi').value = recPsi.road;
        document.getElementById('inputDirtPsi').value = recPsi.dirt;
        psiNote.style.display = 'block';
      } else {
        document.getElementById('inputRoadPsi').value = '';
        document.getElementById('inputDirtPsi').value = '';
        psiNote.style.display = 'none';
      }
    }

    selectYear.innerHTML = '<option value="">-- 年式を選択 --</option>';
    bikeData.generations.forEach(gen => {
      expandYears(gen).forEach(yr => {
        const opt = document.createElement('option');
        opt.value = yr; opt.textContent = yr; selectYear.appendChild(opt);
      });
    });
    const customOpt = document.createElement('option');
    customOpt.value = '__custom__'; customOpt.textContent = 'その他（手入力）';
    selectYear.appendChild(customOpt);

    selectYear.style.display = 'block';
    inputYear.style.display = 'none';
    inputYear.value = '';
    toggleYearLink.style.display = 'inline-block';
    toggleYearLink.textContent = '該当なし（手入力）';

    selectModel.style.display = 'none';
    selectModel.innerHTML = '';
    inputModel.style.display = 'block';
    inputModel.value = '';
    toggleModelLink.style.display = 'none';
  } else {
    if (autoFillPsi) {
      document.getElementById('inputRoadPsi').value = '';
      document.getElementById('inputDirtPsi').value = '';
    }
    psiNote.style.display = 'none';
    selectYear.style.display = 'none'; selectYear.innerHTML = '';
    inputYear.style.display = 'block'; toggleYearLink.style.display = 'none';
    selectModel.style.display = 'none'; selectModel.innerHTML = '';
    inputModel.style.display = 'block'; toggleModelLink.style.display = 'none';
  }
}

function onYearSelect() {
  const selectedYr = document.getElementById('selectYear').value;
  if (selectedYr === '__custom__') { switchInputMode('year', 'manual'); return; }
  const inputYear = document.getElementById('inputYear');
  const selectModel = document.getElementById('selectModelCode');
  const inputModel = document.getElementById('inputModelCode');
  const toggleModelLink = document.getElementById('toggleModelMode');

  inputYear.value = selectedYr;
  if (!matchedBikeKey || !selectedYr) return;

  const bikeData = bikeCatalog[matchedBikeKey];
  const matchedGen = bikeData.generations.find(g => expandYears(g).includes(selectedYr));

  if (matchedGen && matchedGen.models.length > 0) {
    selectModel.innerHTML = '';
    matchedGen.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m; opt.textContent = m; selectModel.appendChild(opt);
    });
    const customM = document.createElement('option');
    customM.value = '__custom__'; customM.textContent = 'その他（手入力）';
    selectModel.appendChild(customM);

    inputModel.value = matchedGen.models[0];
    selectModel.style.display = 'block';
    inputModel.style.display = 'none';
    toggleModelLink.style.display = 'inline-block';
    toggleModelLink.textContent = '該当なし（手入力）';
  }
}

function onModelCodeSelect() {
  const val = document.getElementById('selectModelCode').value;
  if (val === '__custom__') switchInputMode('model', 'manual');
  else document.getElementById('inputModelCode').value = val;
}

// ==========================================
// 写真プレビューグリッド描画
// ==========================================
function renderPreviewGrid(containerId, items, removeFnName) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  items.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'photo-preview-item';
    div.innerHTML = `
      <img src="${item.dataUrl}" alt="プレビュー">
      <button type="button" class="photo-preview-del" onclick="${removeFnName}(${idx})" title="削除">×</button>
    `;
    el.appendChild(div);
  });
}

function triggerQuickBikePhoto() {
  const input = document.getElementById('quickBikePhotoInput');
  input.value = '';
  input.click();
}

async function handleQuickBikePhoto(event) {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;
  const currentBike = garages.find(b => b.id === activeView);
  if (!currentBike) return;

  const ids = getPhotoIdsOf(currentBike);
  for (const file of files) {
    try {
      const dataUrl = await compressImageFile(file, 900, 0.72);
      const pid = createPhotoId();
      await PhotoStore.saveLocal(pid, dataUrl);
      ids.push(pid);
      window.motoSync?.uploadPhoto?.(pid, dataUrl);
    } catch (e) {}
  }
  currentBike.photoIds = ids;
  delete currentBike.photoId;
  localStorage.setItem('motoGarages', JSON.stringify(garages));
  renderAll();
  triggerCloudSync();
}

async function onGaragePhotosSelected(event) {
  for (const file of Array.from(event.target.files || [])) {
    try {
      const dataUrl = await compressImageFile(file, 900, 0.72);
      pendingGaragePhotos.push({ existingId: null, dataUrl });
    } catch (e) {}
  }
  event.target.value = '';
  renderPreviewGrid('garagePhotoPreviewGrid', pendingGaragePhotos, 'removePendingGaragePhoto');
}

function removePendingGaragePhoto(idx) {
  const removed = pendingGaragePhotos.splice(idx, 1)[0];
  if (removed?.existingId) removedGaragePhotoIds.push(removed.existingId);
  renderPreviewGrid('garagePhotoPreviewGrid', pendingGaragePhotos, 'removePendingGaragePhoto');
}

async function onLogPhotosSelected(event) {
  for (const file of Array.from(event.target.files || [])) {
    try {
      const dataUrl = await compressImageFile(file, 900, 0.7);
      pendingLogPhotos.push({ dataUrl });
    } catch (e) {}
  }
  event.target.value = '';
  renderPreviewGrid('logPhotoPreviewGrid', pendingLogPhotos, 'removePendingLogPhoto');
}

function removePendingLogPhoto(idx) {
  pendingLogPhotos.splice(idx, 1);
  renderPreviewGrid('logPhotoPreviewGrid', pendingLogPhotos, 'removePendingLogPhoto');
}

// ==========================================
// ガレージ操作・描画
// ==========================================
function switchBikeView(viewId) {
  activeView = viewId;
  document.getElementById('garageEditForm').style.display = 'none';
  toggleCategoryInputs();
  renderAll();
}

function addNewBike() {
  const newId = 'bike_' + Date.now();
  garages.push({
    id: newId,
    maker: 'YAMAHA',
    name: `愛車 ${garages.length + 1}号機（編集中）`,
    year: '',
    modelCode: '',
    baseOdo: 0,
    roadPsi: '未設定',
    dirtPsi: '未設定',
    oilConfig: { limitKm: 3000, limitHours: 0, limitMonths: 6 },
    deadlines: { shaken: '', jibaiseki: '', insurance: '' },
    specs: {},
    links: [],
    photoIds: []
  });
  localStorage.setItem('motoGarages', JSON.stringify(garages));
  activeView = newId;
  renderAll();
  toggleGarageEdit(true);
  triggerCloudSync();
}

async function deleteCurrentBike() {
  if (garages.length <= 1) {
    alert('最低1台は登録が必要です。車種名を変更したい場合は「車両編集」を使ってください。');
    return;
  }
  const targetBike = garages.find(b => b.id === activeView);
  if (!targetBike) return;

  if (confirm(`「${targetBike.name}」をガレージから削除しますか？（この車両の記録・写真も削除されます）`)) {
    for (const pid of getPhotoIdsOf(targetBike)) await PhotoStore.remove(pid);
    for (const l of logs.filter(l => l.bikeId === activeView)) {
      for (const pid of getPhotoIdsOf(l)) await PhotoStore.remove(pid);
    }
    for (const a of albums.filter(a => a.bikeId === activeView)) {
      for (const pid of getPhotoIdsOf(a)) await PhotoStore.remove(pid);
    }
    garages = garages.filter(b => b.id !== activeView);
    logs = logs.filter(l => l.bikeId !== activeView);
    albums = albums.filter(a => a.bikeId !== activeView);
    wishlist = wishlist.filter(w => w.bikeId !== activeView);
    localStorage.setItem('motoGarages', JSON.stringify(garages));
    localStorage.setItem('motoLogs', JSON.stringify(logs));
    localStorage.setItem('motoAlbums', JSON.stringify(albums));
    localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
    activeView = garages[0].id;
    renderAll();
    triggerCloudSync();
  }
}

function renderBikeTabs() {
  const tabsEl = document.getElementById('bikeTabs');
  tabsEl.innerHTML = '';

  garages.forEach(bike => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bike-tab' + (activeView === bike.id ? ' active' : '');
    btn.textContent = bike.name;
    btn.onclick = () => switchBikeView(bike.id);
    tabsEl.appendChild(btn);
  });

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'bike-tab' + (activeView === 'all' ? ' active' : '');
  allBtn.textContent = '全車両まとめ';
  allBtn.onclick = () => switchBikeView('all');
  tabsEl.appendChild(allBtn);

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'bike-tab add-bike-tab';
  addBtn.textContent = '＋ 愛車を追加';
  addBtn.onclick = addNewBike;
  tabsEl.appendChild(addBtn);
}

function renderGarage() {
  const singleCard = document.getElementById('singleGarageCard');
  const allOverviewCard = document.getElementById('allBikesOverviewCard');
  const maintCard = document.getElementById('maintCard');
  const targetBikeGroup = document.getElementById('targetBikeSelectGroup');

  if (activeView === 'all') {
    singleCard.style.display = 'none';
    maintCard.style.display = 'none';
    allOverviewCard.style.display = 'block';
    targetBikeGroup.style.display = 'block';

    const grid = document.getElementById('allBikesGrid');
    grid.innerHTML = '';
    garages.forEach(bike => {
      const bikeLogs = logs.filter(l => l.bikeId === bike.id);
      const latestOdo = getLatestOdoForBike(bike.id, false);
      const trackedDist = computeBikeTrackedDistance(bike, bikeLogs);
      const card = document.createElement('div');
      card.className = 'mini-bike-card';
      card.onclick = () => switchBikeView(bike.id);
      const firstPhotoId = getPhotoIdsOf(bike)[0];
      const thumbHtml = firstPhotoId
        ? `<img class="mini-bike-thumb" data-photo-id="${escapeHtml(firstPhotoId)}" style="display:none;" alt="${escapeHtml(bike.name)}">`
        : '';
      card.innerHTML = `
        ${thumbHtml}
        <div style="font-size:0.75rem; color:var(--accent); font-weight:bold;">${escapeHtml(bike.maker)}</div>
        <div style="font-weight:bold; font-size:1rem; margin:2px 0;">${escapeHtml(bike.name)}</div>
        <div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(bike.year || '')} ${bike.modelCode ? '/ ' + escapeHtml(bike.modelCode) : ''}</div>
        <div style="font-size:0.82rem; margin-top:6px;">${latestOdo > 0 ? `ODO: <strong>${latestOdo.toLocaleString()}</strong> km` : `累計: <strong>${trackedDist.toLocaleString()}</strong> km`}（${bikeLogs.length}件）</div>
      `;
      grid.appendChild(card);
    });

    const targetSelect = document.getElementById('logTargetBikeId');
    const prevTarget = targetSelect.value;
    targetSelect.innerHTML = '';
    garages.forEach(bike => {
      const opt = document.createElement('option');
      opt.value = bike.id;
      opt.textContent = `${bike.maker} ${bike.name}`;
      targetSelect.appendChild(opt);
    });
    if (garages.some(b => b.id === prevTarget)) targetSelect.value = prevTarget;
  } else {
    singleCard.style.display = 'block';
    maintCard.style.display = 'block';
    allOverviewCard.style.display = 'none';
    targetBikeGroup.style.display = 'none';

    const currentBike = garages.find(b => b.id === activeView) || garages[0];
    document.getElementById('delBikeBtn').style.display = garages.length > 1 ? 'inline-block' : 'none';

    const photoArea = document.getElementById('garagePhotoArea');
    const bikePhotoIds = getPhotoIdsOf(currentBike);
    photoArea.innerHTML = bikePhotoIds.length > 0
      ? buildPhotoCarouselHtml(bikePhotoIds, `${currentBike.maker} ${currentBike.name}`)
      : `<div class="garage-photo-placeholder" onclick="triggerQuickBikePhoto()">＋ 愛車の写真を追加（複数枚選択OK）</div>`;

    document.getElementById('dispMaker').textContent = currentBike.maker;
    const latestOdo = getLatestOdoForBike(currentBike.id, false);
    document.getElementById('dispBikeOdo').textContent = latestOdo > 0 ? `ODO: ${latestOdo.toLocaleString()} km` : 'ODO: 未記録';
    document.getElementById('dispBikeName').textContent = currentBike.name;

    const metaEl = document.getElementById('dispBikeMeta');
    const metaParts = [];
    if (currentBike.year) metaParts.push(`年式: ${currentBike.year}`);
    if (currentBike.modelCode) metaParts.push(`型式: ${currentBike.modelCode}`);
    metaEl.style.display = metaParts.length > 0 ? 'block' : 'none';
    metaEl.textContent = metaParts.join('  /  ');

    document.getElementById('dispRoadPsi').textContent = currentBike.roadPsi;
    document.getElementById('dispDirtPsi').textContent = currentBike.dirtPsi;

    // 満期日チップ
    const dl = currentBike.deadlines || {};
    const dlItems = [
      { label: '車検', val: dl.shaken },
      { label: '自賠責', val: dl.jibaiseki },
      { label: '任意保険', val: dl.insurance }
    ].filter(x => x.val);

    document.getElementById('dispDeadlineChips').innerHTML = dlItems.map(x => {
      const diff = getDeadlineDiffDays(x.val);
      let cls = '';
      let suffix = '';
      if (diff !== null) {
        if (diff < 0) { cls = 'danger'; suffix = ` (${Math.abs(diff)}日超過)`; }
        else if (diff <= 7) { cls = 'danger'; suffix = ` (残${diff}日)`; }
        else if (diff <= 30) { cls = 'warn'; suffix = ` (残${diff}日)`; }
      }
      return `<span class="deadline-chip ${cls}">${x.label}: ${escapeHtml(x.val)}${suffix}</span>`;
    }).join('');

    // 消耗品・メンテ仕様＆関連リンク集
    const sp = currentBike.specs || {};
    const specEntries = [
      { k: 'オイル粘度・規格', v: sp.oilViscosity },
      { k: 'オイル規定量', v: sp.oilCapacity },
      { k: 'タイヤサイズ', v: sp.tireSize },
      { k: 'プラグ品番', v: sp.plug },
      { k: 'チェーン', v: sp.chain },
      { k: 'バッテリー型番', v: sp.battery }
    ].filter(x => x.v);

    const links = Array.isArray(currentBike.links) ? currentBike.links : [];
    const detailsBody = document.getElementById('garageSpecsDetailsBody');
    let html = '';

    if (specEntries.length > 0 || sp.otherMemo) {
      if (specEntries.length > 0) {
        html += `<div class="spec-grid-mini">${specEntries.map(x => `
          <div class="spec-kv">
            <span class="spec-kv-label">${x.k}</span>
            <span class="spec-kv-val">${escapeHtml(x.v)}</span>
          </div>
        `).join('')}</div>`;
      }
      if (sp.otherMemo) {
        html += `<div class="spec-kv"><span class="spec-kv-label">その他メンテメモ</span><div style="font-size:0.82rem; white-space:pre-wrap; margin-top:2px;">${escapeHtml(sp.otherMemo)}</div></div>`;
      }
    } else {
      html += `<div style="font-size:0.8rem; color:var(--text-muted);">消耗品・メンテ仕様は「車両編集」から登録できます。</div>`;
    }

    if (links.length > 0) {
      html += `
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:4px;">関連リンク</div>
          <div class="link-pills">
            ${links.map(lk => `<a class="link-pill" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label || getUrlHostLabel(lk.url))} ↗</a>`).join('')}
          </div>
        </div>
      `;
    } else {
      html += `<div style="font-size:0.8rem; color:var(--text-muted);">関連リンクは「車両編集」から自由にURLを追加できます。</div>`;
    }
    detailsBody.innerHTML = html;
  }

  updateOdoHelper();
}

async function toggleGarageEdit(forceOpen = false) {
  const form = document.getElementById('garageEditForm');
  if (!forceOpen && form.style.display === 'block') {
    form.style.display = 'none';
    return;
  }

  const currentBike = garages.find(b => b.id === activeView) || garages[0];

  pendingGaragePhotos = [];
  removedGaragePhotoIds = [];
  document.getElementById('inputGaragePhoto').value = '';
  for (const pid of getPhotoIdsOf(currentBike)) {
    const dataUrl = await PhotoStore.get(pid);
    if (dataUrl) pendingGaragePhotos.push({ existingId: pid, dataUrl });
  }
  renderPreviewGrid('garagePhotoPreviewGrid', pendingGaragePhotos, 'removePendingGaragePhoto');

  document.getElementById('inputMaker').value = currentBike.maker || 'HONDA';
  onMakerChange();

  const currentName = currentBike.name.includes('編集中') ? '' : currentBike.name;
  if (currentName) {
    const selectBike = document.getElementById('selectBikeName');
    const existsInSelect = Array.from(selectBike.options).some(opt => opt.value === currentName);
    if (existsInSelect) {
      selectBike.value = currentName;
      document.getElementById('inputBikeName').value = currentName;
      onBikeNameInput(false);
    } else {
      switchInputMode('bike', 'manual');
      document.getElementById('inputBikeName').value = currentName;
      onBikeNameInput(false);
    }
  }

  if (currentBike.year) {
    const selectYear = document.getElementById('selectYear');
    const yearInSelect = Array.from(selectYear.options).some(opt => opt.value === currentBike.year);
    if (yearInSelect) {
      selectYear.value = currentBike.year;
      onYearSelect();
    } else {
      if (selectYear.options.length > 0) switchInputMode('year', 'manual');
      document.getElementById('inputYear').value = currentBike.year;
    }
  }

  if (currentBike.modelCode) {
    const selectModel = document.getElementById('selectModelCode');
    const modelInSelect = Array.from(selectModel.options).some(opt => opt.value === currentBike.modelCode);
    if (modelInSelect) {
      selectModel.value = currentBike.modelCode;
      onModelCodeSelect();
    } else {
      if (selectModel.options.length > 0) switchInputMode('model', 'manual');
      document.getElementById('inputModelCode').value = currentBike.modelCode;
    }
  }

  document.getElementById('inputBaseOdo').value = currentBike.baseOdo || '';

  if (currentBike.roadPsi && currentBike.roadPsi !== '未設定') {
    document.getElementById('inputRoadPsi').value = currentBike.roadPsi;
    document.getElementById('inputDirtPsi').value = currentBike.dirtPsi === '未設定' ? '' : currentBike.dirtPsi;
    document.getElementById('psiAutoNote').style.display = 'none';
  } else if (matchedBikeKey) {
    const recPsi = getRecommendedPsi(matchedBikeKey, bikeCatalog[matchedBikeKey]);
    if (recPsi) {
      document.getElementById('inputRoadPsi').value = recPsi.road;
      document.getElementById('inputDirtPsi').value = recPsi.dirt;
      document.getElementById('psiAutoNote').style.display = 'block';
    }
  } else {
    document.getElementById('inputRoadPsi').value = '';
    document.getElementById('inputDirtPsi').value = '';
    document.getElementById('psiAutoNote').style.display = 'none';
  }

  const dl = currentBike.deadlines || {};
  document.getElementById('inputShakenDate').value = dl.shaken || '';
  document.getElementById('inputJibaisekiDate').value = dl.jibaiseki || '';
  document.getElementById('inputInsuranceDate').value = dl.insurance || '';

  const oilCfg = getBikeOilConfig(currentBike);
  document.getElementById('inputBikeOilKm').value = oilCfg.limitKm;
  document.getElementById('inputBikeOilHours').value = oilCfg.limitHours;
  document.getElementById('inputBikeOilMonths').value = oilCfg.limitMonths;

  const sp = currentBike.specs || {};
  document.getElementById('specOilViscosity').value = sp.oilViscosity || '';
  document.getElementById('specOilCapacity').value = sp.oilCapacity || '';
  document.getElementById('specTireSize').value = sp.tireSize || '';
  document.getElementById('specPlug').value = sp.plug || '';
  document.getElementById('specChain').value = sp.chain || '';
  document.getElementById('specBattery').value = sp.battery || '';
  document.getElementById('specOtherMemo').value = sp.otherMemo || '';

  populateUrlRows('garageLinksContainer', currentBike.links || []);

  form.style.display = 'block';
}

async function saveGarage() {
  const currentBike = garages.find(b => b.id === activeView);
  if (!currentBike) return;

  const nameVal = document.getElementById('inputBikeName').value.trim() || 'マイバイク';
  const yearVal = document.getElementById('inputYear').value.trim();
  const modelVal = document.getElementById('inputModelCode').value.trim();
  const makerVal = document.getElementById('inputMaker').value;
  const roadVal = document.getElementById('inputRoadPsi').value.trim();
  const dirtVal = document.getElementById('inputDirtPsi').value.trim();

  currentBike.maker = makerVal;
  currentBike.name = nameVal;
  currentBike.year = yearVal;
  currentBike.modelCode = modelVal;
  currentBike.baseOdo = Number(document.getElementById('inputBaseOdo').value) || 0;
  currentBike.roadPsi = roadVal || '未設定';
  currentBike.dirtPsi = dirtVal || '未設定';

  currentBike.deadlines = {
    shaken: document.getElementById('inputShakenDate').value || '',
    jibaiseki: document.getElementById('inputJibaisekiDate').value || '',
    insurance: document.getElementById('inputInsuranceDate').value || ''
  };

  currentBike.oilConfig = {
    limitKm: Math.max(0, parseInt(document.getElementById('inputBikeOilKm').value, 10) || 0),
    limitHours: Math.max(0, Number(document.getElementById('inputBikeOilHours').value) || 0),
    limitMonths: Math.max(0, Math.min(36, parseInt(document.getElementById('inputBikeOilMonths').value, 10) || 0))
  };

  currentBike.specs = {
    oilViscosity: document.getElementById('specOilViscosity').value.trim(),
    oilCapacity: document.getElementById('specOilCapacity').value.trim(),
    tireSize: document.getElementById('specTireSize').value.trim(),
    plug: document.getElementById('specPlug').value.trim(),
    chain: document.getElementById('specChain').value.trim(),
    battery: document.getElementById('specBattery').value.trim(),
    otherMemo: document.getElementById('specOtherMemo').value.trim()
  };

  currentBike.links = readUrlRows('garageLinksContainer');

  for (const rid of removedGaragePhotoIds) await PhotoStore.remove(rid);
  const finalIds = [];
  for (const item of pendingGaragePhotos) {
    if (item.existingId) {
      finalIds.push(item.existingId);
    } else {
      const pid = createPhotoId();
      await PhotoStore.saveLocal(pid, item.dataUrl);
      window.motoSync?.uploadPhoto?.(pid, item.dataUrl);
      finalIds.push(pid);
    }
  }
  currentBike.photoIds = finalIds;
  delete currentBike.photoId;
  pendingGaragePhotos = [];
  removedGaragePhotoIds = [];

  localStorage.setItem('motoGarages', JSON.stringify(garages));

  if (!bikeCatalog[nameVal] && nameVal !== 'マイバイク') {
    const yrNum = parseInt(yearVal.replace(/[^0-9]/g, ''), 10) || CURRENT_YEAR;
    customLearnedBikes[nameVal] = {
      maker: makerVal,
      aliases: [nameVal.toLowerCase()],
      psi: { road: roadVal, dirt: dirtVal },
      generations: [{ startYear: yrNum, endYear: yrNum, models: modelVal ? [modelVal] : [] }]
    };
    localStorage.setItem('motoLearnedBikes', JSON.stringify(customLearnedBikes));
    bikeCatalog[nameVal] = customLearnedBikes[nameVal];
  }

  document.getElementById('garageEditForm').style.display = 'none';
  toggleCategoryInputs();
  renderAll();
  triggerCloudSync();
}

// ==========================================
// 入力フォーム（カテゴリー別切替）
// ==========================================
function toggleCategoryInputs() {
  const cat = document.getElementById('category').value;
  const formBike = garages.find(b => b.id === getActiveFormBikeId());
  const bikeUsesHours = formBike ? getBikeOilConfig(formBike).limitHours > 0 : false;
  const showHours = (cat === 'race' || cat === 'offroad') || (bikeUsesHours && cat === 'touring');

  document.getElementById('hoursGroup').style.display = showHours ? 'block' : 'none';
  document.getElementById('fuelGroup').style.display = cat === 'fuel' ? 'block' : 'none';

  const titleLabel = document.getElementById('titleLabel');
  const distLabel = document.getElementById('distanceLabel');
  const costLabel = document.getElementById('costLabel');
  const titleInput = document.getElementById('title');

  if (cat === 'fuel') {
    titleLabel.textContent = 'タイトル（給油スタンドなど）';
    distLabel.textContent = 'トリップ距離 (km) ※ODOから自動計算';
    costLabel.textContent = '給油金額 (円) ※任意';
    titleInput.placeholder = '例：ハイオク満タン給油';
  } else if (cat === 'race') {
    titleLabel.textContent = '大会名・レース名';
    distLabel.textContent = '走行距離 (km) ※任意';
    costLabel.textContent = '参加費・費用 (円) ※任意';
    titleInput.placeholder = '例：〇〇エンデューロ 3時間耐久 / 〇〇カップ';
  } else if (cat === 'custom') {
    titleLabel.textContent = 'カスタム内容・パーツ名';
    distLabel.textContent = '今回走行距離 (km) ※基本は 0';
    costLabel.textContent = 'パーツ・工賃費用 (円) ※任意';
    titleInput.placeholder = '例：スリップオンマフラー交換 / フェンダーレス化';
  } else if (cat === 'offroad') {
    titleLabel.textContent = 'タイトル（林道名・コース名など）';
    distLabel.textContent = '今回走行距離 (km) ※ODOから自動計算';
    costLabel.textContent = 'コース料・費用 (円) ※任意';
    titleInput.placeholder = '例：〇〇林道 / オフロードコース走行';
  } else if (cat === 'oil') {
    titleLabel.textContent = 'オイル交換内容（使用オイル名など）';
    distLabel.textContent = '今回走行距離 (km) ※基本は 0';
    costLabel.textContent = 'オイル・工賃費用 (円) ※任意';
    titleInput.placeholder = '例：エンジンオイル＆フィルター交換';
  } else if (cat === 'maint') {
    titleLabel.textContent = '整備内容';
    distLabel.textContent = '今回走行距離 (km) ※基本は 0';
    costLabel.textContent = '整備費用 (円) ※任意';
    titleInput.placeholder = '例：チェーン清掃・張り調整 / ブレーキパッド交換';
  } else {
    titleLabel.textContent = 'タイトル（コース名・行き先など）';
    distLabel.textContent = '今回走行距離 (km) ※ODOから自動計算';
    costLabel.textContent = '費用（高速・食事等）(円) ※任意';
    titleInput.placeholder = '例：〇〇ツーリング';
  }
  updateOdoHelper();
}

function setFilter(cat, btnElement) {
  currentFilter = cat;
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  btnElement.classList.add('active');
  renderLogs();
}

// ==========================================
// 記録一覧＆車両別オイルモニター描画
// ==========================================
function renderLogs() {
  const list = document.getElementById('logList');
  list.innerHTML = '';
  let totalFuelDist = 0;
  let totalFuelLiters = 0;

  const targetLogs = activeView === 'all'
    ? logs
    : logs.filter(l => l.bikeId === activeView);

  document.getElementById('summaryScopeLabel').textContent = activeView === 'all' ? '全車両 記録走行' : 'この車両の記録走行';

  // 車両別オイル交換モニター
  if (activeView !== 'all') {
    const currentBike = garages.find(b => b.id === activeView);
    const cfg = getBikeOilConfig(currentBike);
    const { oilDist, oilHours, lastOilDateStr } = computeOilUsage(currentBike, targetLogs);
    const alertReasons = [];

    const kmBlock = document.getElementById('oilMetricKm');
    if (cfg.limitKm > 0) {
      kmBlock.style.display = 'block';
      document.getElementById('oilLimitKmDisp').textContent = cfg.limitKm.toLocaleString();
      document.getElementById('oilLoadDist').textContent = oilDist.toLocaleString();
      const kmPct = Math.min((oilDist / cfg.limitKm) * 100, 100);
      const kmBar = document.getElementById('oilProgressBar');
      kmBar.style.width = kmPct + '%';
      kmBar.style.backgroundColor = oilDist >= cfg.limitKm ? '#da3633' : (oilDist >= cfg.limitKm * 0.8 ? '#d29922' : '#238636');
      if (oilDist >= cfg.limitKm) alertReasons.push(`走行距離（${cfg.limitKm.toLocaleString()}km）`);
    } else {
      kmBlock.style.display = 'none';
    }

    const hrBlock = document.getElementById('oilMetricHours');
    if (cfg.limitHours > 0) {
      hrBlock.style.display = 'block';
      document.getElementById('oilLimitHoursDisp').textContent = cfg.limitHours;
      document.getElementById('oilLoadHours').textContent = oilHours;
      const hrPct = Math.min((oilHours / cfg.limitHours) * 100, 100);
      const hrBar = document.getElementById('oilHoursProgressBar');
      hrBar.style.width = hrPct + '%';
      hrBar.style.backgroundColor = oilHours >= cfg.limitHours ? '#da3633' : (oilHours >= cfg.limitHours * 0.8 ? '#d29922' : '#238636');
      if (oilHours >= cfg.limitHours) alertReasons.push(`稼働時間（${cfg.limitHours}h）`);
    } else {
      hrBlock.style.display = 'none';
    }

    const moBlock = document.getElementById('oilMetricMonths');
    if (cfg.limitMonths > 0) {
      moBlock.style.display = 'block';
      document.getElementById('oilPeriodLimitDisp').textContent = cfg.limitMonths;
      const periodBar = document.getElementById('oilPeriodProgressBar');
      const periodText = document.getElementById('oilPeriodText');
      if (lastOilDateStr) {
        const startDate = parseLocalDate(lastOilDateStr);
        const todayDate = parseLocalDate(getTodayLocalDateStr());
        if (startDate && todayDate) {
          const dueDate = new Date(startDate.getFullYear(), startDate.getMonth() + cfg.limitMonths, startDate.getDate());
          const totalDays = Math.max(1, Math.round((dueDate - startDate) / 86400000));
          const elapsedDays = Math.max(0, Math.round((todayDate - startDate) / 86400000));
          const periodPct = Math.min((elapsedDays / totalDays) * 100, 100);
          const periodOver = todayDate >= dueDate;
          const dueLabel = `${dueDate.getFullYear()}/${String(dueDate.getMonth() + 1).padStart(2, '0')}/${String(dueDate.getDate()).padStart(2, '0')}`;
          periodText.innerHTML = `<strong>${elapsedDays}日</strong>経過（目安：${dueLabel}）`;
          periodBar.style.width = periodPct + '%';
          periodBar.style.backgroundColor = periodOver ? '#da3633' : (periodPct >= 80 ? '#d29922' : '#238636');
          if (periodOver) alertReasons.push(`期間（${cfg.limitMonths}ヶ月）`);
        }
      } else {
        periodText.textContent = 'オイル交換を記録すると計測開始';
        periodBar.style.width = '0%';
        periodBar.style.backgroundColor = '#238636';
      }
    } else {
      moBlock.style.display = 'none';
    }

    const alertBanner = document.getElementById('oilAlert');
    if (alertReasons.length > 0) {
      alertBanner.textContent = `前回のオイル交換から ${alertReasons.join('・')} の目安に達しました。オイル交換をおすすめします。`;
      alertBanner.style.display = 'block';
    } else {
      alertBanner.style.display = 'none';
    }
  }

  // 累計走行距離（重複防止）と平均燃費
  let totalDist = 0;
  if (activeView === 'all') {
    garages.forEach(b => {
      totalDist += computeBikeTrackedDistance(b, logs.filter(l => l.bikeId === b.id));
    });
  } else {
    const currentBike = garages.find(b => b.id === activeView);
    totalDist = computeBikeTrackedDistance(currentBike, targetLogs);
  }

  targetLogs.forEach(log => {
    const dist = Number(log.distance) || 0;
    const fuel = Number(log.fuel) || 0;
    if (log.category === 'fuel' && dist > 0 && fuel > 0) {
      totalFuelDist += dist;
      totalFuelLiters += fuel;
    }
  });

  // 検索・カテゴリー・並び替え
  const keyword = (document.getElementById('logSearchInput').value || '').trim().toLowerCase();
  const sortMode = document.getElementById('logSortSelect').value || 'date_desc';

  const filtered = targetLogs.filter(log => {
    if (currentFilter !== 'all') {
      const isOffroadMatch = currentFilter === 'offroad' && (log.category === 'offroad' || log.category === 'enduro');
      if (!isOffroadMatch && log.category !== currentFilter) return false;
    }
    if (keyword) {
      const urlsText = getLogUrls(log).map(u => `${u.label} ${u.url}`).join(' ');
      const hay = `${log.title || ''} ${log.memo || ''} ${log.date || ''} ${urlsText}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === 'date_asc') {
      return (a.date || '').localeCompare(b.date || '') || (logs.indexOf(b) - logs.indexOf(a));
    }
    if (sortMode === 'cost_desc') {
      return (Number(b.cost) || 0) - (Number(a.cost) || 0);
    }
    return (b.date || '').localeCompare(a.date || '') || (logs.indexOf(a) - logs.indexOf(b));
  });

  if (sorted.length === 0) {
    list.innerHTML = `<div class="empty-state">該当する記録がありません。</div>`;
  } else {
    sorted.forEach(log => {
      const dist = Number(log.distance) || 0;
      const odo = Number(log.odo) || 0;
      const hours = Number(log.hours) || 0;
      const fuel = Number(log.fuel) || 0;
      const cost = Number(log.cost) || 0;

      let badgeClass = 'badge-maint', catName = '整備';
      if (log.category === 'touring') { badgeClass = 'badge-touring'; catName = 'ツーリング'; }
      else if (log.category === 'offroad' || log.category === 'enduro') { badgeClass = 'badge-offroad'; catName = 'オフロード'; }
      else if (log.category === 'race') { badgeClass = 'badge-race'; catName = 'レース'; }
      else if (log.category === 'custom') { badgeClass = 'badge-custom'; catName = 'カスタム'; }
      else if (log.category === 'fuel') { badgeClass = 'badge-fuel'; catName = '給油'; }
      else if (log.category === 'oil') { badgeClass = 'badge-oil'; catName = 'オイル交換'; }

      const parts = [log.date];
      if (odo > 0) parts.push(`ODO ${odo.toLocaleString()} km`);
      if (log.category === 'fuel') {
        if (dist > 0) parts.push(`トリップ ${dist} km`);
        if (fuel > 0) {
          const kmL = dist > 0 ? (dist / fuel).toFixed(1) : '--';
          parts.push(`${fuel} L（${kmL} km/L）`);
        }
      } else {
        if (dist > 0) parts.push(`${dist.toLocaleString()} km`);
        if (hours > 0) parts.push(`${hours} h`);
      }
      if (cost > 0) parts.push(`¥${cost.toLocaleString()}`);

      const editedHtml = log.editedAt
        ? `<span class="edited-tag">(編集: ${escapeHtml(log.editedAt)})</span>`
        : '';

      const ownerBike = garages.find(b => b.id === log.bikeId);
      const bikeBadgeHtml = activeView === 'all' && ownerBike
        ? `<span class="badge badge-bike">${escapeHtml(ownerBike.name)}</span>`
        : '';

      const urls = getLogUrls(log);
      const urlsHtml = urls.length > 0
        ? `<div class="log-links-wrap">${urls.map(u => `<a class="log-part-link" href="${escapeHtml(u.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(u.label || getUrlHostLabel(u.url))} ↗</a>`).join('')}</div>`
        : '';

      const photoCarouselHtml = buildPhotoCarouselHtml(getPhotoIdsOf(log), log.title);
      const originalIndex = logs.indexOf(log);

      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `
        <div class="log-card-actions">
          <button type="button" class="card-action-btn" onclick="openEditLogModal(${originalIndex})">編集</button>
          <button type="button" class="card-action-btn del" onclick="deleteLog(${originalIndex})">削除</button>
        </div>
        <div class="log-header-line">
          ${bikeBadgeHtml}
          <span class="badge ${badgeClass}">${catName}</span>
          <small style="color:var(--text-muted);">${escapeHtml(parts.join(' / '))}</small>${editedHtml}
        </div>
        <h3 style="margin: 8px 0 4px;">${escapeHtml(log.title)}</h3>
        ${log.memo ? `<p style="margin: 0; font-size: 0.9rem; color: var(--text-sub); white-space: pre-wrap;">${escapeHtml(log.memo)}</p>` : ''}
        ${urlsHtml}
        ${photoCarouselHtml}
      `;
      list.appendChild(div);
    });
  }

  document.getElementById('totalDistance').textContent = (Math.round(totalDist * 10) / 10).toLocaleString();
  document.getElementById('avgFuel').textContent = totalFuelLiters > 0 ? (totalFuelDist / totalFuelLiters).toFixed(1) : '--';
  document.getElementById('totalCount').textContent = targetLogs.length;

  hydratePhotos();
}

async function addLog() {
  const date = document.getElementById('date').value || getTodayLocalDateStr();
  const category = document.getElementById('category').value;
  const title = document.getElementById('title').value.trim();
  const odo = Number(document.getElementById('currentOdoInput').value) || 0;
  const distance = Number(document.getElementById('distance').value) || 0;
  const hoursVisible = document.getElementById('hoursGroup').style.display !== 'none';
  const hours = hoursVisible ? (Number(document.getElementById('rideHours').value) || 0) : 0;
  const fuel = category === 'fuel' ? (Number(document.getElementById('fuelAmount').value) || 0) : 0;
  const cost = Number(document.getElementById('costAmount').value) || 0;
  const urls = readUrlRows('logUrlsContainer');
  const memo = document.getElementById('memo').value.trim();
  const targetBikeId = getActiveFormBikeId();

  if (!title) {
    alert('タイトルを入力してください！');
    return;
  }

  const photoIds = [];
  for (const item of pendingLogPhotos) {
    const pid = createPhotoId();
    await PhotoStore.saveLocal(pid, item.dataUrl);
    window.motoSync?.uploadPhoto?.(pid, item.dataUrl);
    photoIds.push(pid);
  }

  logs.unshift({
    bikeId: targetBikeId,
    date,
    category,
    title,
    odo,
    distance,
    hours,
    fuel,
    cost,
    urls,
    photoIds,
    memo,
    editedAt: ''
  });
  localStorage.setItem('motoLogs', JSON.stringify(logs));

  document.getElementById('date').value = getTodayLocalDateStr();
  document.getElementById('title').value = '';
  document.getElementById('currentOdoInput').value = '';
  document.getElementById('distance').value = '0';
  document.getElementById('rideHours').value = '';
  document.getElementById('fuelAmount').value = '';
  document.getElementById('costAmount').value = '';
  document.getElementById('logUrlsContainer').innerHTML = '';
  document.getElementById('memo').value = '';
  pendingLogPhotos = [];
  renderPreviewGrid('logPhotoPreviewGrid', pendingLogPhotos, 'removePendingLogPhoto');
  renderAll();
  triggerCloudSync();
}

async function deleteLog(index) {
  if (confirm('この記録を削除しますか？')) {
    const target = logs[index];
    for (const pid of getPhotoIdsOf(target)) await PhotoStore.remove(pid);
    logs.splice(index, 1);
    localStorage.setItem('motoLogs', JSON.stringify(logs));
    renderAll();
    triggerCloudSync();
  }
}

// ==========================================
// 記録の再編集モーダル
// ==========================================
function toggleEditCategoryInputs() {
  const cat = document.getElementById('editLogCategory').value;
  const bike = garages.find(b => b.id === document.getElementById('editLogBikeId').value);
  const bikeUsesHours = bike ? getBikeOilConfig(bike).limitHours > 0 : false;
  document.getElementById('editLogHoursGroup').style.display = (cat === 'race' || cat === 'offroad' || (bikeUsesHours && cat === 'touring')) ? 'block' : 'none';
  document.getElementById('editLogFuelGroup').style.display = cat === 'fuel' ? 'block' : 'none';
  document.getElementById('editLogDistanceLabel').textContent = cat === 'fuel' ? 'トリップ距離 (km)' : '今回走行距離 (km)';
}

async function openEditLogModal(index) {
  const log = logs[index];
  if (!log) return;
  editingLogIndex = index;

  document.getElementById('editLogOriginalDate').textContent = log.date || '不明';

  const bikeSel = document.getElementById('editLogBikeId');
  bikeSel.innerHTML = '';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeSel.appendChild(opt);
  });
  bikeSel.value = log.bikeId || garages[0].id;

  document.getElementById('editLogCategory').value = log.category === 'enduro' ? 'offroad' : (log.category || 'touring');
  document.getElementById('editLogTitle').value = log.title || '';
  document.getElementById('editLogOdo').value = log.odo || '';
  document.getElementById('editLogDistance').value = log.distance ?? 0;
  document.getElementById('editLogHours').value = log.hours || '';
  document.getElementById('editLogFuel').value = log.fuel || '';
  document.getElementById('editLogCost').value = log.cost || '';
  document.getElementById('editLogMemo').value = log.memo || '';

  populateUrlRows('editLogUrlsContainer', getLogUrls(log));
  toggleEditCategoryInputs();

  editLogPhotos = [];
  editLogRemovedPhotoIds = [];
  document.getElementById('editLogPhotoInput').value = '';
  for (const pid of getPhotoIdsOf(log)) {
    const dataUrl = await PhotoStore.get(pid);
    if (dataUrl) editLogPhotos.push({ existingId: pid, dataUrl });
  }
  renderPreviewGrid('editLogPhotoGrid', editLogPhotos, 'removeEditLogPhoto');

  document.getElementById('editLogModal').classList.add('open');
}

function closeEditLogModal() {
  editingLogIndex = -1;
  editLogPhotos = [];
  editLogRemovedPhotoIds = [];
  document.getElementById('editLogModal').classList.remove('open');
}

async function onEditLogPhotosSelected(event) {
  for (const file of Array.from(event.target.files || [])) {
    try {
      const dataUrl = await compressImageFile(file, 900, 0.7);
      editLogPhotos.push({ existingId: null, dataUrl });
    } catch (e) {}
  }
  event.target.value = '';
  renderPreviewGrid('editLogPhotoGrid', editLogPhotos, 'removeEditLogPhoto');
}

function removeEditLogPhoto(idx) {
  const removed = editLogPhotos.splice(idx, 1)[0];
  if (removed?.existingId) editLogRemovedPhotoIds.push(removed.existingId);
  renderPreviewGrid('editLogPhotoGrid', editLogPhotos, 'removeEditLogPhoto');
}

async function saveEditedLog() {
  if (editingLogIndex < 0 || !logs[editingLogIndex]) return;
  const log = logs[editingLogIndex];

  const title = document.getElementById('editLogTitle').value.trim();
  if (!title) { alert('タイトルを入力してください！'); return; }

  const category = document.getElementById('editLogCategory').value;
  for (const rid of editLogRemovedPhotoIds) await PhotoStore.remove(rid);
  const finalPhotoIds = [];
  for (const item of editLogPhotos) {
    if (item.existingId) finalPhotoIds.push(item.existingId);
    else {
      const pid = createPhotoId();
      await PhotoStore.saveLocal(pid, item.dataUrl);
      window.motoSync?.uploadPhoto?.(pid, item.dataUrl);
      finalPhotoIds.push(pid);
    }
  }

  const hoursVisible = document.getElementById('editLogHoursGroup').style.display !== 'none';
  log.bikeId = document.getElementById('editLogBikeId').value;
  log.category = category;
  log.title = title;
  log.odo = Number(document.getElementById('editLogOdo').value) || 0;
  log.distance = Number(document.getElementById('editLogDistance').value) || 0;
  log.hours = hoursVisible ? (Number(document.getElementById('editLogHours').value) || 0) : 0;
  log.fuel = category === 'fuel' ? (Number(document.getElementById('editLogFuel').value) || 0) : 0;
  log.cost = Number(document.getElementById('editLogCost').value) || 0;
  log.urls = readUrlRows('editLogUrlsContainer');
  delete log.partUrl;
  log.memo = document.getElementById('editLogMemo').value.trim();
  log.photoIds = finalPhotoIds;
  delete log.photoId;
  log.editedAt = getNowDateTimeStr();

  localStorage.setItem('motoLogs', JSON.stringify(logs));
  closeEditLogModal();
  renderAll();
  triggerCloudSync();
}

// ==========================================
// ページ2：維持費・カスタム費用＆燃費ダッシュボード
// ==========================================
function renderDashboardPage() {
  const bikeSel = document.getElementById('dashBikeFilter');
  const prevBike = bikeSel.value || (activeView !== 'all' ? activeView : 'all');
  bikeSel.innerHTML = '<option value="all">すべての車両</option>';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeSel.appendChild(opt);
  });
  bikeSel.value = Array.from(bikeSel.options).some(o => o.value === prevBike) ? prevBike : 'all';

  const yearSel = document.getElementById('dashYearFilter');
  const prevYear = yearSel.value || 'all';
  const yearsSet = new Set([String(CURRENT_YEAR)]);
  logs.forEach(l => { if (l.date && l.date.length >= 4) yearsSet.add(l.date.slice(0, 4)); });
  const sortedYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  yearSel.innerHTML = '<option value="all">全期間</option>' + sortedYears.map(y => `<option value="${y}">${y}年</option>`).join('');
  yearSel.value = Array.from(yearSel.options).some(o => o.value === prevYear) ? prevYear : 'all';

  const selBike = bikeSel.value;
  const selYear = yearSel.value;

  const scoped = logs.filter(l => {
    if (selBike !== 'all' && l.bikeId !== selBike) return false;
    if (selYear !== 'all' && !(l.date || '').startsWith(selYear)) return false;
    return true;
  });

  const catTotals = {
    custom: { label: 'カスタム', color: '#0e8a9c', sum: 0, count: 0 },
    fuel: { label: '給油', color: '#8957e5', sum: 0, count: 0 },
    oil: { label: 'オイル交換', color: '#d29922', sum: 0, count: 0 },
    maint: { label: '整備・メンテ', color: '#238636', sum: 0, count: 0 },
    ride: { label: '走行・レース等', color: '#1f6feb', sum: 0, count: 0 }
  };

  let totalCost = 0;
  let fuelDist = 0, fuelLiters = 0;

  scoped.forEach(l => {
    const c = Number(l.cost) || 0;
    totalCost += c;
    if (l.category === 'custom') { catTotals.custom.sum += c; if (c > 0) catTotals.custom.count++; }
    else if (l.category === 'fuel') {
      catTotals.fuel.sum += c; if (c > 0) catTotals.fuel.count++;
      const d = Number(l.distance) || 0, f = Number(l.fuel) || 0;
      if (d > 0 && f > 0) { fuelDist += d; fuelLiters += f; }
    }
    else if (l.category === 'oil') { catTotals.oil.sum += c; if (c > 0) catTotals.oil.count++; }
    else if (l.category === 'maint') { catTotals.maint.sum += c; if (c > 0) catTotals.maint.count++; }
    else { catTotals.ride.sum += c; if (c > 0) catTotals.ride.count++; }
  });

  const avgKmL = fuelLiters > 0 ? (fuelDist / fuelLiters).toFixed(1) : '--';
  document.getElementById('dashTotalCost').textContent = `¥${totalCost.toLocaleString()}`;
  document.getElementById('dashTotalCostSub').textContent = `${selYear === 'all' ? '全期間' : selYear + '年'} / ${scoped.length}件`;
  document.getElementById('dashCustomCost').textContent = `¥${catTotals.custom.sum.toLocaleString()}`;
  document.getElementById('dashCustomCount').textContent = `${catTotals.custom.count} 件のカスタム支出`;
  document.getElementById('dashFuelCost').textContent = `¥${catTotals.fuel.sum.toLocaleString()}`;
  document.getElementById('dashAvgFuelSub').textContent = `平均燃費 ${avgKmL} km/L`;
  const maintOtherSum = catTotals.oil.sum + catTotals.maint.sum + catTotals.ride.sum;
  const maintOtherCnt = catTotals.oil.count + catTotals.maint.count + catTotals.ride.count;
  document.getElementById('dashMaintCost').textContent = `¥${maintOtherSum.toLocaleString()}`;
  document.getElementById('dashMaintCount').textContent = `${maintOtherCnt} 件の支出`;

  const catBarsEl = document.getElementById('dashCategoryBars');
  if (totalCost === 0) {
    catBarsEl.innerHTML = '<div class="option-desc">費用が入力された記録がまだありません。記録に金額を入力すると自動で集計されます。</div>';
  } else {
    catBarsEl.innerHTML = Object.values(catTotals)
      .sort((a, b) => b.sum - a.sum)
      .map(item => {
        const pct = totalCost > 0 ? Math.round((item.sum / totalCost) * 100) : 0;
        return `
          <div class="cat-bar-row">
            <div class="cat-bar-header">
              <span>${item.label}</span>
              <span><strong>¥${item.sum.toLocaleString()}</strong> (${pct}%)</span>
            </div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width:${pct}%; background:${item.color};"></div>
            </div>
          </div>
        `;
      }).join('');
  }

  const targetYearStr = selYear === 'all' ? String(CURRENT_YEAR) : selYear;
  document.getElementById('dashMonthlySubtitle').textContent = `${targetYearStr}年（月別）`;
  const monthSums = Array(12).fill(0);
  logs.forEach(l => {
    if (selBike !== 'all' && l.bikeId !== selBike) return;
    if (!(l.date || '').startsWith(targetYearStr + '-')) return;
    const m = parseInt(l.date.slice(5, 7), 10) - 1;
    if (m >= 0 && m < 12) monthSums[m] += (Number(l.cost) || 0);
  });
  const maxMonth = Math.max(...monthSums, 1);
  document.getElementById('dashMonthlyChart').innerHTML = monthSums.map((val, i) => {
    const hPct = val > 0 ? Math.max(4, Math.round((val / maxMonth) * 100)) : 0;
    const shortVal = val >= 10000 ? `${(val / 10000).toFixed(1)}万` : (val > 0 ? `${Math.round(val / 1000)}k` : '');
    return `
      <div class="month-col" title="${i + 1}月: ¥${val.toLocaleString()}">
        <div class="month-val">${shortVal}</div>
        <div class="month-bar" style="height:${hPct}%;"></div>
        <div class="month-label">${i + 1}月</div>
      </div>
    `;
  }).join('');

  const fuelLogs = scoped
    .filter(l => l.category === 'fuel' && Number(l.distance) > 0 && Number(l.fuel) > 0)
    .map(l => ({ date: l.date || '', kmL: Number((Number(l.distance) / Number(l.fuel)).toFixed(1)) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const fuelChartEl = document.getElementById('dashFuelChart');
  const fuelSubEl = document.getElementById('dashFuelChartSub');

  if (fuelLogs.length === 0) {
    fuelSubEl.textContent = '';
    fuelChartEl.innerHTML = '<div class="option-desc">給油記録（トリップ距離＋給油量）が登録されると燃費推移グラフが表示されます。</div>';
  } else {
    const avgNum = Number(avgKmL);
    fuelSubEl.textContent = `直近 ${fuelLogs.length} 回 / 平均 ${avgKmL} km/L`;
    const recent = fuelLogs.slice(-16);
    const W = Math.max(320, recent.length * 46);
    const H = 175;
    const padL = 36, padR = 20, padT = 22, padB = 30;
    const vals = recent.map(x => x.kmL);
    const minV = Math.max(0, Math.floor(Math.min(...vals) - 2));
    const maxV = Math.ceil(Math.max(...vals) + 2);
    const spanV = Math.max(1, maxV - minV);

    const toX = (i) => recent.length === 1
      ? (padL + (W - padL - padR) / 2)
      : padL + (i / (recent.length - 1)) * (W - padL - padR);
    const toY = (v) => padT + (1 - (v - minV) / spanV) * (H - padT - padB);

    const polyPts = recent.map((p, i) => `${toX(i).toFixed(1)},${toY(p.kmL).toFixed(1)}`).join(' ');
    const avgY = toY(avgNum).toFixed(1);

    const dots = recent.map((p, i) => {
      const cx = toX(i).toFixed(1);
      const cy = toY(p.kmL).toFixed(1);
      const shortDate = p.date.length >= 10 ? p.date.slice(5) : p.date;
      return `
        <circle cx="${cx}" cy="${cy}" r="4.2" fill="var(--accent)" stroke="var(--bg-card)" stroke-width="1.5"/>
        <text x="${cx}" y="${Number(cy) - 8}" text-anchor="middle" font-size="10" font-weight="bold" fill="var(--text-main)">${p.kmL}</text>
        <text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">${escapeHtml(shortDate)}</text>
      `;
    }).join('');

    fuelChartEl.innerHTML = `
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--border-subtle)" stroke-dasharray="3,3"/>
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--border-color)"/>
        <line x1="${padL}" y1="${avgY}" x2="${W - padR}" y2="${avgY}" stroke="#2da44e" stroke-dasharray="4,4" opacity="0.8"/>
        <text x="4" y="${padT + 4}" font-size="10" fill="var(--text-muted)">${maxV}</text>
        <text x="4" y="${H - padB}" font-size="10" fill="var(--text-muted)">${minV}</text>
        ${recent.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${polyPts}"/>` : ''}
        ${dots}
      </svg>
    `;
  }
}

// ==========================================
// ページ3：ウィッシュリスト
// ==========================================
function onWishTypeChange() {
  const type = document.getElementById('wishType').value;
  document.getElementById('wishTitleLabel').textContent = type === 'part' ? 'パーツ名' : '行きたい場所・スポット名';
  document.getElementById('wishTitle').placeholder = type === 'part'
    ? '例：スリップオンマフラー / ハンドガード'
    : '例：ビーナスライン / 千里浜なぎさドライブウェイ';
}

function openWishCreateModal() {
  const bikeSel = document.getElementById('wishBikeId');
  bikeSel.innerHTML = '<option value="all">共通（指定なし）</option>';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeSel.appendChild(opt);
  });
  if (activeView !== 'all' && garages.some(b => b.id === activeView)) bikeSel.value = activeView;
  document.getElementById('wishType').value = 'part';
  onWishTypeChange();
  document.getElementById('wishTitle').value = '';
  document.getElementById('wishBudget').value = '';
  document.getElementById('wishUrl').value = '';
  document.getElementById('wishMemo').value = '';
  document.getElementById('wishCreateModal').classList.add('open');
}

function closeWishCreateModal() {
  document.getElementById('wishCreateModal').classList.remove('open');
}

function saveNewWish() {
  const title = document.getElementById('wishTitle').value.trim();
  if (!title) { alert('タイトルを入力してください！'); return; }
  wishlist.unshift({
    id: 'wish_' + Date.now(),
    type: document.getElementById('wishType').value,
    bikeId: document.getElementById('wishBikeId').value,
    title,
    budget: Number(document.getElementById('wishBudget').value) || 0,
    url: sanitizeUrl(document.getElementById('wishUrl').value),
    memo: document.getElementById('wishMemo').value.trim(),
    done: false,
    createdAt: getTodayLocalDateStr()
  });
  localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
  closeWishCreateModal();
  renderWishlistPage();
  triggerCloudSync();
}

function toggleWishDone(id) {
  const item = wishlist.find(w => w.id === id);
  if (!item) return;
  item.done = !item.done;
  localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
  renderWishlistPage();
  triggerCloudSync();
}

function deleteWish(id) {
  if (!confirm('この項目をウィッシュリストから削除しますか？')) return;
  wishlist = wishlist.filter(w => w.id !== id);
  localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
  renderWishlistPage();
  triggerCloudSync();
}

function promoteWishToLog(id) {
  const item = wishlist.find(w => w.id === id);
  if (!item) return;
  item.done = true;
  localStorage.setItem('motoWishlist', JSON.stringify(wishlist));
  triggerCloudSync();

  if (item.bikeId && item.bikeId !== 'all' && garages.some(b => b.id === item.bikeId)) {
    activeView = item.bikeId;
  }
  switchPage('garage');

  document.getElementById('date').value = getTodayLocalDateStr();
  document.getElementById('category').value = item.type === 'part' ? 'custom' : 'touring';
  toggleCategoryInputs();
  document.getElementById('title').value = item.title;
  document.getElementById('costAmount').value = item.budget || '';
  document.getElementById('memo').value = item.memo || '';
  populateUrlRows('logUrlsContainer', item.url ? [{ label: item.type === 'part' ? 'パーツURL' : '場所URL', url: item.url }] : []);

  document.getElementById('logEntryFormCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderWishlistPage() {
  const bikeSel = document.getElementById('wishBikeFilter');
  const prevBike = bikeSel.value || 'all';
  bikeSel.innerHTML = '<option value="all">すべての車両</option>';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeSel.appendChild(opt);
  });
  bikeSel.value = Array.from(bikeSel.options).some(o => o.value === prevBike) ? prevBike : 'all';

  const selBike = bikeSel.value;
  const selType = document.getElementById('wishTypeFilter').value;
  const selStatus = document.getElementById('wishStatusFilter').value;

  const filtered = wishlist.filter(w => {
    if (selBike !== 'all' && w.bikeId !== selBike && w.bikeId !== 'all') return false;
    if (selType !== 'all' && w.type !== selType) return false;
    if (selStatus === 'pending' && w.done) return false;
    return true;
  });

  const pendingBudget = filtered.filter(w => !w.done).reduce((acc, w) => acc + (Number(w.budget) || 0), 0);
  document.getElementById('wishCountLabel').textContent = `表示中 ${filtered.length} 件 / 未達成の予算合計 ¥${pendingBudget.toLocaleString()}`;

  const container = document.getElementById('wishlistContainer');
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">ウィッシュリストはまだ空です。<br>右上の「＋ 追加」から買いたいパーツや行きたい場所を登録できます。</div>`;
    return;
  }

  container.innerHTML = filtered.map(w => {
    const bike = garages.find(b => b.id === w.bikeId);
    const bikeBadge = bike ? `<span class="badge badge-bike">${escapeHtml(bike.name)}</span>` : '';
    const typeBadge = w.type === 'part'
      ? '<span class="badge badge-custom">買いたいパーツ</span>'
      : '<span class="badge badge-place">行きたい場所</span>';
    const budgetText = w.budget > 0 ? `<small style="color:var(--text-muted);">目安 ¥${Number(w.budget).toLocaleString()}</small>` : '';
    const linkHtml = w.url
      ? `<div style="margin-top:2px;"><a class="log-part-link" href="${escapeHtml(w.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(getUrlHostLabel(w.url))} ↗</a></div>`
      : '';
    return `
      <div class="wish-card ${w.done ? 'done' : ''}">
        <div class="wish-top">
          <div>${bikeBadge}${typeBadge}${budgetText}</div>
          <div class="wish-actions">
            ${!w.done ? `<button type="button" class="card-action-btn promote" onclick="promoteWishToLog('${escapeHtml(w.id)}')">記録へ登録</button>` : ''}
            <button type="button" class="card-action-btn" onclick="toggleWishDone('${escapeHtml(w.id)}')">${w.done ? '未達成に戻す' : '達成済'}</button>
            <button type="button" class="card-action-btn del" onclick="deleteWish('${escapeHtml(w.id)}')">削除</button>
          </div>
        </div>
        <div style="font-weight:bold; font-size:1rem; ${w.done ? 'text-decoration:line-through;' : ''}">${escapeHtml(w.title)}</div>
        ${w.memo ? `<div style="font-size:0.85rem; color:var(--text-sub); white-space:pre-wrap;">${escapeHtml(w.memo)}</div>` : ''}
        ${linkHtml}
      </div>
    `;
  }).join('');
}

// ==========================================
// ページ4：ツーリングアルバム
// ==========================================
function openAlbumCreateModal() {
  document.getElementById('albumDate').value = getTodayLocalDateStr();
  const bikeSel = document.getElementById('albumBikeId');
  bikeSel.innerHTML = '';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeSel.appendChild(opt);
  });
  if (activeView !== 'all' && garages.some(b => b.id === activeView)) bikeSel.value = activeView;
  document.getElementById('albumTitle').value = '';
  document.getElementById('albumSpot').value = '';
  document.getElementById('albumMemo').value = '';
  document.getElementById('albumPhotoInput').value = '';
  pendingAlbumPhotos = [];
  renderPreviewGrid('albumPhotoPreviewGrid', pendingAlbumPhotos, 'removePendingAlbumPhoto');
  document.getElementById('albumCreateModal').classList.add('open');
}

function closeAlbumCreateModal() {
  document.getElementById('albumCreateModal').classList.remove('open');
}

async function onAlbumPhotosSelected(event) {
  for (const file of Array.from(event.target.files || [])) {
    try {
      const dataUrl = await compressImageFile(file, 960, 0.74);
      pendingAlbumPhotos.push({ dataUrl });
    } catch (e) {}
  }
  event.target.value = '';
  renderPreviewGrid('albumPhotoPreviewGrid', pendingAlbumPhotos, 'removePendingAlbumPhoto');
}

function removePendingAlbumPhoto(idx) {
  pendingAlbumPhotos.splice(idx, 1);
  renderPreviewGrid('albumPhotoPreviewGrid', pendingAlbumPhotos, 'removePendingAlbumPhoto');
}

async function saveNewAlbum() {
  const title = document.getElementById('albumTitle').value.trim();
  if (!title) { alert('タイトルを入力してください！'); return; }
  if (pendingAlbumPhotos.length === 0) { alert('写真を1枚以上選択してください！'); return; }

  const photoIds = [];
  for (const item of pendingAlbumPhotos) {
    const pid = createPhotoId();
    await PhotoStore.saveLocal(pid, item.dataUrl);
    window.motoSync?.uploadPhoto?.(pid, item.dataUrl);
    photoIds.push(pid);
  }

  albums.unshift({
    id: 'alb_' + Date.now(),
    date: document.getElementById('albumDate').value || getTodayLocalDateStr(),
    bikeId: document.getElementById('albumBikeId').value,
    title,
    spot: document.getElementById('albumSpot').value.trim(),
    memo: document.getElementById('albumMemo').value.trim(),
    photoIds
  });
  localStorage.setItem('motoAlbums', JSON.stringify(albums));
  closeAlbumCreateModal();
  renderAlbumPage();
  triggerCloudSync();
}

async function deleteAlbumEntry(albumId) {
  if (!confirm('このアルバムを削除しますか？')) return;
  const target = albums.find(a => a.id === albumId);
  if (target) {
    for (const pid of getPhotoIdsOf(target)) await PhotoStore.remove(pid);
  }
  albums = albums.filter(a => a.id !== albumId);
  localStorage.setItem('motoAlbums', JSON.stringify(albums));
  renderAlbumPage();
  triggerCloudSync();
}

function renderAlbumPage() {
  const bikeFilterEl = document.getElementById('albumBikeFilter');
  const prevBikeVal = bikeFilterEl.value || 'all';
  bikeFilterEl.innerHTML = '<option value="all">すべての車両</option>';
  garages.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id; opt.textContent = `${b.maker} ${b.name}`; bikeFilterEl.appendChild(opt);
  });
  bikeFilterEl.value = Array.from(bikeFilterEl.options).some(o => o.value === prevBikeVal) ? prevBikeVal : 'all';

  const selectedBike = bikeFilterEl.value;
  const selectedSource = document.getElementById('albumSourceFilter').value;
  const entries = [];

  albums.forEach(a => {
    const pids = getPhotoIdsOf(a);
    if (pids.length === 0) return;
    entries.push({
      type: 'album', id: a.id, date: a.date || '', bikeId: a.bikeId,
      title: a.title, spot: a.spot || '', memo: a.memo || '', photoIds: pids,
      badgeClass: 'badge-touring', badgeLabel: 'アルバム'
    });
  });

  logs.forEach(l => {
    const pids = getPhotoIdsOf(l);
    if (pids.length === 0) return;
    let sourceKey = 'custom', badgeClass = 'badge-maint', badgeLabel = '整備';
    if (l.category === 'touring') { sourceKey = 'touring'; badgeClass = 'badge-touring'; badgeLabel = 'ツーリング'; }
    else if (l.category === 'offroad' || l.category === 'enduro') { sourceKey = 'offroad_race'; badgeClass = 'badge-offroad'; badgeLabel = 'オフロード'; }
    else if (l.category === 'race') { sourceKey = 'offroad_race'; badgeClass = 'badge-race'; badgeLabel = 'レース'; }
    else if (l.category === 'custom') { sourceKey = 'custom'; badgeClass = 'badge-custom'; badgeLabel = 'カスタム'; }
    else if (l.category === 'fuel') { sourceKey = 'touring'; badgeClass = 'badge-fuel'; badgeLabel = '給油'; }
    else if (l.category === 'oil') { sourceKey = 'custom'; badgeClass = 'badge-oil'; badgeLabel = 'オイル交換'; }

    entries.push({
      type: 'log', sourceKey, date: l.date || '', bikeId: l.bikeId,
      title: l.title, spot: '', memo: l.memo || '', photoIds: pids,
      badgeClass, badgeLabel
    });
  });

  const filtered = entries
    .filter(e => selectedBike === 'all' || e.bikeId === selectedBike)
    .filter(e => {
      if (selectedSource === 'all') return true;
      if (selectedSource === 'album') return e.type === 'album';
      return e.type === 'log' && e.sourceKey === selectedSource;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const totalPhotos = filtered.reduce((acc, e) => acc + e.photoIds.length, 0);
  document.getElementById('albumCountLabel').textContent = `${filtered.length} 件の思い出 / 計 ${totalPhotos} 枚の写真`;

  const grid = document.getElementById('albumGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">まだ表示できる写真がありません。<br>右上の「＋ アルバムを追加」またはガレージの記録から写真付きで保存すると、ここにギャラリーとして並びます。</div>`;
    return;
  }

  grid.innerHTML = filtered.map(e => {
    const bike = garages.find(b => b.id === e.bikeId);
    const bikeBadge = bike ? `<span class="badge badge-bike">${escapeHtml(bike.name)}</span>` : '';
    const delBtn = e.type === 'album'
      ? `<button type="button" class="card-action-btn del" onclick="deleteAlbumEntry('${escapeHtml(e.id)}')">削除</button>`
      : '';
    return `
      <div class="album-card">
        <div class="album-card-media">${buildPhotoCarouselHtml(e.photoIds, `${e.date} ${e.title}`)}</div>
        <div class="album-card-body">
          <div class="album-meta-top">
            <div>${bikeBadge}<span class="badge ${e.badgeClass}">${e.badgeLabel}</span><small style="color:var(--text-muted);">${escapeHtml(e.date)}</small></div>
            ${delBtn}
          </div>
          <h3 class="album-card-title">${escapeHtml(e.title)}</h3>
          ${e.spot ? `<div class="album-spot">${escapeHtml(e.spot)}</div>` : ''}
          ${e.memo ? `<p class="album-memo">${escapeHtml(e.memo)}</p>` : ''}
        </div>
      </div>
    `;
  }).join('');

  hydratePhotos();
}

function renderAll() {
  galleryGroups.clear();
  renderDeadlineAlerts();
  renderBikeTabs();
  renderGarage();
  renderLogs();
  hydratePhotos();
}

loadBikeCatalog();
toggleCategoryInputs();
renderAll();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}
