// Offscreen Document - Handles Web Audio API playback
// Service Workers can't access AudioContext, so we use an offscreen document

let audioContext = null;
let audioBuffers = {};
let volume = 0.5;

// Initialize audio context
function initAudioContext() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      console.log('Offscreen: AudioContext initialized');
    } catch (error) {
      console.error('Offscreen: Failed to initialize AudioContext:', error);
    }
  }
}

// Load and decode audio file
async function loadAudioFile(soundName, url) {
  if (!audioContext) {
    initAudioContext();
  }

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch audio: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const decodedAudio = await audioContext.decodeAudioData(arrayBuffer);
    audioBuffers[soundName] = decodedAudio;
    console.log(`Offscreen: Audio loaded - ${soundName}`);
  } catch (error) {
    console.error(`Offscreen: Failed to load audio ${soundName}:`, error);
  }
}

// Play sound by name
async function playSound(soundName) {
  if (!audioContext) {
    return;
  }

  const buffer = audioBuffers[soundName];
  if (!buffer) {
    console.warn(`Offscreen: Sound not found - ${soundName}`);
    return;
  }

  try {
    // Resume context if suspended
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    const source = audioContext.createBufferSource();
    const gainNode = audioContext.createGain();

    source.buffer = buffer;
    gainNode.gain.value = volume;

    source.connect(gainNode);
    gainNode.connect(audioContext.destination);

    source.start(0);
    console.log(`Offscreen: Playing sound - ${soundName}`);
  } catch (error) {
    console.error(`Offscreen: Failed to play sound ${soundName}:`, error);
  }
}

// Initialize on startup
initAudioContext();

// Listen for messages from service worker
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'playSound') {
    playSound(request.soundName)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  } else if (request.action === 'loadAudio') {
    loadAudioFile(request.soundName, request.url)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  } else if (request.action === 'setVolume') {
    volume = request.volume;
    sendResponse({ success: true });
  }
});
