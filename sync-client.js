(() => {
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
  const TOKEN_KEY = 'yorunge_sync_token_v1';
  const DEVICE_KEY = 'yorunge_device_id_v1';
  const ACCOUNT_KEY = 'yorunge_account_v1';
  const NOTES_DB = 'ders-asist-notes';
  const NOTES_STORE = 'notes';
  const isGitHubPages = location.hostname.endsWith('.github.io');
  const isLocalFile = location.protocol === 'file:';
  let revision = 0;
  let dirty = false;
  let changeVersion = 0;
  let applyingRemote = false;
  let connected = false;
  let saveInFlight = null;
  let syncTimer = null;
  let pollTimer = null;
  let statusElement = null;
  let statusMessage = null;
  let conflictActions = null;
  let accessToken = localStorage.getItem(TOKEN_KEY) || '';
  let deviceId = localStorage.getItem(DEVICE_KEY) || '';

  function createStatus() {
    if (statusElement || isGitHubPages || isLocalFile) return;
    const style = document.createElement('style');
    style.textContent = `
      .yorunge-sync-status { position: fixed; z-index: 10000; right: 12px; bottom: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; max-width: calc(100vw - 24px); padding: 9px 12px; border: 1px solid rgba(148,163,184,.3); border-radius: 12px; background: rgba(15,23,42,.94); color: #e2e8f0; box-shadow: 0 8px 26px rgba(2,6,23,.22); font: 12px/1.35 'Segoe UI', sans-serif; }
      .yorunge-sync-status button { padding: 5px 8px; border: 1px solid rgba(148,163,184,.36); border-radius: 7px; background: rgba(148,163,184,.12); color: inherit; font: inherit; cursor: pointer; }
      .yorunge-sync-status[data-state="ok"] { border-color: rgba(34,197,94,.42); }
      .yorunge-sync-status[data-state="error"], .yorunge-sync-status[data-state="conflict"] { border-color: rgba(248,113,113,.65); }
    `;
    document.head.appendChild(style);
    statusElement = document.createElement('aside');
    statusElement.className = 'yorunge-sync-status';
    statusElement.setAttribute('role', 'status');
    statusMessage = document.createElement('span');
    conflictActions = document.createElement('span');
    conflictActions.hidden = true;
    statusElement.append(statusMessage, conflictActions);
    document.body.appendChild(statusElement);
  }

  function setStatus(message, state = 'idle') {
    if (!statusElement) return;
    statusMessage.textContent = message;
    statusElement.dataset.state = state;
  }

  function ensureDeviceIdentity() {
    if (!deviceId) {
      deviceId = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(16)}-${crypto.getRandomValues(new Uint32Array(4)).join('-')}`;
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
    return deviceId;
  }

  function showAuthModal() {
    ensureDeviceIdentity();
    return new Promise((resolve, reject) => {
      const style = document.createElement('style');
      style.id = 'yorunge-auth-modal-style';
      style.textContent = `
        .yorunge-auth-backdrop { position: fixed; z-index: 100001; inset: 0; display: grid; place-items: center; padding: 18px; background: rgba(2,6,23,.72); backdrop-filter: blur(8px); }
        .yorunge-auth-card { width: min(390px,100%); padding: 22px; border: 1px solid rgba(148,163,184,.28); border-radius: 18px; background: #0f172a; color: #e2e8f0; box-shadow: 0 24px 70px rgba(2,6,23,.48); font: 14px/1.45 'Segoe UI',sans-serif; }
        .yorunge-auth-card h2 { margin: 0 0 7px; color:#f8fafc; font-size:20px; }
        .yorunge-auth-card p { margin:0 0 16px; color:#94a3b8; font-size:12px; }
        .yorunge-auth-tabs { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:14px; }
        .yorunge-auth-tabs button,.yorunge-auth-card button { min-height:40px; border:1px solid rgba(148,163,184,.24); border-radius:10px; background:rgba(148,163,184,.1); color:#cbd5e1; font:700 13px 'Segoe UI',sans-serif; cursor:pointer; }
        .yorunge-auth-tabs button.active { border-color:rgba(129,140,248,.55); background:rgba(99,102,241,.24); color:#e0e7ff; }
        .yorunge-auth-card label { display:block; margin:10px 0 5px; color:#cbd5e1; font-size:12px; font-weight:700; }
        .yorunge-auth-card input { width:100%; height:42px; padding:0 12px; border:1px solid rgba(148,163,184,.24); border-radius:10px; outline:none; background:rgba(15,23,42,.72); color:#f8fafc; }
        .yorunge-auth-card input:focus { border-color:#818cf8; box-shadow:0 0 0 3px rgba(129,140,248,.12); }
        .yorunge-auth-submit { width:100%; margin-top:16px; background:linear-gradient(135deg,#6366f1,#4338ca)!important; color:white!important; }
        .yorunge-auth-error { min-height:18px; margin:10px 0 0!important; color:#fca5a5!important; }
        .yorunge-auth-pending { display:none; margin-top:14px; padding:12px; border:1px solid rgba(251,191,36,.28); border-radius:10px; background:rgba(251,191,36,.08); color:#fde68a; text-align:center; }
      `;
      document.head.appendChild(style);

      const backdrop = document.createElement('div');
      backdrop.className = 'yorunge-auth-backdrop';
      backdrop.innerHTML = `
        <form class="yorunge-auth-card" novalidate>
          <h2>Yörünge hesabı</h2>
          <p>Verilerinizi cihazlar arasında senkronize etmek için giriş yapın.</p>
          <div class="yorunge-auth-tabs">
            <button type="button" data-auth-mode="login" class="active">Giriş yap</button>
            <button type="button" data-auth-mode="register">Hesap aç</button>
          </div>
          <label for="yorungeUsername">Kullanıcı adı</label>
          <input id="yorungeUsername" name="username" autocomplete="username" maxlength="32" required>
          <label for="yorungePassword">Şifre</label>
          <input id="yorungePassword" name="password" type="password" autocomplete="current-password" minlength="6" maxlength="128" required>
          <p class="yorunge-auth-error" role="alert"></p>
          <button class="yorunge-auth-submit" type="submit">Giriş yap</button>
          <div class="yorunge-auth-pending">Bu cihaz onay bekliyor.<br>Bilgisayarda veya tanıdık cihazda onaylayın.</div>
        </form>
      `;
      document.body.appendChild(backdrop);

      let mode = 'login';
      const card = backdrop.querySelector('.yorunge-auth-card');
      const username = card.querySelector('#yorungeUsername');
      const password = card.querySelector('#yorungePassword');
      const error = card.querySelector('.yorunge-auth-error');
      const submit = card.querySelector('.yorunge-auth-submit');
      const pending = card.querySelector('.yorunge-auth-pending');

      card.querySelectorAll('[data-auth-mode]').forEach((tab) => {
        tab.addEventListener('click', () => {
          mode = tab.dataset.authMode;
          card.querySelectorAll('[data-auth-mode]').forEach((item) => item.classList.toggle('active', item === tab));
          submit.textContent = mode === 'register' ? 'Hesap aç' : 'Giriş yap';
          password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
          error.textContent = '';
          pending.style.display = 'none';
        });
      });

      card.addEventListener('submit', async (event) => {
        event.preventDefault();
        error.textContent = '';
        submit.disabled = true;
        submit.textContent = mode === 'register' ? 'Hesap açılıyor…' : 'Giriş yapılıyor…';
        const deviceName = /Android/i.test(navigator.userAgent) ? 'Android cihaz' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone/iPad' : 'Bilgisayar';
        try {
          const response = await request(mode === 'register' ? '/api/auth/register' : '/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({
              username: username.value,
              password: password.value,
              deviceId,
              deviceName
            })
          });
          accessToken = response.token;
          localStorage.setItem(TOKEN_KEY, accessToken);
          localStorage.setItem(ACCOUNT_KEY, response.username);
          if (response.deviceApproved) {
            backdrop.remove();
            style.remove();
            resolve(response);
          } else {
            submit.hidden = true;
            pending.style.display = 'block';
            const pendingTimer = setInterval(async () => {
              try {
                const status = await request('/api/auth/status');
                if (status.deviceApproved) {
                  clearInterval(pendingTimer);
                  backdrop.remove();
                  style.remove();
                  resolve({ token: accessToken, username: status.username, deviceApproved: true });
                }
              } catch (pollError) {
                error.textContent = pollError.message;
              }
            }, 2000);
          }
        } catch (authError) {
          error.textContent = authError.message;
          submit.disabled = false;
          submit.textContent = mode === 'register' ? 'Hesap aç' : 'Giriş yap';
        }
      });
      username.focus();
    });
  }

  function readLocalData() {
    const localStorageData = {};
    STORAGE_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) localStorageData[key] = value;
    });
    return getNotes().then((notes) => ({ localStorage: localStorageData, notes }));
  }

  function getNotes() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(NOTES_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(NOTES_STORE)) {
          request.result.createObjectStore(NOTES_STORE, { keyPath: 'id' });
        }
      };
      request.onerror = () => reject(request.error || new Error('Not veritabanı açılamadı.'));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(NOTES_STORE, 'readonly');
        const read = transaction.objectStore(NOTES_STORE).getAll();
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error || new Error('Notlar okunamadı.'));
        transaction.oncomplete = () => database.close();
        transaction.onerror = () => {
          database.close();
          reject(transaction.error || new Error('Notlar okunamadı.'));
        };
      };
    });
  }

  function replaceNotes(notes) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(NOTES_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(NOTES_STORE)) {
          request.result.createObjectStore(NOTES_STORE, { keyPath: 'id' });
        }
      };
      request.onerror = () => reject(request.error || new Error('Not veritabanı açılamadı.'));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(NOTES_STORE, 'readwrite');
        const store = transaction.objectStore(NOTES_STORE);
        store.clear();
        notes.forEach((note) => store.put(note));
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => {
          database.close();
          reject(transaction.error || new Error('Notlar güncellenemedi.'));
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error('Not güncellemesi iptal edildi.'));
        };
      };
    });
  }

  async function applyRemoteData(data) {
    if (!data || !data.localStorage || typeof data.localStorage !== 'object' || !Array.isArray(data.notes)) {
      throw new Error('Sunucudaki eşitleme verisinin biçimi geçersiz.');
    }
    applyingRemote = true;
    try {
      STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
      Object.entries(data.localStorage).forEach(([key, value]) => {
        if (STORAGE_KEYS.includes(key) && typeof value === 'string') localStorage.setItem(key, value);
      });
      await replaceNotes(data.notes);
      dirty = false;
    } finally {
      applyingRemote = false;
    }
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    if (options.body) headers.set('Content-Type', 'application/json');
    const response = await fetch(path, { ...options, headers, cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || `Sunucu hatası (${response.status}).`);
      error.status = response.status;
      error.revision = result.revision;
      throw error;
    }
    return result;
  }

  async function authorize() {
    ensureDeviceIdentity();
    if (accessToken) {
      try {
        const status = await request('/api/auth/status');
        if (!status.deviceApproved) throw new Error('Bu cihazın hesabı henüz onaylanmadı.');
        await request('/api/sync');
        return status;
      } catch (error) {
        if (error.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          accessToken = '';
        } else if (error.status !== 401) {
          throw error;
        }
      }
    }
    const authorized = await showAuthModal();
    if (!authorized.deviceApproved) throw new Error('Bu cihaz hesabı onaylamadı.');
    return authorized;
  }

  function markDirty() {
    if (applyingRemote || !connected) return;
    dirty = true;
    changeVersion += 1;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      saveNow().catch((error) => {
        console.error('Yörünge eşitlemesi başarısız:', error);
        setStatus(`Eşitleme yapılamadı: ${error.message}`, 'error');
      });
    }, 1200);
    setStatus('Değişiklikler eşitleniyor…');
  }

  function showConflict() {
    setStatus('Başka cihazda da değişiklik var. Hangisini kullanacağını seç.', 'conflict');
    conflictActions.hidden = false;
    conflictActions.replaceChildren();

    const useServer = document.createElement('button');
    useServer.type = 'button';
    useServer.textContent = 'Sunucudakini yükle';
    useServer.addEventListener('click', async () => {
      try {
        const latest = await request('/api/sync');
        await applyRemoteData(latest.data);
        revision = latest.revision;
        location.reload();
      } catch (error) {
        setStatus(`Sunucu verisi alınamadı: ${error.message}`, 'error');
      }
    });

    const useThisDevice = document.createElement('button');
    useThisDevice.type = 'button';
    useThisDevice.textContent = 'Bu cihazı kullan';
    useThisDevice.addEventListener('click', async () => {
      if (!window.confirm('Bu cihazdaki veriler ortak verilerin yerini alacak. Devam etmeden önce yedek aldığından emin misin?')) return;
      try {
        const saved = await saveNow(true);
        if (!saved) setStatus('Eşitleme çakışması çözülemedi; tekrar dene.', 'conflict');
      } catch (error) {
        setStatus(`Bu cihazdaki veriler gönderilemedi: ${error.message}`, 'error');
      }
    });
    conflictActions.append(useServer, useThisDevice);
  }

  async function performSave(force = false) {
    if (!connected) throw new Error('Tablet sunucusuna bağlantı yok.');
    const savedVersion = changeVersion;
    const data = await readLocalData();
    let result;
    try {
      result = await request('/api/sync', {
        method: 'PUT',
        body: JSON.stringify({ revision, force, data })
      });
    } catch (error) {
      if (error.status === 409) {
        showConflict();
        return false;
      }
      throw error;
    }
    revision = result.revision;
    dirty = changeVersion !== savedVersion;
    conflictActions.hidden = true;
    if (dirty) {
      setStatus('Değişiklikler eşitleniyor…');
      syncTimer = setTimeout(() => {
        saveNow().catch((error) => {
          console.error('Yörünge eşitlemesi başarısız:', error);
          setStatus(`Eşitleme yapılamadı: ${error.message}`, 'error');
        });
      }, 100);
    } else {
      setStatus('✓ Eşitlendi', 'ok');
    }
    return true;
  }

  function saveNow(force = false) {
    clearTimeout(syncTimer);
    if (!dirty) {
      dirty = true;
      changeVersion += 1;
    }
    if (saveInFlight) {
      return saveInFlight.then((saved) => {
        if (saved === false) return false;
        return dirty ? saveNow(force) : true;
      });
    }
    saveInFlight = performSave(force).finally(() => {
      saveInFlight = null;
    });
    return saveInFlight;
  }

  async function initialize() {
    if (isGitHubPages || isLocalFile) return;
    if (document.readyState === 'loading') {
      await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    }
    createStatus();
    setStatus('Tablet sunucusu aranıyor…');
    let health;
    try {
      const response = await fetch('/api/status', { cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 404
        ? 'Bu adres eşitleme sunucusu değil.'
        : `Sunucu hatası (${response.status}).`);
      health = await response.json();
    } catch (error) {
      connected = false;
      setStatus(`Eşitleme sunucusuna ulaşılamıyor. ${error.message}`, 'error');
      return;
    }
    if (health.service !== 'yorunge-local-sync' || health.version !== 1) {
      setStatus('Bu adres desteklenen Yörünge eşitleme sunucusu değil.', 'error');
      return;
    }

    let remote;
    try {
      await authorize();
      remote = await request('/api/sync');
    } catch (error) {
      setStatus(`Eşitleme başlatılamadı: ${error.message}`, 'error');
      return;
    }
    connected = true;
    if (remote.revision === 0) {
      try {
        await saveNow();
      } catch (error) {
        connected = false;
        setStatus(`İlk eşitleme yapılamadı: ${error.message}`, 'error');
        return;
      }
    } else {
      await applyRemoteData(remote.data);
      revision = remote.revision;
      setStatus('✓ Tablet verileri yüklendi', 'ok');
    }

    setInterval(async () => {
      if (!connected || !accessToken) return;
      try {
        const result = await request('/api/auth/pending');
        if (!result.pendingDevices.length) {
          conflictActions.hidden = true;
          return;
        }
        setStatus('Yeni cihaz hesabınıza giriş istiyor.', 'conflict');
        conflictActions.hidden = false;
        conflictActions.replaceChildren();
        result.pendingDevices.forEach((device) => {
          const approve = document.createElement('button');
          approve.type = 'button';
          approve.textContent = `Onayla: ${device.name}`;
          approve.addEventListener('click', async () => {
            await request('/api/auth/approve', {
              method: 'POST',
              body: JSON.stringify({ deviceId: device.id })
            });
            setStatus('Yeni cihaz onaylandı.', 'ok');
            conflictActions.hidden = true;
          });
          const reject = document.createElement('button');
          reject.type = 'button';
          reject.textContent = 'Reddet';
          reject.addEventListener('click', async () => {
            await request('/api/auth/reject', {
              method: 'POST',
              body: JSON.stringify({ deviceId: device.id })
            });
            setStatus('Cihaz giriş isteği reddedildi.', 'idle');
            conflictActions.hidden = true;
          });
          conflictActions.append(approve, reject);
        });
      } catch (error) {
        if (error.status !== 401) console.error('Cihaz onayı denetlenemedi:', error);
      }
    }, 5000);

    pollTimer = setInterval(async () => {
      if (!connected || saveInFlight) return;
      try {
        const latest = await request('/api/sync');
        if (latest.revision === revision) return;
        if (dirty) {
          showConflict();
          return;
        }
        await applyRemoteData(latest.data);
        revision = latest.revision;
        location.reload();
      } catch (error) {
        console.error('Yörünge sunucusu denetlenemedi:', error);
        setStatus(`Tablet bağlantısı kesildi: ${error.message}`, 'error');
      }
    }, 10000);
  }

  const originalSetItem = Storage.prototype.setItem;
  const originalRemoveItem = Storage.prototype.removeItem;
  const originalClear = Storage.prototype.clear;
  Storage.prototype.setItem = function (key, value) {
    originalSetItem.call(this, key, value);
    if (this === localStorage && STORAGE_KEYS.includes(String(key))) markDirty();
  };
  Storage.prototype.removeItem = function (key) {
    originalRemoveItem.call(this, key);
    if (this === localStorage && STORAGE_KEYS.includes(String(key))) markDirty();
  };
  Storage.prototype.clear = function () {
    originalClear.call(this);
    if (this === localStorage) markDirty();
  };

  window.yorungeSync = {
    ready: initialize().catch((error) => {
      console.error('Yörünge eşitlemesi başlatılamadı:', error);
      setStatus(`Eşitleme başlatılamadı: ${error.message}`, 'error');
    }),
    markDirty,
    saveNow,
    isConnected: () => connected
  };
})();
