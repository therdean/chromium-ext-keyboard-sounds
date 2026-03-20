// Content Script for Keyboard Sounds
// Detects keyboard events in text input fields and requests sound playback

let soundEnabled = true;

// Check if element is a text input field
function isTextInputField(element) {
  if (!element) return false;

  const tagName = element.tagName.toLowerCase();

  // Standard text input and textarea elements
  if (tagName === 'textarea') return true;
  if (tagName === 'input') {
    const type = element.type.toLowerCase();
    // Allow text-like input types
    return ['text', 'email', 'password', 'search', 'tel', 'url', 'number'].includes(type);
  }

  // Contenteditable elements (like Google Docs, Gmail)
  if (element.contentEditable === 'true' || element.contentEditable === '') {
    return true;
  }

  // Check for contenteditable ancestors
  let parent = element.parentElement;
  while (parent) {
    if (parent.contentEditable === 'true' || parent.contentEditable === '') {
      return true;
    }
    parent = parent.parentElement;
  }

  return false;
}

// Handle keypress event
function handleKeyPress(event) {
  // Don't trigger on modifier keys, Tab, Enter, Backspace, etc.
  if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) {
    return;
  }

  // Exclude special keys
  const specialKeys = [
    'Enter', 'Backspace', 'Delete', 'Escape', 'Tab', 'ArrowUp', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Insert',
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'
  ];

  if (specialKeys.includes(event.key)) {
    return;
  }

  const target = event.target;

  // Check if this is a text input field
  if (!isTextInputField(target)) {
    return;
  }

  if (!soundEnabled) {
    return;
  }

  // Request sound playback from background service worker
  chrome.runtime.sendMessage(
    {
      action: 'playSound',
      soundName: 'keypress'
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error('Failed to play sound:', chrome.runtime.lastError);
      }
    }
  );
}

// Load settings and update sound enabled state
async function loadSettings() {
  try {
    const settings = await chrome.storage.sync.get('enabled');
    soundEnabled = settings.enabled !== false;
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

// Listen for storage changes (real-time settings update)
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync' && changes.enabled) {
    soundEnabled = changes.enabled.newValue;
  }
});

// Initialize
loadSettings();

// Attach keypress listener to document
document.addEventListener('keypress', handleKeyPress, true);

// For dynamic content (elements added after page load), we need event delegation
// This is handled by the global listener above with 'true' for capture phase

console.log('Keyboard Sounds: Content script initialized');

// Listen for messages from other scripts (e.g., popup)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'setEnabled') {
    soundEnabled = request.enabled;
    sendResponse({ success: true });
  }
});
