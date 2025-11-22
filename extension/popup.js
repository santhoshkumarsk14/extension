// Popup state
let isLoggedIn = false;
let isTracking = true;
let currentStats = null;
let currentSession = null;
let lastSyncTime = null;

// DOM elements
const app = document.getElementById('app');

// Initialize popup
async function init() {
  try {
    // Check auth status
    const { authToken } = await chrome.storage.local.get('authToken');
    isLoggedIn = !!authToken;

    // Get current stats
    const response = await chrome.runtime.sendMessage({ type: 'GET_TODAY_STATS' });
    currentStats = response;

    // Get current session
    const sessionResponse = await chrome.runtime.sendMessage({ type: 'GET_CURRENT_SESSION' });
    currentSession = sessionResponse;

    // Get settings
    const { settings } = await chrome.storage.local.get('settings');
    isTracking = settings ? !settings.paused : true;

    // Get last sync time
    const { lastSyncTime: storedLastSyncTime } = await chrome.storage.local.get('lastSyncTime');
    lastSyncTime = storedLastSyncTime;

    render();
  } catch (error) {
    console.error('Init error:', error);
    renderError();
  }
}

// Render functions
function render() {
  if (!isLoggedIn) {
    renderAuthPrompt();
  } else {
    renderMainView();
  }
}

function renderAuthPrompt() {
  app.innerHTML = `
    <div class="header">
      <h1>AI Browser Activity Analyzer</h1>
    </div>
    <div class="content">
      <div class="auth-prompt">
        <h2>Welcome!</h2>
        <p>Sign in to sync your data and get AI-powered insights.</p>
        <div class="actions">
          <button class="btn btn-primary" onclick="openDashboard()">
            Sign In
          </button>
        </div>
        <p style="font-size: 12px; color: #6c757d; margin-top: 12px;">
          Or use locally without signing in
        </p>
      </div>
    </div>
  `;
}

function renderMainView() {
  const totalTracked = formatDuration(currentStats?.totalTracked || 0);
  const tabSwitches = currentStats?.tabSwitches || 0;
  const activities = currentStats?.activities || 0;

  app.innerHTML = `
    <div class="header">
      <h1>AI Browser Activity Analyzer</h1>
    </div>
    <div class="content">
      ${renderCurrentSession()}
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-value">${totalTracked}</span>
          <div class="stat-label">Tracked Today</div>
        </div>
        <div class="stat-card">
          <span class="stat-value">${tabSwitches}</span>
          <div class="stat-label">Tab Switches</div>
        </div>
        <div class="stat-card">
          <span class="stat-value">${activities}</span>
          <div class="stat-label">Sites Visited</div>
        </div>
        <div class="stat-card">
          <span class="stat-value">${isTracking ? 'ON' : 'OFF'}</span>
          <div class="stat-label">Tracking</div>
        </div>
      </div>

      <div class="actions">
        <button class="btn btn-primary" onclick="openDashboard()">
          Open Dashboard
        </button>
        <button class="btn btn-secondary" onclick="toggleTracking()">
          ${isTracking ? 'Pause' : 'Resume'}
        </button>
      </div>

      <div class="status">
        Last synced: ${getLastSyncTime()}
      </div>
    </div>
  `;
}

function renderCurrentSession() {
  if (!currentSession) {
    return '';
  }

  const duration = Math.floor((Date.now() - currentSession.startedAt) / 1000);
  const formattedDuration = formatDuration(duration);

  return `
    <div class="current-session">
      <div class="session-title">Currently on ${currentSession.domain}</div>
      <div class="session-time">${formattedDuration}</div>
    </div>
  `;
}

function renderError() {
  app.innerHTML = `
    <div class="header">
      <h1>AI Browser Activity Analyzer</h1>
    </div>
    <div class="content">
      <div class="auth-prompt">
        <h2>Error</h2>
        <p>Unable to load extension data.</p>
        <div class="actions">
          <button class="btn btn-primary" onclick="window.location.reload()">
            Retry
          </button>
        </div>
      </div>
    </div>
  `;
}

// Utility functions
function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function getLastSyncTime() {
  if (!lastSyncTime) return 'Never';

  const now = Date.now();
  const diff = now - lastSyncTime;
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

// Action handlers
function openDashboard() {
  chrome.tabs.create({
    url: 'https://your-dashboard-url.com/dashboard' // Replace with actual deployed URL
  });
  window.close();
}

async function toggleTracking() {
  isTracking = !isTracking;

  // Update settings
  const { settings } = await chrome.storage.local.get('settings');
  const newSettings = { ...settings, paused: !isTracking };
  await chrome.storage.local.set({ settings: newSettings });

  // Notify background script
  await chrome.runtime.sendMessage({
    type: 'UPDATE_SETTINGS',
    settings: newSettings
  });

  render();
}

// Initialize when popup opens
document.addEventListener('DOMContentLoaded', init);