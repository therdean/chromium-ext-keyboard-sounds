// Options Page Script - Modern UI with test sound
document.addEventListener('DOMContentLoaded', () => {
  const testButton = document.getElementById('testButton');
  const enableToggle = document.getElementById('enableToggle');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  const minLatency = document.getElementById('minLatency');
  const resetButton = document.getElementById('resetButton');
  const statusMessage = document.getElementById('statusMessage');

  // Test sound button
  testButton.addEventListener('click', () => {
    testButton.classList.add('playing');
    
    chrome.runtime.sendMessage({
      action: 'playSound',
      soundName: 'keypress'
    }, (response) => {
      setTimeout(() => {
        testButton.classList.remove('playing');
      }, 300);
    });
  });

  // Load current settings
  chrome.storage.sync.get(
    {
      enabled: true,
      volume: 0.5,
      minLatency: true
    },
    (result) => {
      enableToggle.checked = result.enabled;
      volumeSlider.value = Math.round(result.volume * 100);
      volumeValue.textContent = `${volumeSlider.value}%`;
      minLatency.checked = result.minLatency;
    }
  );

  // Handle enable/disable toggle
  enableToggle.addEventListener('change', (e) => {
    chrome.storage.sync.set({ enabled: e.target.checked });
    showStatus('Settings saved', 'success');
  });

  // Handle volume change
  volumeSlider.addEventListener('input', (e) => {
    const volume = e.target.value / 100;
    volumeValue.textContent = `${e.target.value}%`;
    chrome.storage.sync.set({ volume });
  });

  // Handle latency optimization toggle
  minLatency.addEventListener('change', (e) => {
    chrome.storage.sync.set({ minLatency: e.target.checked });
    showStatus('Settings saved', 'success');
  });

  // Handle reset button
  resetButton.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      chrome.storage.sync.set({
        enabled: true,
        volume: 0.5,
        minLatency: true
      });

      enableToggle.checked = true;
      volumeSlider.value = 50;
      volumeValue.textContent = '50%';
      minLatency.checked = true;

      showStatus('✨ Settings reset to defaults', 'success');
    }
  });

  // Helper function to show status message
  function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';

    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 3000);
  }

  // Listen for storage changes from other windows/popup
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'sync') {
      if (changes.enabled) {
        enableToggle.checked = changes.enabled.newValue;
      }
      if (changes.volume) {
        const vol = changes.volume.newValue;
        volumeSlider.value = Math.round(vol * 100);
        volumeValue.textContent = `${volumeSlider.value}%`;
      }
      if (changes.minLatency) {
        minLatency.checked = changes.minLatency.newValue;
      }
    }
  });
});
