let maxScrollDepth = 0;
let lastReportedDepth = 0;
let lastActivityTime = Date.now();

// Track scroll depth
function updateScrollDepth() {
  const scrollTop = window.scrollY;
  const viewportHeight = window.innerHeight;
  const documentHeight = document.documentElement.scrollHeight;

  const depth = Math.min(100, Math.floor(
    ((scrollTop + viewportHeight) / documentHeight) * 100
  ));

  if (depth > maxScrollDepth) {
    maxScrollDepth = depth;

    // Report milestones (25%, 50%, 75%, 100%)
    const milestones = [25, 50, 75, 100];
    if (milestones.includes(depth) && depth > lastReportedDepth) {
      reportScrollDepth(depth);
      lastReportedDepth = depth;
    }
  }

  // Update activity time
  lastActivityTime = Date.now();
}

// Report scroll depth to background
function reportScrollDepth(depth) {
  chrome.runtime.sendMessage({
    type: 'SCROLL_DEPTH',
    depth: depth,
    url: window.location.href
  });
}

// Report visibility changes
function reportVisibilityChange() {
  const visible = document.visibilityState === 'visible';
  chrome.runtime.sendMessage({
    type: 'VISIBILITY_CHANGE',
    visible: visible,
    url: window.location.href
  });

  if (visible) {
    // Reset activity time when tab becomes visible
    lastActivityTime = Date.now();
  }
}

// Track user activity (mouse, keyboard)
function trackUserActivity() {
  lastActivityTime = Date.now();
}

// Throttled scroll handler
let scrollTimeout;
function throttledScrollUpdate() {
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(updateScrollDepth, 100);
}

// Event listeners
window.addEventListener('scroll', throttledScrollUpdate, { passive: true });
document.addEventListener('visibilitychange', reportVisibilityChange);

// Track mouse activity
document.addEventListener('mousemove', trackUserActivity, { passive: true });
document.addEventListener('mousedown', trackUserActivity, { passive: true });

// Track keyboard activity (but not the actual keys)
document.addEventListener('keydown', trackUserActivity, { passive: true });

// Report final scroll depth on page unload
window.addEventListener('beforeunload', () => {
  if (maxScrollDepth > lastReportedDepth) {
    chrome.runtime.sendMessage({
      type: 'SCROLL_DEPTH',
      depth: maxScrollDepth,
      url: window.location.href
    });
  }
});

// Initial scroll depth check
setTimeout(updateScrollDepth, 1000);

// Periodic activity reporting (every 30 seconds)
setInterval(() => {
  const timeSinceActivity = Date.now() - lastActivityTime;
  // Could send activity status to background if needed
}, 30000);