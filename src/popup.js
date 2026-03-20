// Popup Script - Modern UI with test sound
document.addEventListener('DOMContentLoaded', () => {
  const testButton = document.getElementById('testButton');
  const enableToggle = document.getElementById('enableToggle');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  const openSettingsBtn = document.getElementById('openSettings');
  const statusText = document.getElementById('statusText');

  // Test sound button
  testButton.addEventListener('click', () => {
    testButton.classList.add('playing');
    
    // First ensure audio is loaded, then play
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
  chrome.storage.sync.get(['enabled', 'volume'], (result) => {
    enableToggle.checked = result.enabled !== false;
    const volume = result.volume ?? 0.5;
    volumeSlider.value = Math.round(volume * 100);
    volumeValue.textContent = `${volumeSlider.value}%`;
    updateStatus();
  });

  // Handle enable/disable toggle
  enableToggle.addEventListener('change', (e) => {
    const enabled = e.target.checked;
    chrome.storage.sync.set({ enabled });

    // Send message to all content scripts
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(
          tab.id,
          { action: 'setEnabled', enabled },
          () => {
            if (chrome.runtime.lastError) {
              // Silently ignore
            }
          }
        );
      });
    });

    updateStatus();
  });

  // Handle volume change
  volumeSlider.addEventListener('input', (e) => {
    const volume = e.target.value / 100;
    volumeValue.textContent = `${e.target.value}%`;
    chrome.storage.sync.set({ volume });

    // Send message to service worker
    chrome.runtime.sendMessage({
      action: 'setVolume',
      volume
    });
  });

  // Open settings page
  openSettingsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
    window.close();
  });

  // Update status display
  function updateStatus() {
    if (enableToggle.checked) {
      statusText.textContent = '✅ Sounds enabled';
      statusText.style.color = '#10b981';
    } else {
      statusText.textContent = '🔇 Sounds disabled';
      statusText.style.color = '#8b5cf6';
    }
  }

  // Listen for storage changes to update UI
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.enabled) {
      enableToggle.checked = changes.enabled.newValue;
      updateStatus();
    }
    if (changes.volume) {
      const vol = changes.volume.newValue;
      volumeSlider.value = Math.round(vol * 100);
      volumeValue.textContent = `${volumeSlider.value}%`;
    }
  });
});
