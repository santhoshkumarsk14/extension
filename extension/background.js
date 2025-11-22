// State management
let currentSession = null;
let tabSwitchCount = 0;
let isIdle = false;
let todayQueue = [];
let settings = {
  idle_timeout_seconds: 120,
  local_only_mode: false,
  ignored_domains: []
};

// Utility functions
function extractDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function isIgnoredUrl(url) {
  const domain = extractDomain(url);
  return settings.ignored_domains.includes(domain);
}

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

// Session management
async function handleTabChange(tab) {
  // 1. End current session
  if (currentSession) {
    await endSession(currentSession);
  }

  // 2. Increment tab switch counter
  tabSwitchCount++;

  // 3. Start new session
  if (tab.url && !isIgnoredUrl(tab.url)) {
    currentSession = {
      url: tab.url,
      domain: extractDomain(tab.url),
      title: tab.title,
      startedAt: Date.now(),
      tabSwitchesDuring: 0,
      activeSeconds: 0,
      idleSeconds: 0
    };
  }
}

async function endSession(session) {
  const endedAt = Date.now();
  const duration = Math.floor((endedAt - session.startedAt) / 1000);

  const activity = {
    url: session.url,
    domain: session.domain,
    page_title: session.title,
    started_at: new Date(session.startedAt).toISOString(),
    ended_at: new Date(endedAt).toISOString(),
    duration_seconds: duration,
    active_seconds: duration - session.idleSeconds,
    idle_seconds: session.idleSeconds,
    tab_switches_during: session.tabSwitchesDuring,
    date: getTodayDate()
  };

  // Add to queue
  await addToQueue(activity);
}

async function addToQueue(activity) {
  todayQueue.push(activity);

  // Store in local storage
  await chrome.storage.local.set({
    todayQueue: todayQueue
  });

  // Sync if not in local-only mode
  if (!settings.local_only_mode) {
    await syncToSupabase();
  }
}

async function pauseCurrentSession() {
  if (currentSession) {
    currentSession.idleStartTime = Date.now();
    isIdle = true;
  }
}

async function resumeCurrentSession() {
  if (currentSession && currentSession.idleStartTime) {
    const idleDuration = Math.floor((Date.now() - currentSession.idleStartTime) / 1000);
    currentSession.idleSeconds += idleDuration;
    delete currentSession.idleStartTime;
  }
  isIdle = false;
}

// Sync to Supabase
async function syncToSupabase() {
  console.log('[SYNC] Starting sync process');
  try {
    // Get auth token from storage
    const { authToken } = await chrome.storage.local.get('authToken');
    if (!authToken) {
      console.log('[SYNC] No auth token found, skipping sync');
      return;
    }
    console.log('[SYNC] Auth token found');

    // Get unsynced activities
    const unsynced = todayQueue.filter(activity => !activity.synced);
    console.log(`[SYNC] Found ${unsynced.length} unsynced activities`);

    if (unsynced.length === 0) return;

    // Send to Supabase
    console.log('[SYNC] Sending activities to Supabase');
    const response = await fetch('https://hwacqqxbkyuigrmplhaj.supabase.co/functions/v1/sync-activities', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ activities: unsynced })
    });

    console.log(`[SYNC] Response status: ${response.status}`);

    if (response.ok) {
      console.log('[SYNC] Sync successful, marking activities as synced');
      // Mark as synced
      unsynced.forEach(activity => activity.synced = true);
      await chrome.storage.local.set({ todayQueue });

      // Store last sync time
      await chrome.storage.local.set({ lastSyncTime: Date.now() });

      // Update device last_sync_at
      await updateDeviceSyncTime();
      console.log('[SYNC] Sync completed successfully');
    } else {
      const errorText = await response.text();
      console.error('[SYNC] Sync failed with response:', errorText);
    }
  } catch (error) {
    console.error('[SYNC] Sync failed with error:', error);
  }
}

async function updateDeviceSyncTime() {
  try {
    const { authToken } = await chrome.storage.local.get('authToken');
    await fetch('https://hwacqqxbkyuigrmplhaj.supabase.co/functions/v1/update-device-sync', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
  } catch (error) {
    console.error('Device sync update failed:', error);
  }
}

// Daily reset
async function resetDailyData() {
  tabSwitchCount = 0;
  todayQueue = [];
  await chrome.storage.local.set({
    todayQueue: [],
    tabSwitchCount: 0
  });

  // Trigger daily report generation if Pro user
  await generateDailyReport();
}

async function generateDailyReport() {
  try {
    const { authToken } = await chrome.storage.local.get('authToken');
    if (!authToken) return;

    await fetch('https://hwacqqxbkyuigrmplhaj.supabase.co/functions/v1/generate-daily-report', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
  } catch (error) {
    console.error('Report generation failed:', error);
  }
}

// Event listeners
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  await handleTabChange(tab);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.active) {
    await handleTabChange(tab);
  }
});

chrome.idle.onStateChanged.addListener((state) => {
  if (state === 'idle' || state === 'locked') {
    pauseCurrentSession();
  } else if (state === 'active') {
    resumeCurrentSession();
  }
});

// Sync alarm (every 5 minutes)
chrome.alarms.create('sync', { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'sync') {
    syncToSupabase();
  }
});

// Daily reset alarm (midnight)
chrome.alarms.create('dailyReset', {
  when: getNextMidnight(),
  periodInMinutes: 24 * 60
});

function getNextMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime();
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReset') {
    resetDailyData();
  }
});

// Message handling
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GET_TODAY_STATS':
      sendResponse({
        totalTracked: todayQueue.reduce((sum, a) => sum + a.duration_seconds, 0),
        tabSwitches: tabSwitchCount,
        activities: todayQueue.length
      });
      break;

    case 'GET_CURRENT_SESSION':
      sendResponse(currentSession);
      break;

    case 'FORCE_SYNC':
      syncToSupabase();
      sendResponse({ success: true });
      break;

    case 'UPDATE_SETTINGS':
      settings = { ...settings, ...message.settings };
      chrome.storage.local.set({ settings });
      sendResponse({ success: true });
      break;

    case 'USER_LOGGED_IN':
      chrome.storage.local.set({ authToken: message.token });
      sendResponse({ success: true });
      break;

    case 'USER_LOGGED_OUT':
      chrome.storage.local.set({ authToken: null });
      sendResponse({ success: true });
      break;

    case 'SCROLL_DEPTH':
      // Update current session with scroll depth
      if (currentSession) {
        currentSession.scrollDepth = message.depth;
      }
      break;

    case 'VISIBILITY_CHANGE':
      // Handle visibility changes if needed
      break;
  }
});

// Initialize on startup
chrome.runtime.onStartup.addListener(async () => {
  // Load settings and queue from storage
  const data = await chrome.storage.local.get(['settings', 'todayQueue', 'tabSwitchCount']);
  settings = { ...settings, ...data.settings };
  todayQueue = data.todayQueue || [];
  tabSwitchCount = data.tabSwitchCount || 0;
});

chrome.runtime.onInstalled.addListener(async () => {
  // Set default settings
  await chrome.storage.local.set({
    settings: settings,
    todayQueue: [],
    tabSwitchCount: 0
  });
});