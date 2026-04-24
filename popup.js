// Popup script for Smart Form Filler extension

document.addEventListener('DOMContentLoaded', async () => {
  // Load current configuration
  await loadConfig();
  
  // Setup event listeners
  setupEventListeners();
});

async function loadConfig() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['config'], (result) => {
      const config = result.config || getDefaultConfig();
      populateForm(config);
      resolve();
    });
  });
}

function getDefaultConfig() {
  return {
    fillData: {
      text: {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
        phone: "+1-555-0123"
      }
    },
    openAI: {
      apiKey: "",
      model: "gpt-4o-mini",
      enabled: true
    },
    settings: {
      autoFill: false,
      highlightFields: true,
      showNotifications: true
    }
  };
}

function populateForm(config) {
  // Settings
  document.getElementById('autoFill').checked = config.settings.autoFill || false;
  document.getElementById('highlightFields').checked = config.settings.highlightFields !== false;
  document.getElementById('showNotifications').checked = config.settings.showNotifications !== false;
  
  // OpenAI Settings
  document.getElementById('enableOpenAI').checked = config.openAI.enabled || false;
  document.getElementById('apiKey').value = config.openAI.apiKey || '';
  document.getElementById('model').value = config.openAI.model || 'gpt-4o-mini';
  
  // Update API key status
  updateAPIKeyStatus(config.openAI.apiKey);
  
  // Default Data
  if (config.fillData && config.fillData.text) {
    document.getElementById('firstName').value = config.fillData.text.firstName || '';
    document.getElementById('lastName').value = config.fillData.text.lastName || '';
    document.getElementById('email').value = config.fillData.text.email || '';
    document.getElementById('phone').value = config.fillData.text.phone || '';
  }
}

function setupEventListeners() {
  // Fill Form Button
  document.getElementById('fillFormBtn').addEventListener('click', async () => {
    const btn = document.getElementById('fillFormBtn');
    const originalText = btn.textContent;
    btn.innerHTML = '<span class="loading"></span>Filling...';
    btn.disabled = true;
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'fillForm' });
      
      if (response && response.success) {
        showStatus('Form filled successfully!', 'success');
      } else {
        showStatus('Failed to fill form. Make sure you\'re on a page with a form.', 'error');
      }
    } catch (error) {
      console.error('Error filling form:', error);
      showStatus('Error: Could not communicate with the page. Refresh and try again.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
  
  // Clear Form Button
  document.getElementById('clearFormBtn').addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.sendMessage(tab.id, { action: 'clearForm' });
      showStatus('Form cleared!', 'success');
    } catch (error) {
      showStatus('Could not clear form', 'error');
    }
  });
  
  // Settings Change Listeners
  document.getElementById('autoFill').addEventListener('change', saveSettings);
  document.getElementById('highlightFields').addEventListener('change', saveSettings);
  document.getElementById('showNotifications').addEventListener('change', saveSettings);
  
  // OpenAI Settings
  document.getElementById('enableOpenAI').addEventListener('change', saveOpenAISettings);
  document.getElementById('apiKey').addEventListener('change', saveOpenAISettings);
  document.getElementById('apiKey').addEventListener('input', (e) => {
    updateAPIKeyStatus(e.target.value);
  });
  document.getElementById('model').addEventListener('change', saveOpenAISettings);
  
  // Save Default Data
  document.getElementById('saveDataBtn').addEventListener('click', saveDefaultData);
  
  // Collapsible Sections
  document.getElementById('openAISettings').addEventListener('click', function() {
    const content = document.getElementById('openAIContent');
    this.classList.toggle('collapsed');
    content.classList.toggle('collapsed');
  });
  
  document.getElementById('dataSettings').addEventListener('click', function() {
    const content = document.getElementById('dataContent');
    this.classList.toggle('collapsed');
    content.classList.toggle('collapsed');
  });
}

function updateAPIKeyStatus(apiKey) {
  const indicator = document.getElementById('apiKeyIndicator');
  const statusText = document.getElementById('apiKeyStatus');
  
  if (apiKey && apiKey.trim().length > 0) {
    indicator.className = 'status-indicator active';
    statusText.textContent = 'API Key configured';
  } else {
    indicator.className = 'status-indicator inactive';
    statusText.textContent = 'Not configured';
  }
}

async function saveSettings() {
  const config = await getCurrentConfig();
  
  config.settings.autoFill = document.getElementById('autoFill').checked;
  config.settings.highlightFields = document.getElementById('highlightFields').checked;
  config.settings.showNotifications = document.getElementById('showNotifications').checked;
  
  await chrome.storage.sync.set({ config });
  showStatus('Settings saved!', 'success', 1500);
}

async function saveOpenAISettings() {
  const config = await getCurrentConfig();
  
  config.openAI.enabled = document.getElementById('enableOpenAI').checked;
  config.openAI.apiKey = document.getElementById('apiKey').value.trim();
  config.openAI.model = document.getElementById('model').value;
  
  await chrome.storage.sync.set({ config });
  updateAPIKeyStatus(config.openAI.apiKey);
  showStatus('OpenAI settings saved!', 'success', 1500);
}

async function saveDefaultData() {
  const config = await getCurrentConfig();
  
  if (!config.fillData) {
    config.fillData = {};
  }
  if (!config.fillData.text) {
    config.fillData.text = {};
  }
  
  config.fillData.text.firstName = document.getElementById('firstName').value.trim();
  config.fillData.text.lastName = document.getElementById('lastName').value.trim();
  config.fillData.text.email = document.getElementById('email').value.trim();
  config.fillData.text.phone = document.getElementById('phone').value.trim();
  
  await chrome.storage.sync.set({ config });
  
  const statusEl = document.getElementById('dataStatus');
  statusEl.textContent = 'Default data saved!';
  statusEl.className = 'status success';
  statusEl.style.display = 'block';
  
  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 2000);
}

async function getCurrentConfig() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['config'], (result) => {
      resolve(result.config || getDefaultConfig());
    });
  });
}

function showStatus(message, type = 'info', duration = 3000) {
  // Create or get status element
  let statusEl = document.getElementById('popupStatus');
  
  if (!statusEl) {
    statusEl = document.createElement('div');
    statusEl.id = 'popupStatus';
    statusEl.style.cssText = `
      position: fixed;
      bottom: 60px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      border-radius: 5px;
      font-size: 13px;
      z-index: 1000;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    `;
    document.body.appendChild(statusEl);
  }
  
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
  statusEl.style.display = 'block';
  
  setTimeout(() => {
    statusEl.style.display = 'none';
  }, duration);
}
