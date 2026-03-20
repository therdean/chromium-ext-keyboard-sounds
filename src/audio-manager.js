// Web Audio API utilities for keyboard sound playback
class AudioManager {
  constructor() {
    this.audioContext = null;
    this.audioBuffers = {};
    this.isEnabled = true;
    this.volume = 0.5;
    this.isInitialized = false;
    
    this.initializeAudioContext();
    this.loadSettings();
  }

  initializeAudioContext() {
    if (!this.audioContext) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioContext = new AudioContext();
        this.isInitialized = true;
        console.log('AudioContext initialized successfully');
      } catch (error) {
        console.error('Web Audio API not supported:', error);
        this.isInitialized = false;
      }
    }
  }

  async loadSettings() {
    try {
      const settings = await chrome.storage.sync.get(['enabled', 'volume']);
      this.isEnabled = settings.enabled !== false;
      this.volume = settings.volume ?? 0.5;
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async loadAudioBuffer(name, arrayBuffer) {
    if (!this.isInitialized) {
      console.error('AudioContext not initialized');
      return;
    }

    try {
      const decodedAudio = await this.audioContext.decodeAudioData(
        arrayBuffer.slice(0)
      );
      this.audioBuffers[name] = decodedAudio;
      console.log(`Audio buffer loaded: ${name}`);
    } catch (error) {
      console.error(`Failed to decode audio ${name}:`, error);
    }
  }

  playSound(soundName) {
    if (!this.isEnabled || !this.isInitialized) {
      return;
    }

    const buffer = this.audioBuffers[soundName];
    if (!buffer) {
      console.warn(`Sound not found: ${soundName}`);
      return;
    }

    try {
      // Resume audioContext if suspended (required in some browsers)
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();

      source.buffer = buffer;
      gainNode.gain.value = this.volume;

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(0);
    } catch (error) {
      console.error(`Failed to play sound ${soundName}:`, error);
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    chrome.storage.sync.set({ volume: this.volume });
  }

  setEnabled(enabled) {
    this.isEnabled = enabled;
    chrome.storage.sync.set({ enabled: this.isEnabled });
  }

  isReady() {
    return this.isInitialized;
  }

  getVolume() {
    return this.volume;
  }

  isAudioEnabled() {
    return this.isEnabled;
  }
}

// Create global audio manager instance
const audioManager = new AudioManager();
