(() => {
  const BACKUP_FORMAT = 'yorunge-backup';
  const BACKUP_VERSION = 1;
  const BACKUP_EXTENSION = 'yorunge';
  const STORAGE_KEYS = [
    'yorunge-theme',
    'weekly_tasks',
    'weekly_tasks_history',
    'weekly_tasks_week_start',
    'weekly_task_templates',
    'weekly_subject_goals',
    'weekly_hidden_subject_goals',
    'weekly_progress_preferences',
    'pomo_profiles',
    'pomo_history',
    'pomo_weekly_focus_v1',
    'pomo_active_profile',
    'pomo_alarm_volume',
    'pomo_timer_state_v1',
    'yorunge_galaxy_v1'
  ];
  const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const nav = document.querySelector('.nav-bar');
  if (!nav) return;

  const brand = nav.querySelector('.brand-link');
  let closeToolsPanel = () => {};
  if (brand) {
    const wrapper = document.createElement('div');
    wrapper.className = 'brand-tools';
    const panel = document.createElement('div');
    panel.id = 'brandToolsPanel';
    panel.className = 'brand-tools-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Yörünge araçları');
    panel.hidden = true;

    const homeLink = document.createElement('a');
    homeLink.href = 'home.html';
    homeLink.className = 'brand-tools-home';
    homeLink.textContent = '⌂ Ana sayfa';
    panel.appendChild(homeLink);

    nav.insertBefore(wrapper, brand);
    wrapper.append(brand, panel);
    brand.setAttribute('aria-label', 'Yörünge araçları panelini aç');
    brand.setAttribute('aria-haspopup', 'true');
    brand.setAttribute('aria-controls', panel.id);
    brand.setAttribute('aria-expanded', 'false');

    const closePanel = () => {
      panel.hidden = true;
      brand.setAttribute('aria-expanded', 'false');
    };
    closeToolsPanel = closePanel;
    brand.addEventListener('click', (event) => {
      event.preventDefault();
      panel.hidden = !panel.hidden;
      brand.setAttribute('aria-expanded', String(!panel.hidden));
    });
    homeLink.addEventListener('click', closePanel);
    document.addEventListener('pointerdown', (event) => {
      if (!wrapper.contains(event.target)) closePanel();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) {
        closePanel();
        brand.focus();
      }
    });

    const style = document.createElement('style');
    style.textContent = `
      .brand-tools { position: relative; display: inline-flex; align-items: center; margin-right: 8px; }
      .brand-tools .brand-link { margin-right: 0; cursor: pointer; }
      .brand-tools-panel { position: absolute; z-index: 30; top: calc(100% + 10px); left: 0; display: grid; gap: 8px; width: min(270px, calc(100vw - 32px)); padding: 12px; border: 1px solid rgba(148,163,184,.24); border-radius: 14px; background: #fff; color: #0f172a; box-shadow: 0 16px 38px rgba(15,23,42,.2); }
      .brand-tools-panel[hidden] { display: none; }
      body[data-theme="dark"] .brand-tools-panel { border-color: rgba(148,163,184,.24); background: #0f172a; color: #f8fafc; }
      .brand-tools-home { display: block; padding: 8px 10px; border-radius: 9px; color: inherit; font-size: 13px; font-weight: 700; text-decoration: none; }
      .brand-tools-home:hover { background: rgba(148,163,184,.14); }
      .brand-tools-panel .nav-btn { width: 100%; justify-content: flex-start; background: rgba(148,163,184,.1); color: inherit; }
      .brand-tools-panel .nav-btn:hover, .brand-tools-home:hover { background: rgba(59,130,246,.13); }
      .pwa-install-btn { width: 42px; height: 42px; flex: 0 0 42px; margin-left: auto; padding: 0; border-radius: 12px; font-size: 22px; }
      .task-complete-btn { position: absolute; top: 7px; right: 7px; z-index: 3; display: grid; width: 22px; height: 22px; place-items: center; padding: 0; border: 1px solid rgba(71,85,105,.32); border-radius: 6px; background: rgba(255,255,255,.28); color: transparent; font-size: 16px; font-weight: 600; line-height: 1; cursor: pointer; transition: background .15s ease, color .15s ease, border-color .15s ease; }
      .task-complete-btn:not([aria-pressed="true"]):hover { border-color: rgba(71,85,105,.62); background: rgba(148,163,184,.18); color: #64748b; }
      body[data-theme="dark"] .task-complete-btn:not([aria-pressed="true"]) { border-color: rgba(226,232,240,.4); background: rgba(15,23,42,.32); }
      .task-complete-btn[aria-pressed="true"] { border-color: transparent; background: transparent; color: #475569; box-shadow: none; }
      body[data-theme="dark"] .task-complete-btn[aria-pressed="true"] { color: #e2e8f0; }
      .task-complete-btn:focus-visible { outline: 2px solid #60a5fa; outline-offset: 1px; }
      .task-complete-btn:disabled { cursor: default; opacity: .65; }
      .task-item.is-completed .task-title { opacity: .86; }
      .task-item .task-main { padding-right: 28px; }
      .progress-grid[data-visible-count="3"] { grid-template-columns: repeat(3,minmax(0,1fr)); }
      .progress-grid[data-visible-count="4"] { grid-template-columns: repeat(4,minmax(0,1fr)); }
      .pwa-install-btn[hidden] { display: none; }
      .progress-controls { display: flex; flex-wrap: wrap; gap: 7px; }
      .progress-control { padding: 7px 10px; border: 1px solid rgba(148,163,184,.24); border-radius: 9px; background: rgba(37,99,235,.08); color: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
      .progress-customization { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 12px; padding: 12px; border: 1px solid rgba(148,163,184,.18); border-radius: 12px; background: rgba(148,163,184,.06); }
      .progress-customization[hidden] { display: none; }
      .progress-customization label { display: inline-flex; align-items: center; gap: 6px; color: inherit; font-size: 12px; cursor: pointer; }
      .progress-customization input { accent-color: #2563eb; }
      [data-progress-item][hidden] { display: none !important; }
      .progress-grid[hidden] { display: none !important; }
      .progress-grid[data-visible-count="1"] { grid-template-columns: 1fr; }
      .progress-grid[data-visible-count="2"] { grid-template-columns: repeat(2, minmax(0,1fr)); }
    `;
    document.head.appendChild(style);
  }

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'nav-btn';
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  exportButton.textContent = isMobileDevice ? '↗ Yedeği paylaş' : '⬇ Yedek indir';
  exportButton.title = 'Program, notlar ve Pomodoro verilerini paylaşır veya indirir. API anahtarı dahil edilmez.';

  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.className = 'nav-btn';
  importButton.textContent = isMobileDevice ? '📂 Dosyadan yedeği yükle' : '⬆ Yedekten yükle';

  const copyBackupButton = document.createElement('button');
  copyBackupButton.type = 'button';
  copyBackupButton.className = 'nav-btn';
  copyBackupButton.textContent = '📋 Yedeği metin olarak kopyala';

  const tourButton = document.createElement('button');
  tourButton.type = 'button';
  tourButton.className = 'nav-btn';
  tourButton.textContent = '✨ Yörünge turu';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = `.json,.${BACKUP_EXTENSION},application/json,text/json,*/*`;
  fileInput.hidden = true;
  const menu = nav.querySelector('.brand-tools-panel');
  if (menu) menu.append(tourButton, exportButton, copyBackupButton, importButton, fileInput);
  else nav.append(tourButton, exportButton, copyBackupButton, importButton, fileInput);

  function parseJsonValue(value) {
    try {
      return JSON.parse(value);
    } catch (error) {
      throw new Error('Yedek dosyasındaki veri geçerli JSON biçiminde değil.');
    }
  }

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isTaskWeek(value) {
    return isPlainObject(value)
      && DAYS.every((day) => Array.isArray(value[day]) && value[day].every((task) => (
        isPlainObject(task)
        && typeof task.title === 'string'
        && typeof task.start === 'string'
        && typeof task.end === 'string'
        && (task.completed === undefined || typeof task.completed === 'boolean')
      )));
  }

  function isValidStroke(stroke) {
    return isPlainObject(stroke)
      && typeof stroke.id === 'string'
      && typeof stroke.color === 'string'
      && Number.isFinite(stroke.width)
      && Array.isArray(stroke.points)
      && stroke.points.every((point) => isPlainObject(point) && Number.isFinite(point.x) && Number.isFinite(point.y));
  }

  function isImageDataUrl(value) {
    return typeof value === 'string' && /^data:image\/(?:png|jpeg|webp|gif|avif);base64,/i.test(value);
  }

  function isValidNote(note) {
    if (!isPlainObject(note) || typeof note.id !== 'string' || typeof note.title !== 'string' || typeof note.body !== 'string') return false;
    if (note.textStrokes !== undefined && (!Array.isArray(note.textStrokes) || !note.textStrokes.every(isValidStroke))) return false;
    if (note.photos !== undefined) {
      if (!Array.isArray(note.photos)) return false;
      if (!note.photos.every((photo) => (
        isPlainObject(photo)
        && typeof photo.id === 'string'
        && isImageDataUrl(photo.dataUrl)
        && (photo.strokes === undefined || (Array.isArray(photo.strokes) && photo.strokes.every(isValidStroke)))
      ))) return false;
    }
    return note.photo === undefined || isImageDataUrl(note.photo);
  }

  function validateStoredValue(key, value) {
    if (typeof value !== 'string') return false;
    if (key === 'yorunge-theme') return value === 'light' || value === 'dark';
    if (key === 'weekly_tasks_week_start') return /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (key === 'pomo_active_profile') return value.length > 0;
    if (key === 'pomo_alarm_volume') return Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 1;

    const parsed = parseJsonValue(value);
    if (key === 'weekly_tasks') return isTaskWeek(parsed);
    if (key === 'weekly_tasks_history') {
      return Array.isArray(parsed) && parsed.every((entry) => isPlainObject(entry)
        && /^\d{4}-\d{2}-\d{2}$/.test(entry.weekStart) && isTaskWeek(entry.tasks));
    }
    if (key === 'weekly_task_templates') {
      return Array.isArray(parsed) && parsed.every((entry) => isPlainObject(entry)
        && typeof entry.id === 'string' && typeof entry.name === 'string' && isTaskWeek(entry.tasks));
    }
    if (key === 'weekly_subject_goals') {
      return isPlainObject(parsed) && Object.values(parsed).every((goal) => Number.isFinite(goal) && goal >= 0 && goal <= 40);
    }
    if (key === 'weekly_hidden_subject_goals') {
      return Array.isArray(parsed) && parsed.every((subject) => typeof subject === 'string');
    }
    if (key === 'weekly_progress_preferences') {
      const progressItems = ['plannedStudy', 'completedStudy', 'focusedTime', 'focusedDays', 'focusRatio', 'subjectGoals'];
      return isPlainObject(parsed)
        && typeof parsed.collapsed === 'boolean'
        && isPlainObject(parsed.visible)
        && Object.entries(parsed.visible).every(([item, visible]) => progressItems.includes(item) && typeof visible === 'boolean');
    }
    if (key === 'pomo_profiles') return isPlainObject(parsed);
    if (key === 'pomo_history') return Array.isArray(parsed) && parsed.every(isPlainObject);
    if (key === 'pomo_weekly_focus_v1') {
      return isPlainObject(parsed) && Object.entries(parsed).every(([weekStart, summary]) => (
        /^\d{4}-\d{2}-\d{2}$/.test(weekStart)
        && isPlainObject(summary)
        && Number.isFinite(summary.minutes) && summary.minutes >= 0
        && Array.isArray(summary.dates)
        && summary.dates.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
      ));
    }
    if (key === 'yorunge_galaxy_v1') {
      const planetIds = ['moon', 'mars', 'europa', 'titan', 'kepler', 'proxima', 'trappist', 'lyra', 'nova'];
      return isPlainObject(parsed)
        && parsed.version === 1
        && Number.isSafeInteger(parsed.points) && parsed.points >= 0
        && Number.isSafeInteger(parsed.focusMinutes) && parsed.focusMinutes >= 0
        && Number.isSafeInteger(parsed.completedPomodoros) && parsed.completedPomodoros >= 0
        && Number.isSafeInteger(parsed.currentStreak) && parsed.currentStreak >= 0
        && Number.isSafeInteger(parsed.bestStreak) && parsed.bestStreak >= parsed.currentStreak
        && (parsed.lastFocusDate === null || /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastFocusDate))
        && Array.isArray(parsed.unlockedPlanets)
        && parsed.unlockedPlanets.includes('moon')
        && parsed.unlockedPlanets.every((id) => planetIds.includes(id))
        && isPlainObject(parsed.research)
        && Object.entries(parsed.research).every(([id, value]) => (
          planetIds.includes(id) && Number.isSafeInteger(value) && value >= 0 && value <= 3
        ))
        && Array.isArray(parsed.rewardedSessions)
        && parsed.rewardedSessions.every((id) => typeof id === 'string');
    }
    if (key === 'pomo_timer_state_v1') {
      return isPlainObject(parsed)
        && typeof parsed.profile === 'string'
        && ['work', 'short', 'long'].includes(parsed.mode)
        && Number.isFinite(parsed.remainingSeconds)
        && typeof parsed.isRunning === 'boolean'
        && Number.isFinite(parsed.elapsedSeconds);
    }
    return false;
  }

  function openNotesDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ders-asist-notes', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('notes')) {
          request.result.createObjectStore('notes', { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Not veritabanı açılamadı.'));
    });
  }

  async function getNotes() {
    const database = await openNotesDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction('notes', 'readonly').objectStore('notes').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Notlar yedeklenemedi.'));
      });
    } finally {
      database.close();
    }
  }

  async function replaceNotes(notes) {
    const database = await openNotesDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('notes', 'readwrite');
        const store = transaction.objectStore('notes');
        store.clear();
        notes.forEach((note) => store.put(note));
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Notlar geri yüklenemedi.'));
        transaction.onabort = () => reject(transaction.error || new Error('Not geri yükleme işlemi iptal edildi.'));
      });
    } finally {
      database.close();
    }
  }

  async function exportBackup() {
    const localStorageData = {};
    STORAGE_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) localStorageData[key] = value;
    });
    const backup = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      createdAt: new Date().toISOString(),
      localStorage: localStorageData,
      notes: await getNotes()
    };
    const fileName = `yorunge-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json'
    });

    if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      const file = new File([blob], fileName, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Yörünge yedek dosyası',
            text: 'Yörünge verilerimi yeni cihaza aktar.',
            files: [file]
          });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    alert('Yedek dosyası kaydedildi. Dosya telefonunun İndirilenler veya Dosyalar bölümünde bulunur. API anahtarı güvenlik için yedeğe dahil edilmedi.');
  }

  function validateBackup(backup) {
    if (!isPlainObject(backup) || backup.format !== BACKUP_FORMAT || backup.version !== BACKUP_VERSION) {
      throw new Error('Bu dosya desteklenen bir Yörünge yedeği değil.');
    }
    if (!isPlainObject(backup.localStorage) || !Array.isArray(backup.notes) || !backup.notes.every(isValidNote)) {
      throw new Error('Yedek dosyasının içeriği geçersiz veya eksik.');
    }
    Object.entries(backup.localStorage).forEach(([key, value]) => {
      if (!STORAGE_KEYS.includes(key) || !validateStoredValue(key, value)) {
        throw new Error(`Yedek dosyasındaki “${key}” verisi doğrulanamadı.`);
      }
    });
    return backup;
  }

  function restoreLocalStorage(values) {
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value));
  }

  async function restoreBackup(file) {
    const backup = validateBackup(parseJsonValue(await file.text()));
    if (!window.confirm('Bu işlem mevcut program, not ve Pomodoro verilerinin yerini yedekteki verilerle değiştirecek. Önce mevcut verilerini yedeklediğinden emin misin?')) return;

    const previousStorage = {};
    STORAGE_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) previousStorage[key] = value;
    });
    const previousNotes = await getNotes();

    try {
      await replaceNotes(backup.notes);
      restoreLocalStorage(backup.localStorage);
      if (window.yorungeSync) {
        await window.yorungeSync.ready;
        if (window.yorungeSync.isConnected() && !(await window.yorungeSync.saveNow())) {
          throw new Error('Başka bir cihazda değişiklik yapıldı; yedek ortak veriye gönderilmedi.');
        }
      }
    } catch (error) {
      try {
        await replaceNotes(previousNotes);
        restoreLocalStorage(previousStorage);
      } catch (rollbackError) {
        console.error('Yedek geri yükleme geri alınamadı:', rollbackError);
        throw new Error(`Geri yükleme başarısız oldu ve geri alma da tamamlanamadı: ${error.message}`);
      }
      throw error;
    }

    alert('Yedek başarıyla yüklendi. Sayfa yeni verilerle açılacak.');
    window.location.reload();
  }

  const ONBOARDING_KEY = 'yorunge_onboarding_v1';
  const ONBOARDING_STEPS = [
    {
      icon: '🌌',
      eyebrow: 'Yörüngeye hoş geldin',
      title: 'Çalışma alanın tek yerde',
      text: 'Haftalık program, ders notları, Pomodoro ve galaksi; her şey kendi çalışma düzenini oluşturmak için hazır.',
      accent: 'Haftanı planla, odaklan ve ilerlemeni gör'
    },
    {
      icon: '📅',
      eyebrow: 'Haftalık program',
      title: 'Çalışmanı saate ve güne göre yerleştir',
      text: 'Etkinlik ekle, zamanını ayarla ve tamamladıkça haftalık ilerlemeyi canlı olarak takip et.',
      accent: 'Dokunarak saat ayarla · Günleri sağa kaydır'
    },
    {
      icon: '📝',
      eyebrow: 'Ders notları',
      title: 'Notlarını ve çizimlerini sakla',
      text: 'Fotoğraf ekle, çiz, renklendir ve önemli bilgileri derslerine göre düzenle.',
      accent: 'Notlarınızın üzerinde kalıcı çalışmalar yapabilirsin'
    },
    {
      icon: '⏱️',
      eyebrow: 'Odak oturumları',
      title: 'Pomodoro ile odaklan',
      text: 'Çalışma ve mola sürelerini başlat; tamamlanan odak oturumları otomatik olarak galaksi ilerlemene eklenir.',
      accent: 'Her odak dakikası yıldız tozuna dönüşür'
    },
    {
      icon: '🪐',
      eyebrow: 'Yörünge Galaksisi',
      title: 'Gezegenleri keşfet',
      text: 'Kazanılan yıldız tozuyla gezegen aç, onları sürükleyerek incele ve araştırma seviyelerini yükselt.',
      accent: 'Odaklanmanın görünür, canlı bir ödülü'
    }
  ];

  function openOnboarding(force = false) {
    if (!force && localStorage.getItem(ONBOARDING_KEY) === 'completed') return;
    if (document.getElementById('yorungeOnboarding')) return;

    const style = document.createElement('style');
    style.id = 'yorunge-onboarding-style';
    style.textContent = `
      .yorunge-onboarding-backdrop { position: fixed; z-index: 100002; inset: 0; display: grid; place-items: center; padding: 18px; background: rgba(2,6,23,.76); backdrop-filter: blur(10px); }
      .yorunge-onboarding-card { position: relative; width: min(520px,100%); overflow: hidden; border: 1px solid rgba(129,140,248,.30); border-radius: 24px; background: radial-gradient(circle at 82% 10%,rgba(99,102,241,.20),transparent 28%),linear-gradient(145deg,#111827,#0f172a 72%,#111827); color:#e2e8f0; box-shadow:0 28px 80px rgba(2,6,23,.58); }
      .yorunge-tour-close { position:absolute; z-index:2; top:14px; right:14px; width:36px; height:36px; border:1px solid rgba(148,163,184,.22); border-radius:10px; background:rgba(15,23,42,.72); color:#cbd5e1; cursor:pointer; }
      .yorunge-tour-content { min-height:330px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:42px 34px 28px; text-align:center; }
      .yorunge-tour-icon { display:grid; width:112px; height:112px; place-items:center; margin-bottom:22px; border:1px solid rgba(165,180,252,.25); border-radius:50%; background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.18),rgba(99,102,241,.14) 48%,rgba(15,23,42,.22) 70%); box-shadow:0 0 38px rgba(99,102,241,.18),inset -12px -12px 24px rgba(2,6,23,.28); font-size:54px; animation:yorungeTourFloat 4s ease-in-out infinite; }
      .yorunge-tour-eyebrow { margin:0 0 7px; color:#a5b4fc; font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; }
      .yorunge-tour-title { margin:0; color:#f8fafc; font-size:clamp(23px,6vw,31px); letter-spacing:-.035em; }
      .yorunge-tour-text { max-width:430px; margin:12px 0 0; color:#aab8cf; font-size:14px; line-height:1.65; }
      .yorunge-tour-accent { margin-top:16px; padding:8px 12px; border:1px solid rgba(129,140,248,.18); border-radius:999px; background:rgba(99,102,241,.10); color:#c7d2fe; font-size:11px; font-weight:800; }
      .yorunge-tour-footer { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 18px 18px; border-top:1px solid rgba(148,163,184,.12); }
      .yorunge-tour-dots { display:flex; gap:6px; }
      .yorunge-tour-dot { width:7px; height:7px; border:0; border-radius:999px; background:rgba(148,163,184,.28); transition:.2s ease; }
      .yorunge-tour-dot.active { width:22px; background:#818cf8; }
      .yorunge-tour-actions { display:flex; gap:8px; }
      .yorunge-tour-actions button { min-height:40px; padding:9px 14px; border:1px solid rgba(148,163,184,.20); border-radius:11px; background:rgba(148,163,184,.09); color:#cbd5e1; font:800 12px 'Segoe UI',sans-serif; cursor:pointer; }
      .yorunge-tour-actions .primary { border-color:transparent; background:linear-gradient(135deg,#6366f1,#4338ca); color:white; }
      @keyframes yorungeTourFloat { 0%,100% { transform:translateY(0) rotate(-2deg); } 50% { transform:translateY(-7px) rotate(2deg); } }
      @media (max-width:460px) { .yorunge-onboarding-backdrop { align-items:end; padding:10px; } .yorunge-onboarding-card { border-radius:20px; } .yorunge-tour-content { min-height:310px; padding:38px 20px 24px; } .yorunge-tour-icon { width:96px;height:96px;font-size:46px; } .yorunge-tour-footer { padding:12px 12px 14px; } .yorunge-tour-actions button { padding:9px 11px; } }
      @media (prefers-reduced-motion:reduce) { .yorunge-tour-icon { animation:none; } }
    `;
    document.head.appendChild(style);

    const backdrop = document.createElement('div');
    backdrop.id = 'yorungeOnboarding';
    backdrop.className = 'yorunge-onboarding-backdrop';
    backdrop.innerHTML = `
      <section class="yorunge-onboarding-card" role="dialog" aria-modal="true" aria-labelledby="yorungeTourTitle">
        <button type="button" class="yorunge-tour-close" aria-label="Tanıtımı kapat">×</button>
        <div class="yorunge-tour-content">
          <div class="yorunge-tour-icon" aria-hidden="true"></div>
          <p class="yorunge-tour-eyebrow"></p>
          <h2 class="yorunge-tour-title" id="yorungeTourTitle"></h2>
          <p class="yorunge-tour-text"></p>
          <div class="yorunge-tour-accent"></div>
        </div>
        <footer class="yorunge-tour-footer">
          <div class="yorunge-tour-dots" aria-label="Tur ilerlemesi"></div>
          <div class="yorunge-tour-actions">
            <button type="button" class="yorunge-tour-back">Geri</button>
            <button type="button" class="yorunge-tour-next primary">İleri</button>
          </div>
        </footer>
      </section>
    `;
    document.body.appendChild(backdrop);

    let stepIndex = 0;
    const card = backdrop.querySelector('.yorunge-onboarding-card');
    const icon = card.querySelector('.yorunge-tour-icon');
    const eyebrow = card.querySelector('.yorunge-tour-eyebrow');
    const title = card.querySelector('.yorunge-tour-title');
    const text = card.querySelector('.yorunge-tour-text');
    const accent = card.querySelector('.yorunge-tour-accent');
    const dots = card.querySelector('.yorunge-tour-dots');
    const back = card.querySelector('.yorunge-tour-back');
    const next = card.querySelector('.yorunge-tour-next');

    ONBOARDING_STEPS.forEach((_, index) => {
      const dot = document.createElement('span');
      dot.className = 'yorunge-tour-dot';
      dot.setAttribute('aria-hidden', 'true');
      dots.appendChild(dot);
    });

    function complete() {
      localStorage.setItem(ONBOARDING_KEY, 'completed');
      backdrop.remove();
      style.remove();
    }

    function render() {
      const step = ONBOARDING_STEPS[stepIndex];
      icon.textContent = step.icon;
      eyebrow.textContent = step.eyebrow;
      title.textContent = step.title;
      text.textContent = step.text;
      accent.textContent = step.accent;
      dots.querySelectorAll('.yorunge-tour-dot').forEach((dot, index) => dot.classList.toggle('active', index === stepIndex));
      back.hidden = stepIndex === 0;
      next.textContent = stepIndex === ONBOARDING_STEPS.length - 1 ? 'Başla' : 'İleri';
    }

    backdrop.querySelector('.yorunge-tour-close').addEventListener('click', complete);
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) complete();
    });
    back.addEventListener('click', () => {
      if (stepIndex > 0) stepIndex -= 1;
      render();
    });
    next.addEventListener('click', () => {
      if (stepIndex < ONBOARDING_STEPS.length - 1) {
        stepIndex += 1;
        render();
      } else {
        complete();
      }
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') complete();
      if (event.key === 'ArrowRight') next.click();
      if (event.key === 'ArrowLeft' && !back.hidden) back.click();
    });
    render();
    next.focus();
  }

  tourButton.addEventListener('click', () => {
    closeToolsPanel();
    openOnboarding(true);
  });

  window.addEventListener('load', () => {
    window.setTimeout(() => openOnboarding(false), 350);
  });

  exportButton.addEventListener('click', () => {
    closeToolsPanel();
    exportBackup().catch((error) => {
      console.error('Yedek oluşturulamadı:', error);
      alert(`Yedek oluşturulamadı: ${error.message}`);
    });
  });
  copyBackupButton.addEventListener('click', async () => {
    closeToolsPanel();
    try {
      const localStorageData = {};
      STORAGE_KEYS.forEach((key) => {
        const value = localStorage.getItem(key);
        if (value !== null) localStorageData[key] = value;
      });
      const backup = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        createdAt: new Date().toISOString(),
        localStorage: localStorageData,
        notes: await getNotes()
      };
      const text = JSON.stringify(backup, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      alert('Yedek metni panoya kopyalandı. Bir Dosya uygulamasına veya not uygulamasına yapıştırıp .json adıyla kaydedebilirsin.');
    } catch (error) {
      console.error('Yedek metni kopyalanamadı:', error);
      alert(`Yedek metni kopyalanamadı: ${error.message}`);
    }
  });
  importButton.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    closeToolsPanel();
    restoreBackup(file).catch((error) => {
      console.error('Yedek yüklenemedi:', error);
      alert(`Yedek yüklenemedi: ${error.message}`);
    }).finally(() => {
      fileInput.value = '';
    });
  });
})();
