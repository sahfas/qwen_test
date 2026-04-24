// Background service worker for the Smart Form Filler extension

// Initialize storage with default config on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default configuration
    const defaultConfig = {
      fillData: {
        text: {
          firstName: "John",
          lastName: "Doe",
          email: "john.doe@example.com",
          phone: "+1-555-0123",
          address: "123 Main Street",
          city: "New York",
          state: "NY",
          zipCode: "10001",
          country: "United States",
          company: "Acme Corp",
          jobTitle: "Software Engineer",
          username: "johndoe123",
          password: "SecurePass123!",
          website: "https://example.com"
        },
        numbers: {
          age: "28",
          quantity: "1",
          price: "99.99"
        },
        dates: {
          birthdate: "1995-06-15",
          startDate: "2024-01-01",
          endDate: "2024-12-31"
        },
        selects: {
          gender: "male",
          country: "US",
          month: "01",
          year: "1995"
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

    chrome.storage.sync.set({ config: defaultConfig }, () => {
      console.log('Smart Form Filler: Default configuration set');
    });
  }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getConfig') {
    chrome.storage.sync.get(['config'], (result) => {
      sendResponse({ config: result.config });
    });
    return true; // Keep message channel open for async response
  }

  if (request.action === 'updateConfig') {
    chrome.storage.sync.set({ config: request.config }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'fillForm') {
    // Forward to content script
    chrome.tabs.sendMessage(sender.tab.id, request, (response) => {
      sendResponse(response);
    });
    return true;
  }

  if (request.action === 'getOpenAIStatus') {
    chrome.storage.sync.get(['config'], (result) => {
      const config = result.config;
      sendResponse({
        enabled: config?.openAI?.enabled || false,
        hasApiKey: !!(config?.openAI?.apiKey && config.openAI.apiKey.trim() !== '')
      });
    });
    return true;
  }
});

// Handle context menu for form filling (optional feature)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'fillForm',
    title: 'Fill This Form',
    contexts: ['editable']
  }, () => {
    if (chrome.runtime.lastError) {
      // Context menu might already exist
      console.log('Context menu already exists or not available');
    }
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'fillForm') {
    chrome.tabs.sendMessage(tab.id, { action: 'fillForm' }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('Error sending message to content script');
      }
    });
  }
});

console.log('Smart Form Filler background service worker initialized');
