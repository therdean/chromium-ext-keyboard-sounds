// Service Worker for Keyboard Sounds Extension
// Manages offscreen document for audio playback

let isEnabled = true;
let volume = 0.5;
let offscreenReady = false;

// Ensure offscreen document exists
async function ensureOffscreenDocument() {
  if (offscreenReady) {
    return;
  }

  try {
    const offscreenUrl = chrome.runtime.getURL('src/offscreen.html');
    
    // Check if offscreen document already exists
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT']
    });

    if (existingContexts.length > 0) {
      offscreenReady = true;
      return;
    }

    // Create offscreen document
    await chrome.offscreen.createDocument({
      url: offscreenUrl,
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play keyboard sound effects using Web Audio API'
    });
    offscreenReady = true;
    console.log('Service Worker: Offscreen document created');
  } catch (error) {
    console.error('Service Worker: Failed to create offscreen document:', error);
  }
}

// Load settings from storage
async function loadSettings() {
  try {
    const settings = await chrome.storage.sync.get(['enabled', 'volume']);
    isEnabled = settings.enabled !== false;
    volume = settings.volume ?? 0.5;
    console.log('Service Worker: Settings loaded', { isEnabled, volume });
  } catch (error) {
    console.error('Service Worker: Failed to load settings:', error);
  }
}

// Initialize on startup
(async () => {
  await loadSettings();
  await ensureOffscreenDocument();
  console.log('Service Worker: Initialization complete');
})();

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'playSound') {
    if (!isEnabled) {
      sendResponse({ success: true }); // Silently ignore if disabled
      return;
    }

    // Forward to offscreen document
    (async () => {
      try {
        await ensureOffscreenDocument();
        
        // First, ensure audio is loaded
        await chrome.runtime.sendMessage({
          action: 'loadAudio',
          soundName: 'keypress',
          url: chrome.runtime.getURL('assets/sounds/key-press.mp3.mp3')
        });
        
        // Then play it
        const response = await chrome.runtime.sendMessage({
          action: 'playSound',
          soundName: 'keypress'
        });
        sendResponse(response);
      } catch (error) {
        console.error('Failed to play sound:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true; // Keep channel open for async response
  } else if (request.action === 'setEnabled') {
    isEnabled = request.enabled;
    sendResponse({ success: true });
  } else if (request.action === 'setVolume') {
    volume = request.volume;
    // Forward to offscreen document
    (async () => {
      try {
        await ensureOffscreenDocument();
        await chrome.runtime.sendMessage({
          action: 'setVolume',
          volume: volume
        });
      } catch (error) {
        console.warn('Failed to set volume in offscreen:', error);
      }
    })();
    sendResponse({ success: true });
  } else if (request.action === 'getStatus') {
    sendResponse({
      isEnabled,
      volume,
      offscreenReady
    });
  }
});

// Handle storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync') {
    if (changes.enabled) {
      isEnabled = changes.enabled.newValue;
    }
    if (changes.volume) {
      volume = changes.volume.newValue;
      // Forward to offscreen document
      (async () => {
        try {
          await chrome.runtime.sendMessage({
            action: 'setVolume',
            volume: volume
          });
        } catch (error) {
          console.warn('Failed to update volume:', error);
        }
      })();
    }
  }
});
