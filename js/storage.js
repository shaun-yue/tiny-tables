const STORAGE_KEY = 'koala_times_v1';
const COOKIE_KEY = 'koala_times_active';

export function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateStr(d);
}

function setCookie(name, value, days = 365) {
  try {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors in restricted contexts
  }
}

function getCookie(name) {
  try {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  } catch {
    return null;
  }
}

export function createProfileObject(name, starterBuddy = 'ribbon_kitty') {
  const id = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  return {
    id,
    name: name.trim() || 'Mate',
    buddy: starterBuddy,
    hat: 'none',
    unlockedBuddies: ['ribbon_kitty', 'koala', 'quokka'],
    unlockedHats: ['none'],
    stars: 0,
    streak: 0,
    bestStreak: 0,
    lastPracticeDate: null,
    practiceDays: [],
    drillsToday: 0,
    drillsTodayDate: null,
    totalDrills: 0,
    perfectDrills: 0,
    badges: [],
    facts: {},
    bestTimes: {},
    history: [],
    syncCode: null,
    updatedAt: Date.now(),
    prefs: {
      selectedTables: [2, 5, 10],
      order: 'shuffled',
      count: 20,
      mode: 'type',
      timer: 'show',
      sound: true
    }
  };
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.profiles) {
        if (!parsed.activeProfileId) {
          const cookieId = getCookie(COOKIE_KEY);
          if (cookieId && parsed.profiles[cookieId]) {
            parsed.activeProfileId = cookieId;
          }
        }
        return parsed;
      }
    }
  } catch {
    // Fall through to empty store
  }
  return { activeProfileId: null, profiles: {} };
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (store.activeProfileId) {
      setCookie(COOKIE_KEY, store.activeProfileId, 365);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveProfile(store) {
  if (!store.activeProfileId || !store.profiles[store.activeProfileId]) {
    return null;
  }
  const profile = store.profiles[store.activeProfileId];
  refreshDailyState(profile);
  return profile;
}

export function refreshDailyState(profile) {
  const today = getLocalDateStr();
  const yesterday = getYesterdayDateStr();

  // Ensure free starter kawaii buddy is unlocked for existing profiles
  if (Array.isArray(profile.unlockedBuddies) && !profile.unlockedBuddies.includes('ribbon_kitty')) {
    profile.unlockedBuddies.unshift('ribbon_kitty');
  }
  if (typeof profile.bestStreak !== 'number') {
    profile.bestStreak = profile.streak || 0;
  }

  if (profile.drillsTodayDate !== today) {
    profile.drillsToday = 0;
    profile.drillsTodayDate = today;
  }

  if (profile.lastPracticeDate && profile.lastPracticeDate !== today && profile.lastPracticeDate !== yesterday) {
    profile.streak = 0;
  }
}

export function recordPracticeDay(profile) {
  const today = getLocalDateStr();
  const yesterday = getYesterdayDateStr();

  if (profile.drillsTodayDate !== today) {
    profile.drillsToday = 0;
    profile.drillsTodayDate = today;
  }
  profile.drillsToday += 1;

  if (profile.lastPracticeDate !== today) {
    if (profile.lastPracticeDate === yesterday) {
      profile.streak += 1;
    } else {
      profile.streak = 1;
    }
    profile.bestStreak = Math.max(profile.bestStreak || 0, profile.streak);
    profile.lastPracticeDate = today;
    if (!profile.practiceDays.includes(today)) {
      profile.practiceDays.push(today);
      if (profile.practiceDays.length > 365) {
        profile.practiceDays = profile.practiceDays.slice(-365);
      }
    }
  }
}

export function getFactMasteryLevel(profile, a, b) {
  const key = `${a}x${b}`;
  const stat = profile.facts[key];
  if (!stat || (stat.correct === 0 && stat.wrong === 0)) return 'none';
  if (stat.streak >= 3 && stat.correct >= 3) return 'master';
  if (stat.correct >= 2 && stat.correct >= stat.wrong) return 'good';
  return 'learning';
}

export function getTableStars(profile, tableNum) {
  let mastered = 0;
  let good = 0;
  for (let i = 1; i <= 12; i++) {
    const lvl = getFactMasteryLevel(profile, tableNum, i);
    if (lvl === 'master') mastered++;
    else if (lvl === 'good') good++;
  }
  if (mastered >= 10) return 3;
  if (mastered + good >= 7) return 2;
  if (mastered + good >= 3) return 1;
  return 0;
}

export function exportProfileCode(profile) {
  const json = JSON.stringify(profile);
  return btoa(unescape(encodeURIComponent(json)));
}

export function importProfileCode(code) {
  const json = decodeURIComponent(escape(atob(code.trim())));
  const obj = JSON.parse(json);
  if (!obj || typeof obj !== 'object' || !obj.name || !obj.prefs) {
    throw new Error('Invalid backup code');
  }
  return obj;
}
