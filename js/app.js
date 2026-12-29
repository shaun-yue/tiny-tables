import {
  loadStore,
  saveStore,
  createProfileObject,
  getActiveProfile,
  recordPracticeDay,
  getLocalDateStr,
  getFactMasteryLevel,
  getTableStars,
  exportProfileCode,
  importProfileCode
} from './storage.js';
import { BUDDIES, HATS, BADGES, renderMascotSVG } from './mascot.js';
import {
  setSoundEnabled,
  isSoundEnabled,
  playTap,
  playCorrect,
  playWrong,
  playUnlock,
  playFanfare,
  playFireworksFanfare
} from './audio.js';
import {
  generateSyncCode,
  normalizeSyncCode,
  isValidSyncCode,
  pushProfileToCloud,
  pullProfileFromCloud
} from './sync.js';

// ---------- State ----------
let store = loadStore();
let activeView = 'home';
let activeShopTab = 'buddies';
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();
let syncTimer = null;
let lastPullCheckMs = 0;
let lastSyncState = { status: 'idle', label: 'Not linked' };

let drill = null; // Active drill state
let timerInterval = null;
let autoNextTimeout = null;

const PRAISE_LINES = [
  'Ripper! 🌟',
  'Spot on! 🎯',
  'You nailed it! 💪',
  'Awesome work! 🎉',
  'Legend! 🐨',
  'Too easy! ✨',
  'Brilliant! 🚀'
];

const ENCOURAGE_LINES = [
  "No worries! We'll try this one again at the end.",
  'Good try! Mistakes help your brain grow stronger.',
  "Nearly there! Let's remember this one for later.",
  "You've got this! We'll conquer it in Kumon Check."
];

// ---------- DOM Helpers ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function formatTime(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function showToast(text) {
  const container = $('#toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

// ---------- Cloud Sync Helpers ----------
function updateSyncUI(profile) {
  const pill = $('#sync-status-pill');
  const activeBox = $('#sync-active-box');
  const setupBox = $('#sync-setup-box');
  const codeVal = $('#sync-code-value');
  if (!pill || !profile) return;

  if (profile.syncCode) {
    activeBox.classList.remove('hidden');
    setupBox.classList.add('hidden');
    codeVal.textContent = profile.syncCode;

    if (lastSyncState.status === 'synced') {
      pill.textContent = '☁️ Synced';
      pill.className = 'sync-status-pill is-synced';
    } else if (lastSyncState.status === 'syncing') {
      pill.textContent = '☁️ Syncing…';
      pill.className = 'sync-status-pill';
    } else if (lastSyncState.status === 'offline') {
      pill.textContent = '☁️ Local preview';
      pill.className = 'sync-status-pill is-offline';
    } else {
      pill.textContent = '☁️ Linked';
      pill.className = 'sync-status-pill is-synced';
    }
  } else {
    activeBox.classList.add('hidden');
    setupBox.classList.remove('hidden');
    pill.textContent = 'Local only';
    pill.className = 'sync-status-pill';
  }
}

function scheduleCloudSync() {
  const profile = getActiveProfile(store);
  if (!profile || !profile.syncCode) return;

  clearTimeout(syncTimer);
  lastSyncState = { status: 'syncing' };
  updateSyncUI(profile);

  syncTimer = setTimeout(async () => {
    const res = await pushProfileToCloud(profile);
    saveStore(store);
    lastSyncState = { status: res.status };
    updateSyncUI(profile);
  }, 900);
}

async function pullLatestFromCloud(profile, { force = false, silent = true } = {}) {
  if (!profile || !profile.syncCode) return false;
  if (!force && activeView === 'drill') return false;
  const now = Date.now();
  if (!force && now - lastPullCheckMs < 10_000) return false;
  lastPullCheckMs = now;

  const res = await pullProfileFromCloud(profile.syncCode);
  if (res.ok && res.profile && (res.profile.updatedAt || 0) > (profile.updatedAt || 0)) {
    res.profile.syncCode = profile.syncCode;
    store.profiles[profile.id] = res.profile;
    saveStore(store);
    lastSyncState = { status: 'synced' };
    renderHeader();
    if (activeView === 'home') renderHome();
    if (activeView === 'rewards') renderRewards();
    if (activeView === 'progress') renderProgress();
    if (!silent) showToast('☁️ Pulled latest progress!');
    else showToast('☁️ Synced latest progress!');
    return true;
  }

  lastSyncState = { status: res.status === 'not_found' ? 'offline' : res.status };
  updateSyncUI(profile);
  return false;
}

async function linkAndPullSyncCode(rawCode) {
  const code = normalizeSyncCode(rawCode);
  if (!isValidSyncCode(code)) {
    playWrong();
    showToast('Use a Sync Code like KOALA-4829');
    return false;
  }

  const res = await pullProfileFromCloud(code);
  if (!res.ok) {
    playWrong();
    showToast(res.message || 'Could not load that Sync Code');
    return false;
  }

  const cloudProfile = res.profile;
  cloudProfile.syncCode = code;
  store.profiles[cloudProfile.id] = cloudProfile;
  store.activeProfileId = cloudProfile.id;
  saveStore(store);
  lastSyncState = { status: 'synced' };

  playUnlock();
  $('#profile-modal').classList.add('hidden');
  $('#create-profile-modal').classList.add('hidden');
  renderHeader();
  setView('home');
  showToast(`☁️ Loaded ${cloudProfile.name}'s profile!`);
  return true;
}

// ---------- Confetti ----------
function launchConfetti(count = 70) {
  const canvas = $('#confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#58cc02', '#1cb0f6', '#ffc800', '#ff7b54', '#ce82ff'];
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 4.5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.rot += p.vrot;
      if (p.y < canvas.height + 30) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    frame++;
    if (alive && frame < 180) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(tick);
}

// ---------- Special Fireworks Show (New Fastest Time >= 80% accuracy) ----------
function launchFireworks() {
  const canvas = $('#confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const palettes = [
    ['#ffc800', '#ffea70', '#ffffff'],
    ['#ff5c93', '#ff9ebb', '#fff0f5'],
    ['#1cb0f6', '#7ce0ff', '#ffffff'],
    ['#58cc02', '#a6ff4d', '#ffffff'],
    ['#ce82ff', '#ff7b54', '#ffc800']
  ];

  const rockets = [];
  const sparks = [];
  const totalBursts = 7;

  for (let i = 0; i < totalBursts; i++) {
    rockets.push({
      delay: i * 24,
      x: canvas.width * (0.16 + Math.random() * 0.68),
      y: canvas.height + 10,
      targetY: canvas.height * (0.14 + Math.random() * 0.34),
      vy: -(11 + Math.random() * 4),
      palette: palettes[i % palettes.length],
      exploded: false
    });
  }

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update & draw rising rockets
    for (const r of rockets) {
      if (frame < r.delay || r.exploded) continue;
      r.y += r.vy;
      r.vy *= 0.985;

      // Glowing rocket head + tail
      ctx.save();
      ctx.strokeStyle = r.palette[0];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, r.y + 18);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (r.y <= r.targetY || r.vy > -2.5) {
        r.exploded = true;
        const count = 44;
        for (let k = 0; k < count; k++) {
          const angle = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.14;
          const speed = 2.4 + Math.random() * 5.2;
          sparks.push({
            x: r.x,
            y: r.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.014 + Math.random() * 0.012,
            size: 2.5 + Math.random() * 2.5,
            color: r.palette[k % r.palette.length]
          });
        }
      }
    }

    // Update & draw bursting sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const prevX = s.x;
      const prevY = s.y;
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.965;
      s.vy = s.vy * 0.965 + 0.09;
      s.life -= s.decay;

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.restore();
    }

    frame++;
    const anyPending = rockets.some((r) => !r.exploded);
    if ((anyPending || sparks.length > 0) && frame < 320) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  requestAnimationFrame(tick);
}

// ---------- Navigation ----------
function setView(viewName) {
  activeView = viewName;
  $$('.view').forEach((v) => v.classList.remove('active'));
  $(`#view-${viewName}`).classList.add('active');

  const inDrill = viewName === 'drill';
  $('#bottom-nav').classList.toggle('hidden', inDrill);

  $$('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (viewName === 'home') renderHome();
  if (viewName === 'rewards') renderRewards();
  if (viewName === 'progress') renderProgress();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ---------- Header & Profile Modal ----------
function renderHeader() {
  const profile = getActiveProfile(store);
  if (!profile) return;

  $('#header-name').textContent = profile.name;
  $('#header-avatar').innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'happy');
  $('#header-streak').textContent = profile.streak;
  $('#header-stars').textContent = profile.stars;

  setSoundEnabled(profile.prefs.sound !== false);
  $('#sound-toggle').textContent = isSoundEnabled() ? '🔊' : '🔇';
}

function openProfileModal(allowCancel = true) {
  const modal = $('#profile-modal');
  const profile = getActiveProfile(store);
  $('#modal-mascot').innerHTML = renderMascotSVG(
    profile ? profile.buddy : 'ribbon_kitty',
    profile ? profile.hat : 'none',
    'cheer'
  );
  $('#close-profile-modal').classList.toggle('hidden', !allowCancel);

  const listEl = $('#existing-profiles');
  const profiles = Object.values(store.profiles);
  listEl.innerHTML = '';

  if (profiles.length > 0) {
    profiles.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'existing-profile-btn';
      btn.innerHTML = `
        <span>${p.name} ${p.id === store.activeProfileId ? '✓' : ''}</span>
        <span>🔥 ${p.streak} &nbsp; ⭐ ${p.stars}</span>
      `;
      btn.addEventListener('click', () => {
        playTap();
        store.activeProfileId = p.id;
        saveStore(store);
        modal.classList.add('hidden');
        renderHeader();
        setView('home');
      });
      listEl.appendChild(btn);
    });
  }

  modal.classList.remove('hidden');
}

function openCreateProfileModal(allowBack = true) {
  $('#profile-modal').classList.add('hidden');
  $('#create-modal-mascot').innerHTML = renderMascotSVG('ribbon_kitty', 'none', 'cheer');
  $('#close-create-profile-modal').classList.toggle('hidden', !allowBack);
  $('#profile-name-input').value = '';
  $('#create-profile-modal').classList.remove('hidden');
  setTimeout(() => $('#profile-name-input').focus(), 60);
}

function openBuddyPickerModal() {
  const profile = getActiveProfile(store);
  if (!profile) return;

  const grid = $('#buddy-picker-grid');
  grid.innerHTML = '';

  BUDDIES.forEach((b) => {
    const owned = profile.unlockedBuddies.includes(b.id);
    const equipped = profile.buddy === b.id;

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `buddy-pick-tile ${equipped ? 'equipped' : ''}`;
    tile.innerHTML = `
      <div class="buddy-pick-avatar">${renderMascotSVG(b.id, equipped ? profile.hat : 'none', 'happy')}</div>
      <div class="buddy-pick-name">${b.name}</div>
      <span class="buddy-pick-tag ${equipped ? 'active' : owned ? 'owned' : 'locked'}">
        ${equipped ? '✓ Active' : owned ? 'Switch' : `⭐ ${b.cost}`}
      </span>
    `;
    tile.addEventListener('click', () => {
      if (equipped) {
        $('#buddy-picker-modal').classList.add('hidden');
        return;
      }
      if (owned) {
        playTap();
        profile.buddy = b.id;
        saveStore(store);
        scheduleCloudSync();
        renderHeader();
        renderHome();
        $('#buddy-picker-modal').classList.add('hidden');
        showToast(`✨ Switched to ${b.name}!`);
      } else if (profile.stars >= b.cost) {
        profile.stars -= b.cost;
        profile.unlockedBuddies.push(b.id);
        profile.buddy = b.id;
        const newBadges = checkBadges(profile);
        saveStore(store);
        scheduleCloudSync();
        playUnlock();
        launchConfetti(45);
        renderHeader();
        renderHome();
        $('#buddy-picker-modal').classList.add('hidden');
        showToast(`🎉 Unlocked ${b.name}!`);
        announceBadges(newBadges);
      } else {
        playWrong();
        showToast(`Need ${b.cost - profile.stars} more ⭐ to unlock ${b.name}!`);
      }
    });
    grid.appendChild(tile);
  });

  $('#buddy-picker-modal').classList.remove('hidden');
}

// ---------- Home View ----------
function renderHome() {
  const profile = getActiveProfile(store);
  if (!profile) return;
  renderHeader();

  // Mascot & greeting
  $('#home-mascot').innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'happy');
  const buddyInfo = BUDDIES.find((b) => b.id === profile.buddy) || BUDDIES[0];
  let greeting = `G'day ${profile.name}! ${buddyInfo.name.split(' ')[0]} is ready for a quick drill!`;
  if (profile.drillsToday >= 1) {
    greeting = `Legend, ${profile.name}! You hit today's goal! Fancy a bonus drill for extra stars? ⭐`;
  } else if (profile.streak >= 2) {
    greeting = `Woohoo! ${profile.streak}-day streak, ${profile.name}! Let's keep the flame going! 🔥`;
  }
  $('#home-speech').textContent = greeting;

  // Daily goal progress (goal = 1 drill per day)
  const doneToday = profile.drillsToday || 0;
  const pct = Math.min(100, doneToday * 100);
  $('#daily-goal-bar').style.width = `${pct}%`;
  $('#daily-goal-text').textContent =
    doneToday >= 1 ? `${doneToday} drill${doneToday > 1 ? 's' : ''} done! 🎉` : '0 / 1 drill';

  // 7-day week dots (Mon -> Sun for current week)
  const weekContainer = $('#week-dots');
  weekContainer.innerHTML = '';
  const today = new Date();
  const todayStr = getLocalDateStr(today);
  const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(today);
  monday.setDate(today.getDate() - dayOfWeek);
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dStr = getLocalDateStr(d);
    const practiced = profile.practiceDays.includes(dStr);
    const isToday = dStr === todayStr;

    const item = document.createElement('div');
    item.className = 'week-day';
    item.innerHTML = `
      <div class="week-circle ${practiced ? 'done' : ''} ${isToday ? 'today' : ''}">
        ${practiced ? '✓' : ''}
      </div>
      <span>${labels[i]}</span>
    `;
    weekContainer.appendChild(item);
  }

  // Times tables 1-12 grid
  const grid = $('#tables-grid');
  grid.innerHTML = '';
  for (let n = 1; n <= 12; n++) {
    const selected = profile.prefs.selectedTables.includes(n);
    const stars = getTableStars(profile, n);
    const starStr = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `table-card ${selected ? 'selected' : ''}`;
    btn.innerHTML = `
      <span class="table-check">✓</span>
      <span class="table-num">${n}×</span>
      <span class="table-stars" aria-label="${stars} of 3 stars">${starStr}</span>
    `;
    btn.addEventListener('click', () => {
      playTap();
      const idx = profile.prefs.selectedTables.indexOf(n);
      if (idx >= 0) {
        if (profile.prefs.selectedTables.length > 1) {
          profile.prefs.selectedTables.splice(idx, 1);
        } else {
          showToast('Pick at least 1 times table!');
        }
      } else {
        profile.prefs.selectedTables.push(n);
        profile.prefs.selectedTables.sort((a, b) => a - b);
      }
      saveStore(store);
      renderHome();
    });
    grid.appendChild(btn);
  }

  // Sync segmented controls & compact style summary pill
  syncSegmented('#opt-order', profile.prefs.order);
  syncSegmented('#opt-count', String(profile.prefs.count));
  syncSegmented('#opt-mode', profile.prefs.mode);
  syncSegmented('#opt-timer', profile.prefs.timer);
  updateStyleSummary(profile);
}

function updateStyleSummary(profile) {
  const orderLabel = profile.prefs.order === 'ordered' ? 'In Order' : 'Shuffled';
  const modeLabel = profile.prefs.mode === 'choice' ? '4 Choices' : 'Type';
  const timerLabel = profile.prefs.timer === 'hide' ? 'Timer Hidden' : 'Timer On';
  const el = $('#style-summary-text');
  if (el) {
    el.textContent = `${profile.prefs.count} Qs · ${orderLabel} · ${modeLabel} · ${timerLabel}`;
  }
}

function openSettingsModal() {
  const profile = getActiveProfile(store);
  if (!profile) return;
  syncSegmented('#opt-order', profile.prefs.order);
  syncSegmented('#opt-count', String(profile.prefs.count));
  syncSegmented('#opt-mode', profile.prefs.mode);
  syncSegmented('#opt-timer', profile.prefs.timer);
  $('#settings-modal').classList.remove('hidden');
}

function syncSegmented(selector, value) {
  $$(selector + ' .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.value === value);
  });
}

// ---------- Drill Engine (Kumon + Duolingo) ----------
function buildQuestionList(profile) {
  const tables = [...profile.prefs.selectedTables].sort((a, b) => a - b);
  const count = Number(profile.prefs.count) || 20;
  const order = profile.prefs.order || 'shuffled';
  const questions = [];

  if (order === 'ordered') {
    let idx = 0;
    while (questions.length < count) {
      const t = tables[Math.floor(idx / 12) % tables.length];
      const m = (idx % 12) + 1;
      questions.push({ a: t, b: m, answer: t * m, isCorrection: false });
      idx++;
    }
    return questions;
  }

  // Shuffled mode: weight slightly toward unseen / learning facts
  const pool = [];
  for (const t of tables) {
    for (let m = 1; m <= 12; m++) {
      const lvl = getFactMasteryLevel(profile, t, m);
      const weight = lvl === 'learning' ? 3 : lvl === 'none' ? 2 : 1;
      for (let w = 0; w < weight; w++) {
        pool.push({ a: t, b: m, answer: t * m, isCorrection: false });
      }
    }
  }

  let lastKey = '';
  for (let i = 0; i < count; i++) {
    let pick = pool[Math.floor(Math.random() * pool.length)];
    let tries = 0;
    while (`${pick.a}x${pick.b}` === lastKey && tries < 8 && pool.length > 1) {
      pick = pool[Math.floor(Math.random() * pool.length)];
      tries++;
    }
    lastKey = `${pick.a}x${pick.b}`;
    questions.push({ ...pick });
  }
  return questions;
}

function startDrill() {
  const profile = getActiveProfile(store);
  if (!profile) return;
  if (!profile.prefs.selectedTables.length) {
    profile.prefs.selectedTables = [2, 5, 10];
  }

  const questions = buildQuestionList(profile);
  drill = {
    tables: [...profile.prefs.selectedTables].sort((a, b) => a - b),
    totalMain: questions.length,
    mode: profile.prefs.mode,
    showTimer: profile.prefs.timer === 'show',
    queue: questions,
    corrections: [],
    inCorrections: false,
    answeredMain: 0,
    firstTryCorrect: 0,
    earnedQuestionStars: 0,
    missedFacts: [],
    combo: 0,
    maxCombo: 0,
    current: null,
    typed: '',
    locked: false,
    startTimeMs: Date.now(),
    elapsedSec: 0
  };

  setView('drill');
  startDrillTimer();
  loadNextQuestion();
}

function startDrillTimer() {
  clearInterval(timerInterval);
  const timerEl = $('#drill-timer');
  const update = () => {
    if (!drill) return;
    drill.elapsedSec = (Date.now() - drill.startTimeMs) / 1000;
    timerEl.textContent = drill.showTimer ? `⏱️ ${formatTime(drill.elapsedSec)}` : '⏱️ Recording';
  };
  update();
  timerInterval = setInterval(update, 250);
}

function stopDrillTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function loadNextQuestion() {
  clearTimeout(autoNextTimeout);
  const profile = getActiveProfile(store);
  if (!drill || !profile) return;

  if (drill.queue.length === 0) {
    if (drill.corrections.length > 0) {
      drill.inCorrections = true;
      drill.queue = drill.corrections.map((q) => ({ ...q, isCorrection: true }));
      drill.corrections = [];
      showToast('🩹 Kumon Check! Fix the tricky ones!');
    } else {
      finishDrill();
      return;
    }
  }

  drill.current = drill.queue.shift();
  drill.typed = '';
  drill.locked = false;
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }

  // Update top progress
  const pct = drill.inCorrections
    ? 100
    : Math.round((drill.answeredMain / drill.totalMain) * 100);
  $('#drill-progress-bar').style.width = `${pct}%`;
  $('#drill-progress-text').textContent = drill.inCorrections
    ? `Fix ${drill.queue.length + 1} left`
    : `${drill.answeredMain + 1} / ${drill.totalMain}`;

  $('#correction-banner').classList.toggle('hidden', !drill.inCorrections);

  // Combo badge
  const comboEl = $('#drill-combo');
  if (drill.combo >= 3) {
    comboEl.textContent = `🔥 ${drill.combo}`;
    comboEl.classList.remove('hidden');
  } else {
    comboEl.classList.add('hidden');
  }

  // Mascot & speech
  $('#drill-mascot').innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'happy');
  $('#drill-speech').textContent = drill.inCorrections
    ? "Let's beat this tricky one!"
    : drill.combo >= 5
    ? `On fire! ${drill.combo} in a row! 🔥`
    : "Take your time — you've got this!";

  // Equation
  $('#eq-a').textContent = drill.current.a;
  $('#eq-b').textContent = drill.current.b;
  const slot = $('#eq-answer');
  slot.textContent = '?';
  slot.className = 'eq-answer-slot';

  // Reset feedback
  $('#feedback-drawer').classList.add('hidden');

  // Input mode
  if (drill.mode === 'choice') {
    $('#input-type-area').classList.add('hidden');
    $('#input-choice-area').classList.remove('hidden');
    renderChoices(drill.current);
  } else {
    $('#input-choice-area').classList.add('hidden');
    $('#input-type-area').classList.remove('hidden');
  }
}

function renderChoices(q) {
  const grid = $('#choice-grid');
  grid.innerHTML = '';
  const correct = q.answer;
  const set = new Set([correct]);

  // Plausible nearby distractors (off by one group or +/- 1..3)
  const candidates = [
    correct + q.a,
    correct - q.a,
    correct + q.b,
    correct - q.b,
    correct + 1,
    correct - 1,
    correct + 2,
    correct - 2,
    correct + 10
  ].filter((n) => n > 0 && n !== correct);

  while (set.size < 4 && candidates.length > 0) {
    const idx = Math.floor(Math.random() * candidates.length);
    set.add(candidates.splice(idx, 1)[0]);
  }
  while (set.size < 4) {
    set.add(correct + set.size + 3);
  }

  const options = Array.from(set).sort(() => Math.random() - 0.5);
  options.forEach((val) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.textContent = val;
    btn.addEventListener('click', () => {
      if (drill.locked) return;
      submitAnswer(val, btn);
    });
    grid.appendChild(btn);
  });
}

function handleNumpadKey(key) {
  if (!drill || drill.locked || drill.mode !== 'type') return;
  playTap();

  if (key === 'back') {
    drill.typed = drill.typed.slice(0, -1);
  } else if (key === 'enter') {
    if (drill.typed.length === 0) return;
    submitAnswer(Number(drill.typed));
    return;
  } else if (/^\d$/.test(key)) {
    if (drill.typed.length < 3) {
      drill.typed += key;
    }
  }

  const slot = $('#eq-answer');
  slot.textContent = drill.typed || '?';
  slot.classList.toggle('filled', drill.typed.length > 0);
}

function calcQuestionStarValue(profile, a, b) {
  // 1. Scale by table / equation difficulty (easy 1x & 10x scaled way down; tricky 6-9, 12 rewarded!)
  let diffWeight = 1.1; // Medium: 3x, 4x
  if (a === 1 || b === 1 || a === 10 || b === 10) {
    diffWeight = 0.4;
  } else if ([6, 7, 8, 9, 12].includes(a) || [6, 7, 8, 9, 12].includes(b)) {
    diffWeight = 1.5;
  } else if (a === 2 || b === 2 || a === 5 || b === 5 || a === 11 || b === 11) {
    diffWeight = 0.8;
  }

  // 2. Progressively scale down as this individual equation becomes mastered
  const mastery = getFactMasteryLevel(profile, a, b);
  const masteryMult =
    mastery === 'master' ? 0.15 :
    mastery === 'good' ? 0.6 :
    1.0; // 'none' or 'learning' earn full value

  return diffWeight * masteryMult;
}

function submitAnswer(val, clickedBtn = null) {
  if (!drill || drill.locked) return;
  drill.locked = true;

  const profile = getActiveProfile(store);
  const q = drill.current;
  const isRight = val === q.answer;
  const factKey = `${q.a}x${q.b}`;

  if (!profile.facts[factKey]) {
    profile.facts[factKey] = { correct: 0, wrong: 0, streak: 0 };
  }

  const slot = $('#eq-answer');
  slot.textContent = val;

  if (!drill.inCorrections) {
    drill.answeredMain++;
  }

  if (isRight) {
    drill.combo++;
    drill.maxCombo = Math.max(drill.maxCombo, drill.combo);
    if (!drill.inCorrections) {
      drill.firstTryCorrect++;
      drill.earnedQuestionStars += calcQuestionStarValue(profile, q.a, q.b);
    } else {
      // Conquering a correction still earns a small learning reward (half value)
      drill.earnedQuestionStars += calcQuestionStarValue(profile, q.a, q.b) * 0.5;
    }
    profile.facts[factKey].correct++;
    profile.facts[factKey].streak++;

    playCorrect(drill.combo);
    slot.className = 'eq-answer-slot correct';
    if (clickedBtn) clickedBtn.classList.add('correct');

    const mascotEl = $('#drill-mascot');
    mascotEl.innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'cheer');
    mascotEl.classList.remove('mascot-pop');
    void mascotEl.offsetWidth;
    mascotEl.classList.add('mascot-pop');

    const praise = PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
    showFeedbackDrawer(true, praise, `${q.a} × ${q.b} = ${q.answer}`);

    // Snappy auto-advance on correct answer (can also click Continue or press Enter)
    autoNextTimeout = setTimeout(() => {
      if (drill && drill.locked) loadNextQuestion();
    }, 850);
  } else {
    drill.combo = 0;
    profile.facts[factKey].wrong++;
    profile.facts[factKey].streak = 0;

    // Queue for Kumon Check corrections
    drill.corrections.push({ a: q.a, b: q.b, answer: q.answer });
    if (!drill.missedFacts.some((m) => m.a === q.a && m.b === q.b)) {
      drill.missedFacts.push({ a: q.a, b: q.b, answer: q.answer });
    }

    playWrong();
    slot.className = 'eq-answer-slot wrong';
    if (clickedBtn) {
      clickedBtn.classList.add('wrong');
      $$('.choice-btn').forEach((b) => {
        if (Number(b.textContent) === q.answer) b.classList.add('correct');
      });
    }

    const mascotEl = $('#drill-mascot');
    mascotEl.innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'encourage');
    mascotEl.classList.remove('mascot-wiggle');
    void mascotEl.offsetWidth;
    mascotEl.classList.add('mascot-wiggle');

    const msg = ENCOURAGE_LINES[Math.floor(Math.random() * ENCOURAGE_LINES.length)];
    showFeedbackDrawer(false, `${q.a} × ${q.b} = ${q.answer}`, msg);
  }

  saveStore(store);
}

function showFeedbackDrawer(isCorrect, title, detail) {
  const drawer = $('#feedback-drawer');
  drawer.className = `feedback-drawer ${isCorrect ? 'is-correct' : 'is-wrong'}`;
  $('#feedback-title').textContent = title;
  $('#feedback-detail').textContent = detail;
  $('#feedback-next-btn').textContent = isCorrect ? 'Next →' : 'Got it! →';
  drawer.classList.remove('hidden');
}

function finishDrill() {
  stopDrillTimer();
  const profile = getActiveProfile(store);
  const timeSec = Math.max(1, Math.round(drill.elapsedSec));
  const accuracy = Math.round((drill.firstTryCorrect / drill.totalMain) * 100);

  // Record practice habit & streak
  const wasFirstToday = profile.drillsToday === 0;
  recordPracticeDay(profile);
  profile.totalDrills += 1;
  if (accuracy === 100) profile.perfectDrills += 1;

  // Best time check (requires at least 80% first-try accuracy)
  const bestKey = `${drill.tables.join('-')}_${drill.totalMain}`;
  const prevBest = profile.bestTimes[bestKey];
  let isNewBest = false;
  if (accuracy >= 80 && (!prevBest || timeSec < prevBest)) {
    profile.bestTimes[bestKey] = timeSec;
    isNewBest = Boolean(prevBest);
  }

  // Stars earned — scaled by table difficulty & per-equation mastery
  const baseStars = Math.round(drill.earnedQuestionStars);
  const sheetFactor = drill.totalMain > 0 ? drill.earnedQuestionStars / drill.totalMain : 1;
  const rawAccBonus = accuracy === 100 ? 15 : accuracy >= 80 ? 8 : 4;
  const accBonus = Math.round(rawAccBonus * Math.min(1.2, Math.max(0.2, sheetFactor)));
  const dailyBonus = wasFirstToday ? 10 : 0;
  const starsEarned = Math.max(1, baseStars + accBonus + dailyBonus);
  profile.stars += starsEarned;

  // Save drill history
  profile.history.unshift({
    date: getLocalDateStr(),
    tables: drill.tables,
    count: drill.totalMain,
    timeSec,
    accuracy,
    stars: starsEarned
  });
  if (profile.history.length > 30) profile.history.pop();

  // Check badge unlocks
  const newlyUnlocked = checkBadges(profile, {
    accuracy,
    timeSec,
    count: drill.totalMain,
    maxCombo: drill.maxCombo,
    isNewBest,
    hadCorrections: drill.missedFacts.length > 0
  });

  saveStore(store);
  scheduleCloudSync();
  renderHeader();

  // Populate Results view
  $('#results-mascot').innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'cheer');
  const stampEl = $('#results-stamp');
  if (accuracy === 100) {
    stampEl.innerHTML = `100%<br /><span>SUPER!</span>`;
    $('#results-headline').textContent = `Ripper Job, ${profile.name}!`;
    $('#results-sub').textContent =
      sheetFactor < 0.55
        ? 'Perfect sheet! Try trickier or unmastered tables next for big ⭐ bonuses!'
        : 'Perfect Kumon sheet — every single one right on the first try!';
  } else if (accuracy >= 80) {
    stampEl.innerHTML = `${accuracy}%<br /><span>GREAT!</span>`;
    $('#results-headline').textContent = `Awesome Effort, ${profile.name}!`;
    $('#results-sub').textContent =
      sheetFactor < 0.55
        ? 'Great job! Practise unmastered or trickier tables to earn even more ⭐!'
        : 'You conquered all your corrections too! 💪';
  } else {
    stampEl.innerHTML = `DONE!<br /><span>100% FIXED</span>`;
    $('#results-headline').textContent = `You Did It, ${profile.name}!`;
    $('#results-sub').textContent = 'Every tricky fact you fixed makes your brain stronger!';
  }

  $('#res-time').textContent = formatTime(timeSec);
  $('#res-best-badge').classList.toggle('hidden', !isNewBest);
  $('#res-accuracy').textContent = `${accuracy}%`;
  $('#res-stars').textContent = `+${starsEarned}`;

  const trickyBox = $('#res-tricky-box');
  const trickyList = $('#res-tricky-list');
  if (drill.missedFacts.length > 0) {
    trickyList.innerHTML = drill.missedFacts
      .map((f) => `<span class="tricky-chip">${f.a} × ${f.b} = ${f.answer}</span>`)
      .join('');
    trickyBox.classList.remove('hidden');
  } else {
    trickyBox.classList.add('hidden');
  }

  setView('results');
  if (isNewBest) {
    playFireworksFanfare();
    launchFireworks();
    showToast(`🎆 NEW FASTEST TIME: ${formatTime(timeSec)}!`);
  } else {
    playFanfare();
    launchConfetti(85);
  }

  newlyUnlocked.forEach((b, i) => {
    setTimeout(() => showToast(`🏆 Badge Unlocked: ${b.name}!`), 600 + i * 900);
  });
}

function checkBadges(profile, run = {}) {
  const unlocked = [];
  const grant = (id) => {
    if (!profile.badges.includes(id)) {
      profile.badges.push(id);
      const b = BADGES.find((x) => x.id === id);
      if (b) unlocked.push(b);
    }
  };

  // Drill milestones
  if (profile.totalDrills >= 1) grant('first_drill');
  if (profile.totalDrills >= 3) grant('drills_3');
  if (profile.totalDrills >= 5) grant('drills_5');
  if (profile.totalDrills >= 15) grant('drills_15');
  if (profile.totalDrills >= 30) grant('drills_30');
  if (profile.totalDrills >= 50) grant('drills_50');

  // Accuracy & combos
  if (run.accuracy === 100) grant('perfect_sheet');
  if ((profile.perfectDrills || 0) >= 5) grant('perfect_5');
  if ((run.maxCombo || 0) >= 10) grant('combo_10');
  if ((run.maxCombo || 0) >= 20) grant('combo_20');
  if (run.hadCorrections) grant('comeback_kid');

  // Streaks
  if (profile.streak >= 3) grant('streak_3');
  if (profile.streak >= 7) grant('streak_7');
  if (profile.streak >= 14) grant('streak_14');
  if (profile.streak >= 30) grant('streak_30');

  // Speed & records
  if (run.isNewBest) grant('record_breaker');
  if ((run.count || 0) >= 20 && run.timeSec <= 60) grant('speed_star');
  if ((run.count || 0) >= 20 && run.timeSec <= 40) grant('lightning_40');

  // Table mastery
  const masteredTables = [];
  for (let t = 1; t <= 12; t++) {
    if (getTableStars(profile, t) === 3) masteredTables.push(t);
  }
  if (masteredTables.length >= 1) grant('table_master');
  if ([2, 5, 10].every((t) => masteredTables.includes(t))) grant('starter_squad');
  if ([6, 7, 8, 9].some((t) => masteredTables.includes(t))) grant('tricky_tamer');
  if (masteredTables.length >= 6) grant('halfway_hero');
  if (masteredTables.length === 12) grant('grand_master');

  // Collection & extra milestones (exclude free 'none' hat)
  const ownedHatsCount = (profile.unlockedHats || []).filter((h) => h !== 'none').length;
  if (ownedHatsCount >= 3) grant('fashionista');
  if (ownedHatsCount >= 10) grant('wardrobe_10');
  if ((profile.unlockedBuddies || []).length >= 6) grant('buddy_collector');
  if ((profile.drillsToday || 0) >= 2) grant('daily_double');
  if ((profile.stars || 0) >= 300) grant('star_saver');

  return unlocked;
}

function announceBadges(badges) {
  badges.forEach((b, i) => {
    setTimeout(() => showToast(`🏆 Badge Unlocked: ${b.name}!`), 500 + i * 900);
  });
}

// ---------- Rewards & Shop View ----------
function renderRewards() {
  const profile = getActiveProfile(store);
  if (!profile) return;

  const buddyObj = BUDDIES.find((b) => b.id === profile.buddy) || BUDDIES[0];
  $('#shop-mascot').innerHTML = renderMascotSVG(profile.buddy, profile.hat, 'cheer');
  $('#shop-buddy-name').textContent = buddyObj.name;
  $('#shop-stars').textContent = profile.stars;

  $$('[data-shop-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.shopTab === activeShopTab);
  });

  const grid = $('#shop-grid');
  grid.innerHTML = '';

  if (activeShopTab === 'buddies') {
    BUDDIES.forEach((b) => {
      const owned = profile.unlockedBuddies.includes(b.id);
      const equipped = profile.buddy === b.id;
      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-item-icon">${renderMascotSVG(b.id, 'none', 'happy')}</div>
        <div class="shop-item-name">${b.name}</div>
        <div class="shop-item-desc">${b.desc}</div>
        <button class="shop-action-btn ${equipped ? 'active-tag' : owned ? 'equip' : 'buy'}">
          ${equipped ? '✓ Active' : owned ? 'Choose' : `⭐ ${b.cost}`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (equipped) return;
        if (owned) {
          playTap();
          profile.buddy = b.id;
          saveStore(store);
          scheduleCloudSync();
          renderHeader();
          renderRewards();
        } else if (profile.stars >= b.cost) {
          profile.stars -= b.cost;
          profile.unlockedBuddies.push(b.id);
          profile.buddy = b.id;
          const newBadges = checkBadges(profile);
          saveStore(store);
          scheduleCloudSync();
          playUnlock();
          launchConfetti(45);
          showToast(`🎉 Unlocked ${b.name}!`);
          announceBadges(newBadges);
          renderHeader();
          renderRewards();
        } else {
          playWrong();
          showToast(`Need ${b.cost - profile.stars} more ⭐!`);
        }
      });
      grid.appendChild(card);
    });
  } else if (activeShopTab === 'hats') {
    HATS.forEach((h) => {
      const owned = profile.unlockedHats.includes(h.id);
      const equipped = profile.hat === h.id;
      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-item-icon">${h.icon}</div>
        <div class="shop-item-name">${h.name}</div>
        <div class="shop-item-desc">${h.desc}</div>
        <button class="shop-action-btn ${equipped ? 'active-tag' : owned ? 'equip' : 'buy'}">
          ${equipped ? '✓ Wearing' : owned ? 'Wear' : `⭐ ${h.cost}`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (equipped) return;
        if (owned) {
          playTap();
          profile.hat = h.id;
          saveStore(store);
          scheduleCloudSync();
          renderHeader();
          renderRewards();
        } else if (profile.stars >= h.cost) {
          profile.stars -= h.cost;
          profile.unlockedHats.push(h.id);
          profile.hat = h.id;
          const newBadges = checkBadges(profile);
          saveStore(store);
          scheduleCloudSync();
          playUnlock();
          launchConfetti(40);
          showToast(`🎩 Unlocked ${h.name}!`);
          announceBadges(newBadges);
          renderHeader();
          renderRewards();
        } else {
          playWrong();
          showToast(`Need ${h.cost - profile.stars} more ⭐!`);
        }
      });
      grid.appendChild(card);
    });
  } else {
    BADGES.forEach((b) => {
      const earned = profile.badges.includes(b.id);
      const card = document.createElement('div');
      card.className = `shop-item ${earned ? 'equipped' : 'locked-badge'}`;
      card.innerHTML = `
        <div class="shop-item-icon">${b.icon}</div>
        <div class="shop-item-name">${b.name}</div>
        <div class="shop-item-desc">${b.desc}</div>
        <span class="shop-action-btn ${earned ? 'active-tag' : 'locked-tag'}">
          ${earned ? '🏆 Earned!' : '🔒 Locked'}
        </span>
      `;
      grid.appendChild(card);
    });
  }
}

// ---------- Progress & Mastery View ----------
function renderStreakCalendar(profile) {
  $('#cal-cur-streak').textContent = profile.streak || 0;
  $('#cal-best-streak').textContent = Math.max(profile.bestStreak || 0, profile.streak || 0);
  const totalDays = profile.practiceDays.length;
  $('#cal-total-days').textContent = totalDays;
  const daysLbl = $('#cal-days-label');
  if (daysLbl) daysLbl.textContent = totalDays === 1 ? 'day' : 'days';

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  $('#cal-month-label').textContent = `${monthNames[calMonth]} ${calYear}`;

  const calEl = $('#streak-calendar');
  calEl.innerHTML = '';

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayStr = getLocalDateStr();
  const practicedSet = new Set(profile.practiceDays);

  // Fixed 12-wide x 3-row (36 cells) calendar grid matching 12x12 mastery map width
  for (let day = 1; day <= 36; day++) {
    const cell = document.createElement('div');
    if (day <= daysInMonth) {
      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isPractised = practicedSet.has(dateStr);
      const isToday = dateStr === todayStr;

      cell.className = `cal-cell ${isPractised ? 'practised' : ''} ${isToday ? 'today' : ''}`;
      cell.textContent = isPractised ? `${day}★` : String(day);
      cell.title = isPractised ? `${dateStr}: Practised!` : dateStr;
    } else {
      cell.className = 'cal-cell empty';
      cell.setAttribute('aria-hidden', 'true');
    }
    calEl.appendChild(cell);
  }
}

function jumpCalendarToCurrentStreak(profile) {
  let target = new Date();
  if (profile && profile.streak > 0 && profile.lastPracticeDate) {
    const parts = profile.lastPracticeDate.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      target = new Date(parts[0], parts[1] - 1, parts[2]);
    }
  }
  calYear = target.getFullYear();
  calMonth = target.getMonth();
}

function renderProgress() {
  const profile = getActiveProfile(store);
  if (!profile) return;

  jumpCalendarToCurrentStreak(profile);
  renderStreakCalendar(profile);
  updateSyncUI(profile);

  // 12x12 Heatmap
  const hm = $('#mastery-heatmap');
  hm.innerHTML = '';

  const corner = document.createElement('div');
  corner.className = 'hm-cell hm-head';
  corner.textContent = '×';
  hm.appendChild(corner);

  for (let c = 1; c <= 12; c++) {
    const head = document.createElement('div');
    head.className = 'hm-cell hm-head';
    head.textContent = c;
    hm.appendChild(head);
  }

  for (let r = 1; r <= 12; r++) {
    const rowHead = document.createElement('div');
    rowHead.className = 'hm-cell hm-head';
    rowHead.textContent = r;
    hm.appendChild(rowHead);

    for (let c = 1; c <= 12; c++) {
      const lvl = getFactMasteryLevel(profile, r, c);
      const cell = document.createElement('div');
      cell.className = `hm-cell hm-${lvl}`;
      cell.textContent = r * c;
      cell.title = `${r} × ${c} = ${r * c} (${lvl})`;
      hm.appendChild(cell);
    }
  }

  // History list
  const histEl = $('#history-list');
  if (!profile.history.length) {
    histEl.innerHTML = `<p class="section-sub">No drills finished yet — do your first drill to see it here!</p>`;
  } else {
    histEl.innerHTML = profile.history
      .slice(0, 12)
      .map(
        (h) => `
        <div class="history-row">
          <div>
            <div>${h.tables.map((t) => `${t}×`).join(', ')} (${h.count} Qs)</div>
            <div class="history-meta">${h.date}</div>
          </div>
          <div style="text-align:right;">
            <div>⏱️ ${formatTime(h.timeSec)} &nbsp; 🎯 ${h.accuracy}%</div>
            <div class="history-meta">+${h.stars} ⭐</div>
          </div>
        </div>
      `
      )
      .join('');
  }
}

// ---------- Event Wiring ----------
function wireEvents() {
  // Bottom nav
  $$('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      playTap();
      setView(btn.dataset.view);
    });
  });

  // Sound toggle
  $('#sound-toggle').addEventListener('click', () => {
    const profile = getActiveProfile(store);
    if (!profile) return;
    profile.prefs.sound = !isSoundEnabled();
    setSoundEnabled(profile.prefs.sound);
    saveStore(store);
    $('#sound-toggle').textContent = isSoundEnabled() ? '🔊' : '🔇';
    if (isSoundEnabled()) playTap();
  });

  // Settings modal triggers
  $('#settings-btn').addEventListener('click', () => {
    playTap();
    openSettingsModal();
  });
  $('#drill-style-summary').addEventListener('click', () => {
    playTap();
    openSettingsModal();
  });
  const closeSettings = () => {
    playTap();
    $('#settings-modal').classList.add('hidden');
  };
  $('#close-settings-x').addEventListener('click', closeSettings);
  $('#close-settings-done').addEventListener('click', closeSettings);
  $('#settings-modal').addEventListener('click', (e) => {
    if (e.target === $('#settings-modal')) closeSettings();
  });

  // Calendar month navigation & jump to current streak
  $('#cal-jump-streak-btn').addEventListener('click', () => {
    playTap();
    const profile = getActiveProfile(store);
    if (!profile) return;
    jumpCalendarToCurrentStreak(profile);
    renderStreakCalendar(profile);
  });

  $('#cal-prev-btn').addEventListener('click', () => {
    playTap();
    calMonth -= 1;
    if (calMonth < 0) {
      calMonth = 11;
      calYear -= 1;
    }
    const profile = getActiveProfile(store);
    if (profile) renderStreakCalendar(profile);
  });
  $('#cal-next-btn').addEventListener('click', () => {
    playTap();
    calMonth += 1;
    if (calMonth > 11) {
      calMonth = 0;
      calYear += 1;
    }
    const profile = getActiveProfile(store);
    if (profile) renderStreakCalendar(profile);
  });

  // Profile button & modals
  $('#profile-btn').addEventListener('click', () => {
    playTap();
    openProfileModal(true);
  });

  $('#close-profile-modal').addEventListener('click', () => {
    playTap();
    $('#profile-modal').classList.add('hidden');
  });

  $('#profile-modal').addEventListener('click', (e) => {
    if (e.target === $('#profile-modal') && getActiveProfile(store)) {
      $('#profile-modal').classList.add('hidden');
    }
  });

  $('#open-create-profile-btn').addEventListener('click', () => {
    playTap();
    openCreateProfileModal(true);
  });

  $('#modal-load-sync-btn').addEventListener('click', async () => {
    playTap();
    const raw = window.prompt('Enter your Sync Code (e.g. KOALA-4829):');
    if (!raw) return;
    await linkAndPullSyncCode(raw);
  });

  $('#close-create-profile-modal').addEventListener('click', () => {
    playTap();
    $('#create-profile-modal').classList.add('hidden');
    openProfileModal(Boolean(getActiveProfile(store)));
  });

  // Home avatar click -> quick buddy picker
  $('#home-mascot-btn').addEventListener('click', () => {
    playTap();
    openBuddyPickerModal();
  });

  $('#close-buddy-picker-x').addEventListener('click', () => {
    playTap();
    $('#buddy-picker-modal').classList.add('hidden');
  });

  $('#buddy-picker-modal').addEventListener('click', (e) => {
    if (e.target === $('#buddy-picker-modal')) {
      $('#buddy-picker-modal').classList.add('hidden');
    }
  });

  $('#new-profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#profile-name-input').value.trim();
    if (!name) return;
    const starter = document.querySelector('input[name="starter-buddy"]:checked')?.value || 'ribbon_kitty';
    const profile = createProfileObject(name, starter);
    store.profiles[profile.id] = profile;
    store.activeProfileId = profile.id;
    saveStore(store);
    playUnlock();
    $('#create-profile-modal').classList.add('hidden');
    $('#profile-modal').classList.add('hidden');
    renderHeader();
    setView('home');
    showToast(`G'day ${profile.name}! Let's practise! 🎀`);
  });

  // Preset chips
  const presets = {
    starter: [2, 5, 10],
    middle: [3, 4, 11],
    tricky: [6, 7, 8, 9, 12],
    all: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  };
  $$('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const profile = getActiveProfile(store);
      if (!profile) return;
      playTap();
      profile.prefs.selectedTables = [...presets[btn.dataset.preset]];
      saveStore(store);
      renderHome();
    });
  });

  // Segmented options
  const bindSeg = (id, prefKey, isNum = false) => {
    $$(`#${id} .seg-btn`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const profile = getActiveProfile(store);
        if (!profile) return;
        playTap();
        profile.prefs[prefKey] = isNum ? Number(btn.dataset.value) : btn.dataset.value;
        saveStore(store);
        syncSegmented(`#${id}`, btn.dataset.value);
        updateStyleSummary(profile);
      });
    });
  };
  bindSeg('opt-order', 'order');
  bindSeg('opt-count', 'count', true);
  bindSeg('opt-mode', 'mode');
  bindSeg('opt-timer', 'timer');

  // Start drill
  $('#start-drill-btn').addEventListener('click', () => {
    playTap();
    startDrill();
  });

  // Exit drill
  $('#exit-drill-btn').addEventListener('click', () => {
    playTap();
    stopDrillTimer();
    clearTimeout(autoNextTimeout);
    drill = null;
    setView('home');
  });

  // On-screen numpad
  $('#numpad').addEventListener('click', (e) => {
    const keyBtn = e.target.closest('.num-key');
    if (!keyBtn) return;
    handleNumpadKey(keyBtn.dataset.key);
  });

  // Feedback Continue button
  $('#feedback-next-btn').addEventListener('click', () => {
    playTap();
    loadNextQuestion();
  });

  // Physical keyboard support during drill
  document.addEventListener('keydown', (e) => {
    if (activeView !== 'drill' || !drill) return;

    if (drill.locked) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        loadNextQuestion();
      }
      return;
    }

    if (drill.mode === 'type') {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleNumpadKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleNumpadKey('back');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleNumpadKey('enter');
      }
    }
  });

  // Results buttons
  $('#res-retry-btn').addEventListener('click', () => {
    playTap();
    startDrill();
  });
  $('#res-home-btn').addEventListener('click', () => {
    playTap();
    setView('home');
  });

  // Shop tabs
  $$('[data-shop-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playTap();
      activeShopTab = btn.dataset.shopTab;
      renderRewards();
    });
  });

  // Cloud Sync controls (Progress tab)
  $('#create-sync-code-btn').addEventListener('click', async () => {
    const profile = getActiveProfile(store);
    if (!profile) return;
    playTap();
    profile.syncCode = generateSyncCode();
    saveStore(store);
    lastSyncState = { status: 'syncing' };
    updateSyncUI(profile);

    const res = await pushProfileToCloud(profile);
    saveStore(store);
    lastSyncState = { status: res.status };
    updateSyncUI(profile);

    if (res.ok) {
      playUnlock();
      showToast(`☁️ Sync Code ready: ${profile.syncCode}`);
    } else {
      showToast(`Code ${profile.syncCode} created! ${res.message || ''}`);
    }
  });

  $('#copy-sync-code-btn').addEventListener('click', async () => {
    const profile = getActiveProfile(store);
    if (!profile || !profile.syncCode) return;
    playTap();
    try {
      await navigator.clipboard.writeText(profile.syncCode);
      showToast(`📋 Copied ${profile.syncCode}!`);
    } catch {
      window.prompt('Copy your Sync Code:', profile.syncCode);
    }
  });

  $('#sync-now-btn').addEventListener('click', async () => {
    const profile = getActiveProfile(store);
    if (!profile || !profile.syncCode) return;
    playTap();
    lastSyncState = { status: 'syncing' };
    updateSyncUI(profile);

    const pulledNewer = await pullLatestFromCloud(profile, { force: true, silent: false });
    if (pulledNewer) return;

    const res = await pushProfileToCloud(profile);
    saveStore(store);
    lastSyncState = { status: res.status };
    updateSyncUI(profile);

    if (res.ok) {
      showToast('☁️ Profile synced to the cloud!');
    } else {
      showToast(res.message || 'Saved locally');
    }
  });

  // Auto-pull latest progress when waking a background tab or refocusing the window
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const profile = getActiveProfile(store);
      if (profile && profile.syncCode) pullLatestFromCloud(profile);
    }
  });
  window.addEventListener('focus', () => {
    const profile = getActiveProfile(store);
    if (profile && profile.syncCode) pullLatestFromCloud(profile);
  });

  $('#link-sync-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#link-sync-input');
    const ok = await linkAndPullSyncCode(input.value);
    if (ok) input.value = '';
  });

  // Backup Export / Import
  $('#export-save-btn').addEventListener('click', async () => {
    const profile = getActiveProfile(store);
    if (!profile) return;
    const code = exportProfileCode(profile);
    try {
      await navigator.clipboard.writeText(code);
      showToast('📋 Backup code copied to clipboard!');
    } catch {
      window.prompt('Copy your backup code below:', code);
    }
  });

  $('#import-save-btn').addEventListener('click', () => {
    const code = window.prompt('Paste your backup code here:');
    if (!code) return;
    try {
      const imported = importProfileCode(code);
      store.profiles[imported.id] = imported;
      store.activeProfileId = imported.id;
      saveStore(store);
      renderHeader();
      setView('home');
      showToast(`✅ Restored profile for ${imported.name}!`);
    } catch {
      showToast('❌ That backup code did not look right.');
    }
  });
}

// ---------- Init ----------
function init() {
  wireEvents();
  const profile = getActiveProfile(store);
  if (!profile) {
    if (Object.keys(store.profiles).length > 0) {
      openProfileModal(false);
    } else {
      openCreateProfileModal(false);
    }
  } else {
    renderHeader();
    renderHome();
    if (profile.syncCode) {
      pullLatestFromCloud(profile, { force: true, silent: true });
    }
  }
}

init();
