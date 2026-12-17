(() => {
  const STORAGE_KEY = 'yorunge_galaxy_v1';
  const SESSIONS_PER_LEVEL = 5;
  const MAX_RESEARCH_LEVEL = 3;
  const PLANETS = [
    { id: 'moon', name: 'Ay', icon: '🌙', color: '#c4b5fd', unlockCost: 0, requiredLevel: 1, orbitRatio: 0.2, orbitPeriod: 18, eccentricity: 0.05, inclination: -8, phase: 0.55, title: 'Ay jeolojisi', description: 'Ay yüzeyindeki kraterleri ve kayaçları incele.' },
    { id: 'mars', name: 'Mars', icon: '🔴', color: '#fb7185', unlockCost: 900, requiredLevel: 2, orbitRatio: 0.36, orbitPeriod: 31, eccentricity: 0.09, inclination: 7, phase: 2.1, title: 'Mars’ta su izleri', description: 'Kızıl gezegenin geçmişindeki su izlerini araştır.' },
    { id: 'europa', name: 'Europa', icon: '🧊', color: '#67e8f9', unlockCost: 2600, requiredLevel: 3, orbitRatio: 0.53, orbitPeriod: 47, eccentricity: 0.07, inclination: -13, phase: 3.7, title: 'Buz altı okyanusu', description: 'Europa’nın buz kabuğunun altındaki okyanusu keşfet.' },
    { id: 'titan', name: 'Titan', icon: '🪐', color: '#fbbf24', unlockCost: 5200, requiredLevel: 4, orbitRatio: 0.7, orbitPeriod: 68, eccentricity: 0.12, inclination: 11, phase: 5.2, title: 'Titan atmosferi', description: 'Satürn’ün uydusundaki yoğun atmosferi çözümle.' },
    { id: 'kepler', name: 'Kepler-186f', icon: '🌍', color: '#4ade80', unlockCost: 9500, requiredLevel: 5, orbitRatio: 0.86, orbitPeriod: 96, eccentricity: 0.16, inclination: -17, phase: 0.2, title: 'Yeni yaşam olasılıkları', description: 'Uzak bir yıldızın yaşanabilir bölgesini araştır.' },
    { id: 'proxima', name: 'Proxima b', icon: '🟠', color: '#fdba74', unlockCost: 18000, requiredLevel: 8, orbitRatio: 0.92, orbitPeriod: 132, eccentricity: 0.18, inclination: 14, phase: 1.3, title: 'Kırmızı cüve çevresi', description: 'En yakın komşu yıldızın gezegenlerini incele.' },
    { id: 'trappist', name: 'TRAPPIST-1e', icon: '🪨', color: '#a78bfa', unlockCost: 32000, requiredLevel: 12, orbitRatio: 0.96, orbitPeriod: 176, eccentricity: 0.11, inclination: -19, phase: 4.1, title: 'Yedi gezegenli sistem', description: 'Yakın geçmişe ışık tutan kaya gezegenleri araştır.' },
    { id: 'lyra', name: 'Lyra Prime', icon: '💎', color: '#38bdf8', unlockCost: 52000, requiredLevel: 18, orbitRatio: 1.0, orbitPeriod: 225, eccentricity: 0.14, inclination: 9, phase: 2.8, title: 'Kutup kristalleri', description: 'Lyra yıldızının kristal gezegenlerini haritala.' },
    { id: 'nova', name: 'Nova-9', icon: '🌠', color: '#f0abfc', unlockCost: 76000, requiredLevel: 25, orbitRatio: 1.04, orbitPeriod: 280, eccentricity: 0.21, inclination: -12, phase: 5.6, title: 'Nova kalıntıları', description: 'Süpernova kalıntıları arasındaki yörüngeleri incele.' }
  ];
  const PLANET_IDS = new Set(PLANETS.map((planet) => planet.id));

  function initialState() {
    return {
      version: 1,
      points: 0,
      focusMinutes: 0,
      completedPomodoros: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastFocusDate: null,
      unlockedPlanets: ['moon'],
      research: {},
      rewardedSessions: []
    };
  }

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isDateKey(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  }

  function validateState(state) {
    if (!isPlainObject(state) || state.version !== 1
      || !Number.isSafeInteger(state.points) || state.points < 0
      || !Number.isSafeInteger(state.focusMinutes) || state.focusMinutes < 0
      || !Number.isSafeInteger(state.completedPomodoros) || state.completedPomodoros < 0
      || !Number.isSafeInteger(state.currentStreak) || state.currentStreak < 0
      || !Number.isSafeInteger(state.bestStreak) || state.bestStreak < state.currentStreak
      || (state.lastFocusDate !== null && !isDateKey(state.lastFocusDate))
      || !Array.isArray(state.unlockedPlanets)
      || !state.unlockedPlanets.includes('moon')
      || !state.unlockedPlanets.every((id) => PLANET_IDS.has(id))
      || !isPlainObject(state.research)
      || !Object.entries(state.research).every(([id, level]) => (
        PLANET_IDS.has(id) && Number.isSafeInteger(level) && level >= 0 && level <= MAX_RESEARCH_LEVEL
      ))
      || !Array.isArray(state.rewardedSessions)
      || !state.rewardedSessions.every((id) => typeof id === 'string')) {
      throw new Error('Galaksi kaydı geçersiz; verilerin korunması için üzerine yazılmadı.');
    }
    return state;
  }

  function readState(excludeSessionId = '') {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return writeState(migrateExistingProgress(excludeSessionId));
    let state;
    try {
      state = JSON.parse(saved);
    } catch (error) {
      throw new Error('Galaksi kaydı okunamadı; verilerin korunması için üzerine yazılmadı.');
    }
    return validateState(state);
  }

  function writeState(state) {
    validateState(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return state;
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function dayDifference(from, to) {
    const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
    const [toYear, toMonth, toDay] = to.split('-').map(Number);
    return Math.round((Date.UTC(toYear, toMonth - 1, toDay) - Date.UTC(fromYear, fromMonth - 1, fromDay)) / 86400000);
  }

  function migrateExistingProgress(excludeSessionId) {
    const state = initialState();
    let history;
    let archive;
    try {
      history = JSON.parse(localStorage.getItem('pomo_history') || '[]');
      archive = JSON.parse(localStorage.getItem('pomo_weekly_focus_v1') || '{}');
    } catch (error) {
      throw new Error('Mevcut Pomodoro ilerlemesi okunamadı; galaksi kaydı başlatılmadı.');
    }
    if (!Array.isArray(history) || !isPlainObject(archive)) {
      throw new Error('Mevcut Pomodoro ilerlemesinin biçimi geçersiz; galaksi kaydı başlatılmadı.');
    }

    let archivedMinutes = 0;
    const focusDates = new Set();
    Object.entries(archive).forEach(([weekStart, summary]) => {
      if (!isDateKey(weekStart) || !isPlainObject(summary)
        || !Number.isFinite(summary.minutes) || summary.minutes < 0
        || !Array.isArray(summary.dates) || !summary.dates.every(isDateKey)) {
        throw new Error('Haftalık Pomodoro özeti geçersiz; galaksi kaydı başlatılmadı.');
      }
      archivedMinutes += Math.round(summary.minutes);
      summary.dates.forEach((date) => focusDates.add(date));
    });

    let historyMinutes = 0;
    history.forEach((entry, index) => {
      if (!isPlainObject(entry) || entry.mode !== 'work') return;
      if (excludeSessionId && entry.sessionId === excludeSessionId) return;
      const minutes = Number(entry.duration);
      if (!Number.isFinite(minutes) || minutes < 1) return;
      historyMinutes += Math.round(minutes);
      state.completedPomodoros += 1;
      const sessionId = typeof entry.sessionId === 'string' && entry.sessionId
        ? entry.sessionId
        : `legacy-${index}-${String(entry.completedAt || entry.date || 'session')}`;
      state.rewardedSessions.push(sessionId);
      if (typeof entry.completedAt === 'string') {
        const completedAt = new Date(entry.completedAt);
        if (!Number.isNaN(completedAt.getTime())) focusDates.add(dateKey(completedAt));
      }
    });

    state.focusMinutes = archivedMinutes + historyMinutes;
    state.points = state.focusMinutes + (state.completedPomodoros * 2);
    state.rewardedSessions = [...new Set(state.rewardedSessions)];
    const sortedDates = [...focusDates].sort();
    if (sortedDates.length) {
      state.lastFocusDate = sortedDates[sortedDates.length - 1];
      let streak = 0;
      let previousDate = '';
      sortedDates.forEach((date) => {
        streak = previousDate && dayDifference(previousDate, date) === 1 ? streak + 1 : 1;
        state.bestStreak = Math.max(state.bestStreak, streak);
        previousDate = date;
      });
      if (dayDifference(state.lastFocusDate, dateKey(new Date())) <= 1) {
        state.currentStreak = streak;
      }
    }
    return state;
  }

  function getSnapshot() {
    const state = readState();
    const today = dateKey(new Date());
    const daysSinceFocus = state.lastFocusDate ? dayDifference(state.lastFocusDate, today) : Infinity;
    const activeStreak = daysSinceFocus <= 1 ? state.currentStreak : 0;
    const level = Math.floor(state.completedPomodoros / SESSIONS_PER_LEVEL) + 1;
    return {
      state: JSON.parse(JSON.stringify(state)),
      activeStreak,
      level,
      levelProgress: state.completedPomodoros % SESSIONS_PER_LEVEL,
      levelTarget: SESSIONS_PER_LEVEL,
      planets: PLANETS.map((planet) => ({
        ...planet,
        unlocked: state.unlockedPlanets.includes(planet.id),
        researchLevel: state.research[planet.id] || 0,
        researchCost: 100 + (state.research[planet.id] || 0) * 125
      }))
    };
  }

  function awardFocusSession(session) {
    if (!session || typeof session.sessionId !== 'string' || !session.sessionId
      || !Number.isFinite(Number(session.minutes)) || Number(session.minutes) < 1) {
      throw new Error('Odak oturumu ödülü için gerekli bilgiler geçersiz.');
    }
    const completedAt = new Date(session.completedAt);
    if (Number.isNaN(completedAt.getTime())) throw new Error('Oturumun tamamlanma tarihi geçersiz.');

    const state = readState(session.sessionId);
    if (state.rewardedSessions.includes(session.sessionId)) return 0;

    const minutes = Math.max(1, Math.round(Number(session.minutes)));
    const today = dateKey(completedAt);
    if (state.lastFocusDate === today) {
      state.currentStreak = Math.max(1, state.currentStreak);
    } else if (state.lastFocusDate && dayDifference(state.lastFocusDate, today) === 1) {
      state.currentStreak += 1;
    } else {
      state.currentStreak = 1;
    }
    state.bestStreak = Math.max(state.bestStreak, state.currentStreak);
    state.lastFocusDate = today;
    state.focusMinutes += minutes;
    state.completedPomodoros += 1;
    const pointsEarned = minutes + 2;
    state.points += pointsEarned;
    state.rewardedSessions.push(session.sessionId);
    writeState(state);
    showDustReward(pointsEarned);
    return pointsEarned;
  }

  function unlockPlanet(planetId) {
    const planet = PLANETS.find((item) => item.id === planetId);
    if (!planet) throw new Error('Bu gezegen bulunamadı.');
    const state = readState();
    if (state.unlockedPlanets.includes(planetId)) throw new Error('Bu gezegen zaten keşfedildi.');
    const level = Math.floor(state.completedPomodoros / SESSIONS_PER_LEVEL) + 1;
    if (level < planet.requiredLevel) throw new Error(`Bu gezegen için ${planet.requiredLevel}. seviyeye ulaşmalısın.`);
    if (state.points < planet.unlockCost) throw new Error('Gezegeni açmak için yeterli yıldız tozun yok.');

    state.points -= planet.unlockCost;
    state.unlockedPlanets.push(planetId);
    writeState(state);
  }

  function researchPlanet(planetId) {
    const planet = PLANETS.find((item) => item.id === planetId);
    if (!planet) throw new Error('Bu gezegen bulunamadı.');
    const state = readState();
    if (!state.unlockedPlanets.includes(planetId)) throw new Error('Önce bu gezegeni keşfetmelisin.');
    const currentLevel = state.research[planetId] || 0;
    if (currentLevel >= MAX_RESEARCH_LEVEL) throw new Error('Bu gezegendeki araştırma tamamlandı.');
    const cost = 100 + currentLevel * 125;
    if (state.points < cost) throw new Error('Araştırma için yeterli yıldız tozun yok.');

    state.points -= cost;
    state.research[planetId] = currentLevel + 1;
    writeState(state);
  }

  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return `${remainder} dk`;
    return remainder ? `${hours} sa ${remainder} dk` : `${hours} sa`;
  }

  function ensureDustRewardStyles() {
    if (document.getElementById('yorunge-dust-reward-style')) return;
    const style = document.createElement('style');
    style.id = 'yorunge-dust-reward-style';
    style.textContent = `
      .yorunge-dust-particle { position: fixed; z-index: 100000; left: var(--dust-x); top: var(--dust-y); width: var(--dust-size); height: var(--dust-size); border-radius: 50%; background: radial-gradient(circle at 35% 30%,#fffbd1 0,#fde68a 38%,#f59e0b 72%,transparent 73%); box-shadow: 0 0 10px rgba(251,191,36,.9); pointer-events: none; animation: yorungeDustFly var(--dust-duration) cubic-bezier(.18,.72,.18,1) forwards; }
      .yorunge-dust-label { position: fixed; z-index: 100001; left: 50%; top: 44%; min-width: 116px; padding: 11px 16px; border: 1px solid rgba(253,230,138,.44); border-radius: 999px; background: rgba(15,23,42,.88); color: #fde68a; box-shadow: 0 12px 34px rgba(2,6,23,.38),0 0 24px rgba(251,191,36,.18); font: 800 14px/1 'Segoe UI',sans-serif; text-align: center; transform: translate(-50%,-50%); pointer-events: none; animation: yorungeDustLabel 1.2s ease-out forwards; }
      .yorunge-dust-target { animation: yorungeDustTarget .8s ease-out !important; }
      @keyframes yorungeDustFly { 0% { opacity: 0; transform: translate(-50%,-50%) scale(.2) rotate(0); } 12% { opacity: 1; } 72% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dust-dx),var(--dust-dy)) scale(.45) rotate(220deg); } }
      @keyframes yorungeDustLabel { 0% { opacity: 0; transform: translate(-50%,12px) scale(.86); } 18% { opacity: 1; } 70% { opacity: 1; transform: translate(-50%,-50%) scale(1); } 100% { opacity: 0; transform: translate(-50%,calc(-50% - 28px)) scale(.94); } }
      @keyframes yorungeDustTarget { 0%,100% { transform: scale(1); filter: brightness(1); } 35% { transform: scale(1.18); filter: brightness(1.5); } }
    `;
    document.head.appendChild(style);
  }

  function showDustReward(pointsEarned) {
    if (!document.body || !Number.isFinite(pointsEarned) || pointsEarned <= 0) return;
    ensureDustRewardStyles();
    const target = document.querySelector('#galaxyPoints')
      || document.querySelector('#galaxyHomePoints')
      || document.querySelector('.brand-link');
    const targetRect = target ? target.getBoundingClientRect() : null;
    const targetX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth - 42;
    const targetY = targetRect ? targetRect.top + targetRect.height / 2 : 42;
    const label = document.createElement('div');
    label.className = 'yorunge-dust-label';
    label.textContent = `+${pointsEarned} yıldız tozu`;
    document.body.appendChild(label);
    for (let index = 0; index < 18; index += 1) {
      const particle = document.createElement('span');
      particle.className = 'yorunge-dust-particle';
      const angle = (Math.PI * 2 * index) / 18 + (Math.random() * 0.28);
      const spread = 46 + Math.random() * 110;
      const startX = window.innerWidth / 2 + Math.cos(angle) * spread;
      const startY = window.innerHeight * 0.45 + Math.sin(angle) * spread * 0.55;
      particle.style.setProperty('--dust-x', `${startX}px`);
      particle.style.setProperty('--dust-y', `${startY}px`);
      particle.style.setProperty('--dust-dx', `${targetX - startX}px`);
      particle.style.setProperty('--dust-dy', `${targetY - startY}px`);
      particle.style.setProperty('--dust-size', `${4 + Math.random() * 5}px`);
      particle.style.setProperty('--dust-duration', `${850 + Math.random() * 650}ms`);
      document.body.appendChild(particle);
      window.setTimeout(() => particle.remove(), 1600);
    }
    window.setTimeout(() => label.remove(), 1200);
    if (target) {
      target.classList.remove('yorunge-dust-target');
      void target.offsetWidth;
      target.classList.add('yorunge-dust-target');
      window.setTimeout(() => target.classList.remove('yorunge-dust-target'), 850);
    }
  }

  function mount() {
    const root = document.getElementById('galaxyApp');
    if (!root) return;

    const points = document.getElementById('galaxyPoints');
    const level = document.getElementById('galaxyLevel');
    const streak = document.getElementById('galaxyStreak');
    const bestStreak = document.getElementById('galaxyBestStreak');
    const focus = document.getElementById('galaxyFocus');
    const levelText = document.getElementById('levelProgressText');
    const levelBar = document.getElementById('levelProgressBar');
    const scene = document.getElementById('orbitScene');
    const world = document.getElementById('systemWorld');
    const orbitTracks = document.getElementById('orbitTracks');
    const planetLayer = document.getElementById('planetLayer');
    const resetOrbit = document.getElementById('resetOrbit');
    const selectedPlanet = document.getElementById('selectedPlanet');
    const status = document.getElementById('galaxyStatus');
    let selectedPlanetId = 'moon';
    let yaw = -18;
    let tilt = 62;
    let drag = null;
    let animationFrame = null;
    let orbitRadius = 0;
    let suppressClickUntil = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const planetNodes = new Map();

    function setStatus(message, isError = false) {
      status.textContent = message;
      status.dataset.state = isError ? 'error' : 'success';
    }

    function createScene() {
      const stars = document.getElementById('sceneStars');
      for (let index = 0; index < 180; index += 1) {
        const star = document.createElement('span');
        star.className = index % 9 === 0 ? 'scene-star nebula-dust' : 'scene-star';
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.animationDelay = `${Math.random() * -3}s`;
        stars.appendChild(star);
      }

      PLANETS.forEach((planet, index) => {
        const track = document.createElement('span');
        track.className = 'orbit-track';
        track.dataset.planet = planet.id;
        orbitTracks.appendChild(track);

        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'planet-node';
        node.dataset.planet = planet.id;
        node.style.setProperty('--planet-color', planet.color);
        node.style.setProperty('--planet-size', `${24 + index * 2}px`);
        node.setAttribute('aria-pressed', 'false');
        node.setAttribute('aria-label', `${planet.name} gezegenini seç`);

        const disc = document.createElement('span');
        disc.className = 'planet-disc';
        disc.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span');
        name.className = 'planet-name';
        name.textContent = planet.name;
        node.append(disc, name);
        node.addEventListener('click', () => {
          if (performance.now() < suppressClickUntil) return;
          selectedPlanetId = planet.id;
          setStatus(`${planet.name} seçildi.`);
          render();
        });
        planetLayer.appendChild(node);
        planetNodes.set(planet.id, { node, disc, track });
      });
    }

    function drawScene(timestamp) {
      const radius = Math.max(50, Math.min(scene.clientWidth * 0.47, scene.clientHeight * 0.43));
      if (Math.abs(radius - orbitRadius) > 0.5) {
        orbitRadius = radius;
        PLANETS.forEach((planet) => {
          const track = planetNodes.get(planet.id).track;
          const diameter = orbitRadius * planet.orbitRatio * 2;
          track.style.width = `${diameter}px`;
          track.style.height = `${diameter * (0.68 - planet.eccentricity * 0.12)}px`;
          track.style.transform = `translate(-50%,-50%) rotate(${planet.inclination}deg)`;
        });
      }

      world.style.transform = `rotateX(${tilt}deg) rotateZ(${yaw}deg)`;
      const sun = document.querySelector('.system-sun');
      if (sun) {
        sun.style.transform = `translate(-50%,-50%) translateZ(18px) rotateZ(${-yaw}deg) rotateX(${-tilt}deg)`;
      }
      PLANETS.forEach((planet) => {
        const { node, disc } = planetNodes.get(planet.id);
        const meanAnomaly = reducedMotion
          ? planet.phase
          : planet.phase + (timestamp / 1000) * ((Math.PI * 2) / planet.orbitPeriod);
        const eccentricity = planet.eccentricity;
        let eccentricAnomaly = meanAnomaly;
        for (let iteration = 0; iteration < 4; iteration += 1) {
          eccentricAnomaly -= (
            eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly
          ) / (1 - eccentricity * Math.cos(eccentricAnomaly));
        }
        const distance = radius * planet.orbitRatio;
        const orbitX = (Math.cos(eccentricAnomaly) - eccentricity) * distance;
        const orbitY = Math.sin(eccentricAnomaly) * Math.sqrt(1 - eccentricity * eccentricity) * distance;
        const inclination = planet.inclination * Math.PI / 180;
        const inclinedX = orbitX * Math.cos(inclination) - orbitY * Math.sin(inclination);
        const inclinedY = orbitX * Math.sin(inclination) + orbitY * Math.cos(inclination);
        const x = inclinedX;
        const y = inclinedY;
        const z = Math.sin(eccentricAnomaly) * distance * 0.24;
        node.style.zIndex = String(Math.round(y + radius + 2));
        node.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${z}px) rotateZ(${-yaw}deg) rotateX(${-tilt}deg)`;
        disc.textContent = node.dataset.locked === 'true' ? '🔒' : planet.icon;
      });
    }

    function animateScene(timestamp) {
      animationFrame = null;
      if (document.hidden) return;
      drawScene(timestamp);
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(animateScene);
    }

    function startScene() {
      if (document.hidden) return;
      if (reducedMotion) {
        drawScene(0);
      } else if (animationFrame === null) {
        animationFrame = window.requestAnimationFrame(animateScene);
      }
    }

    function renderPlanetDetail(snapshot) {
      const planet = snapshot.planets.find((item) => item.id === selectedPlanetId)
        || snapshot.planets[0];
      selectedPlanetId = planet.id;
      selectedPlanet.replaceChildren();

      const heading = document.createElement('div');
      heading.className = 'planet-detail-heading';
      const icon = document.createElement('span');
      icon.className = 'planet-detail-disc';
      icon.style.setProperty('--planet-color', planet.color);
      icon.textContent = planet.unlocked ? planet.icon : '🔒';
      icon.setAttribute('aria-hidden', 'true');
      const titleWrap = document.createElement('div');
      const name = document.createElement('h2');
      name.textContent = planet.name;
      const description = document.createElement('p');
      description.textContent = planet.description;
      titleWrap.append(name, description);
      heading.append(icon, titleWrap);

      const stats = document.createElement('div');
      stats.className = 'planet-stats';
      function addStat(label, value) {
        const item = document.createElement('div');
        item.className = 'planet-stat';
        const itemLabel = document.createElement('span');
        itemLabel.textContent = label;
        const itemValue = document.createElement('strong');
        itemValue.textContent = value;
        item.append(itemLabel, itemValue);
        stats.appendChild(item);
      }
      addStat('Durum', planet.unlocked ? 'Keşfedildi' : 'Kilitli');
      addStat('Araştırma', planet.unlocked
        ? `${planet.researchLevel} / ${MAX_RESEARCH_LEVEL} aşama`
        : `Seviye ${planet.requiredLevel} gerekli`);
      addStat('Yıldız tozu', `${snapshot.state.points} ✦`);
      addStat('Keşif bedeli', `${planet.unlockCost} ✦`);

      const action = document.createElement('button');
      action.type = 'button';
      const help = document.createElement('p');
      help.className = 'planet-action-help';
      if (planet.unlocked) {
        const finished = planet.researchLevel >= MAX_RESEARCH_LEVEL;
        action.className = 'primary-btn';
        action.disabled = finished || snapshot.state.points < planet.researchCost;
        action.textContent = finished
          ? 'Araştırma tamamlandı'
          : `Araştırmayı ilerlet · ${planet.researchCost} ✦`;
        help.textContent = finished
          ? `${planet.name} için tüm araştırma aşamaları tamamlandı.`
          : snapshot.state.points < planet.researchCost
            ? `Araştırma için ${planet.researchCost} yıldız tozu gerekiyor.`
            : planet.title;
        action.addEventListener('click', () => {
          try {
            researchPlanet(planet.id);
            setStatus(`${planet.name} araştırması ilerledi.`);
            render();
          } catch (error) {
            setStatus(error.message, true);
          }
        });
      } else {
        const enoughLevel = snapshot.level >= planet.requiredLevel;
        const enoughPoints = snapshot.state.points >= planet.unlockCost;
        action.className = 'secondary-btn';
        action.disabled = !enoughLevel || !enoughPoints;
        action.textContent = action.disabled
          ? `Seviye ${planet.requiredLevel} · ${planet.unlockCost} ✦ gerekli`
          : `Gezegeni keşfet · ${planet.unlockCost} ✦`;
        help.textContent = !enoughLevel
          ? `Bu gezegeni açmak için Galaksi seviyesi ${planet.requiredLevel} olmalı.`
          : !enoughPoints
            ? `Keşif için ${planet.unlockCost - snapshot.state.points} yıldız tozu daha gerekiyor.`
            : planet.description;
        action.addEventListener('click', () => {
          try {
            unlockPlanet(planet.id);
            setStatus(`${planet.name} yörüngene eklendi.`);
            render();
          } catch (error) {
            setStatus(error.message, true);
          }
        });
      }

      selectedPlanet.append(heading, stats, action, help);
    }

    function render() {
      try {
        const snapshot = getSnapshot();
        points.textContent = String(snapshot.state.points);
        level.textContent = String(snapshot.level);
        streak.textContent = String(snapshot.activeStreak);
        bestStreak.textContent = `Rekor: ${snapshot.state.bestStreak} gün`;
        focus.textContent = formatDuration(snapshot.state.focusMinutes);
        levelText.textContent = `${snapshot.levelProgress} / ${snapshot.levelTarget} odak Pomodorosu · sonraki seviye`;
        levelBar.value = snapshot.levelProgress;
        levelBar.setAttribute('aria-valuenow', String(snapshot.levelProgress));
        snapshot.planets.forEach((planet) => {
          const entry = planetNodes.get(planet.id);
          entry.node.dataset.locked = String(!planet.unlocked);
          entry.node.setAttribute('aria-pressed', String(planet.id === selectedPlanetId));
          entry.node.setAttribute('aria-label', planet.unlocked
            ? `${planet.name} gezegenini seç`
            : `${planet.name}, kilitli. Seviye ${planet.requiredLevel} ve ${planet.unlockCost} yıldız tozu gerekiyor.`);
          entry.disc.textContent = planet.unlocked ? planet.icon : '🔒';
        });
        renderPlanetDetail(snapshot);
        startScene();
      } catch (error) {
        setStatus(error.message, true);
      }
    }

    function finishDrag(event) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (drag.moved) suppressClickUntil = performance.now() + 350;
      drag = null;
      scene.classList.remove('is-dragging');
    }

    scene.addEventListener('pointerdown', (event) => {
      if ((event.button !== undefined && event.button !== 0) || event.target.closest('.scene-controls')) return;
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        moved: false
      };
      scene.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
      yaw += dx * 0.45;
      tilt = Math.max(38, Math.min(78, tilt - dy * 0.3));
      if (reducedMotion) drawScene(0);
    });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    scene.addEventListener('keydown', (event) => {
      const step = event.shiftKey ? 16 : 9;
      if (event.key === 'ArrowLeft') yaw -= step;
      else if (event.key === 'ArrowRight') yaw += step;
      else if (event.key === 'ArrowUp') tilt = Math.min(78, tilt + step * 0.55);
      else if (event.key === 'ArrowDown') tilt = Math.max(38, tilt - step * 0.55);
      else return;
      event.preventDefault();
      if (reducedMotion) drawScene(0);
    });

    resetOrbit.addEventListener('click', () => {
      yaw = -18;
      tilt = 62;
      setStatus('Yörünge görünümü sıfırlandı.');
      if (reducedMotion) drawScene(0);
    });

    window.addEventListener('resize', () => {
      orbitRadius = 0;
      if (reducedMotion) drawScene(0);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = null;
      } else {
        startScene();
      }
    });
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY) render();
    });
    createScene();
    render();
  }

  window.yorungeGalaxy = {
    awardFocusSession,
    getSnapshot,
    mount
  };
})();
