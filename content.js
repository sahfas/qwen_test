// Content script for form filling with OpenAI fallback

class SmartFormFiller {
  constructor() {
    this.config = null;
    this.fillAttempts = new Map();
    this.maxRetries = 2;
  }

  async init() {
    await this.loadConfig();
    this.setupEventListeners();
    
    // Auto-fill if enabled
    if (this.config.settings.autoFill) {
      setTimeout(() => this.fillAllForms(), 1000);
    }
  }

  async loadConfig() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['config'], (result) => {
        if (result.config) {
          this.config = result.config;
        } else {
          // Default config
          this.config = {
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
        resolve();
      });
    });
  }

  setupEventListeners() {
    // Listen for messages from popup or background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'fillForm') {
        this.fillAllForms().then(() => sendResponse({ success: true }));
      } else if (request.action === 'fillField') {
        this.fillSpecificField(request.field).then(() => sendResponse({ success: true }));
      } else if (request.action === 'getConfig') {
        sendResponse({ config: this.config });
      }
      return true;
    });
  }

  getAllFormFields() {
    const fields = [];
    
    // Get all input elements
    const inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"])');
    const selects = document.querySelectorAll('select');
    const textareas = document.querySelectorAll('textarea');

    inputs.forEach(input => {
      if (!input.disabled && !input.readOnly) {
        fields.push({
          element: input,
          type: input.type,
          name: input.name,
          id: input.id,
          placeholder: input.placeholder,
          label: this.getFieldLabel(input),
          value: input.value,
          required: input.required
        });
      }
    });

    selects.forEach(select => {
      if (!select.disabled) {
        fields.push({
          element: select,
          type: 'select',
          name: select.name,
          id: select.id,
          label: this.getFieldLabel(select),
          options: Array.from(select.options).map(opt => ({ value: opt.value, text: opt.text })),
          value: select.value,
          required: select.required
        });
      }
    });

    textareas.forEach(textarea => {
      if (!textarea.disabled && !textarea.readOnly) {
        fields.push({
          element: textarea,
          type: 'textarea',
          name: textarea.name,
          id: textarea.id,
          placeholder: textarea.placeholder,
          label: this.getFieldLabel(textarea),
          value: textarea.value,
          required: textarea.required
        });
      }
    });

    return fields;
  }

  getFieldLabel(field) {
    // Try to find associated label
    if (field.id) {
      const label = document.querySelector(`label[for="${field.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    if (field.name) {
      const label = document.querySelector(`label[for="${field.name}"]`);
      if (label) return label.textContent.trim();
    }

    // Try parent label
    const parentLabel = field.closest('label');
    if (parentLabel) {
      return parentLabel.textContent.trim().replace(field.value, '').trim();
    }

    // Try aria-label
    if (field.getAttribute('aria-label')) {
      return field.getAttribute('aria-label');
    }

    // Try placeholder as fallback
    if (field.placeholder) {
      return field.placeholder;
    }

    return '';
  }

  identifyFieldType(field) {
    const name = (field.name || '').toLowerCase();
    const id = (field.id || '').toLowerCase();
    const label = (field.label || '').toLowerCase();
    const placeholder = (field.placeholder || '').toLowerCase();
    const type = field.type;

    const identifiers = [name, id, label, placeholder].join(' ');

    // Email
    if (identifiers.includes('email') || type === 'email') {
      return 'email';
    }

    // Name fields
    if (identifiers.includes('first') && (identifiers.includes('name') || identifiers.includes('fname'))) {
      return 'firstName';
    }
    if (identifiers.includes('last') && (identifiers.includes('name') || identifiers.includes('lname'))) {
      return 'lastName';
    }
    if (identifiers.includes('full') && identifiers.includes('name')) {
      return 'fullName';
    }
    if (identifiers.includes('name') && !identifiers.includes('user') && !identifiers.includes('company')) {
      if (identifiers.includes('first')) return 'firstName';
      if (identifiers.includes('last')) return 'lastName';
      return 'lastName';
    }

    // Phone
    if (identifiers.includes('phone') || identifiers.includes('mobile') || identifiers.includes('tel') || type === 'tel') {
      return 'phone';
    }

    // Address
    if (identifiers.includes('address') || identifiers.includes('street')) {
      return 'address';
    }
    if (identifiers.includes('city')) {
      return 'city';
    }
    if (identifiers.includes('state') || identifiers.includes('province')) {
      return 'state';
    }
    if (identifiers.includes('zip') || identifiers.includes('postal')) {
      return 'zipCode';
    }
    if (identifiers.includes('country')) {
      return 'country';
    }

    // Company/Work
    if (identifiers.includes('company') || identifiers.includes('organization') || identifiers.includes('org')) {
      return 'company';
    }
    if (identifiers.includes('job') || identifiers.includes('title') || identifiers.includes('position')) {
      return 'jobTitle';
    }

    // Account
    if (identifiers.includes('username') || identifiers.includes('user')) {
      return 'username';
    }
    if (identifiers.includes('password') || type === 'password') {
      return 'password';
    }

    // Website/URL
    if (identifiers.includes('website') || identifiers.includes('url') || type === 'url') {
      return 'website';
    }

    // Dates
    if (identifiers.includes('birth') || identifiers.includes('dob')) {
      return 'birthdate';
    }
    if (identifiers.includes('start') || identifiers.includes('from')) {
      return 'startDate';
    }
    if (identifiers.includes('end') || identifiers.includes('to')) {
      return 'endDate';
    }
    if (type === 'date' || identifiers.includes('date')) {
      return 'date';
    }

    // Numbers
    if (identifiers.includes('age')) {
      return 'age';
    }
    if (identifiers.includes('quantity') || identifiers.includes('qty')) {
      return 'quantity';
    }
    if (identifiers.includes('price') || identifiers.includes('amount') || identifiers.includes('cost')) {
      return 'price';
    }

    // Gender
    if (identifiers.includes('gender') || identifiers.includes('sex')) {
      return 'gender';
    }

    // Generic types based on input type
    switch (type) {
      case 'number':
        return 'number';
      case 'text':
        return 'text';
      default:
        return 'unknown';
    }
  }

  getFieldValue(fieldType) {
    const data = this.config.fillData;
    
    switch (fieldType) {
      case 'email':
        return data.text.email;
      case 'firstName':
        return data.text.firstName;
      case 'lastName':
        return data.text.lastName;
      case 'fullName':
        return `${data.text.firstName} ${data.text.lastName}`;
      case 'phone':
        return data.text.phone;
      case 'address':
        return data.text.address;
      case 'city':
        return data.text.city;
      case 'state':
        return data.text.state;
      case 'zipCode':
        return data.text.zipCode;
      case 'country':
        return data.text.country;
      case 'company':
        return data.text.company;
      case 'jobTitle':
        return data.text.jobTitle;
      case 'username':
        return data.text.username;
      case 'password':
        return data.text.password;
      case 'website':
        return data.text.website;
      case 'age':
        return data.numbers.age;
      case 'quantity':
        return data.numbers.quantity;
      case 'price':
        return data.numbers.price;
      case 'birthdate':
        return data.dates.birthdate;
      case 'startDate':
        return data.dates.startDate;
      case 'endDate':
        return data.dates.endDate;
      case 'date':
        return data.dates.startDate;
      case 'gender':
        return 'male';
      default:
        return null;
    }
  }

  async fillAllForms() {
    const fields = this.getAllFormFields();
    const results = {
      filled: 0,
      failed: 0,
      openAICalls: 0
    };

    for (const field of fields) {
      if (field.value && field.value.trim() !== '') {
        continue; // Skip already filled fields
      }

      const success = await this.fillField(field);
      if (success.filled) {
        results.filled++;
        if (success.usedOpenAI) {
          results.openAICalls++;
        }
      } else {
        results.failed++;
      }
    }

    if (this.config.settings.showNotifications) {
      this.showNotification(`Form filling complete: ${results.filled} fields filled, ${results.failed} failed, ${results.openAICalls} used OpenAI`);
    }

    return results;
  }

  async fillField(field) {
    const fieldType = this.identifyFieldType(field);
    let value = this.getFieldValue(fieldType);
    let usedOpenAI = false;

    // If we have a predefined value, use it
    if (value) {
      return { filled: this.setValueToField(field.element, value), usedOpenAI: false };
    }

    // If no predefined value and OpenAI is enabled, try AI
    if (this.config.openAI.enabled && this.config.openAI.apiKey) {
      try {
        value = await this.requestOpenAIFill(field);
        if (value) {
          usedOpenAI = true;
          return { filled: this.setValueToField(field.element, value), usedOpenAI: true };
        }
      } catch (error) {
        console.error('OpenAI fill failed:', error);
      }
    }

    // Generate fake data for unknown fields
    value = this.generateFakeData(fieldType, field);
    if (value) {
      return { filled: this.setValueToField(field.element, value), usedOpenAI: false };
    }

    return { filled: false, usedOpenAI: false };
  }

  async fillSpecificField(fieldInfo) {
    const field = document.querySelector(`[name="${fieldInfo.name}"]`) || 
                  document.querySelector(`[id="${fieldInfo.id}"]`);
    
    if (!field) {
      return { filled: false, error: 'Field not found' };
    }

    const value = fieldInfo.value;
    return { filled: this.setValueToField(field, value) };
  }

  setValueToField(element, value) {
    if (!element) return false;

    try {
      const tagName = element.tagName.toLowerCase();
      
      if (tagName === 'select') {
        // Handle select dropdowns
        const options = Array.from(element.options);
        const matchingOption = options.find(opt => 
          opt.value.toLowerCase().includes(value.toLowerCase()) ||
          opt.text.toLowerCase().includes(value.toLowerCase())
        );
        
        if (matchingOption) {
          element.value = matchingOption.value;
        } else {
          // Try to select by partial match
          const partialMatch = options.find(opt => 
            value.toLowerCase().includes(opt.value.toLowerCase()) ||
            value.toLowerCase().includes(opt.text.toLowerCase())
          );
          if (partialMatch) {
            element.value = partialMatch.value;
          } else {
            element.selectedIndex = 1; // Select first non-default option
          }
        }
      } else if (element.type === 'checkbox' || element.type === 'radio') {
        // Handle checkboxes and radio buttons
        if (element.type === 'checkbox') {
          element.checked = true;
        } else {
          // For radio, try to find matching value
          const radioGroup = document.querySelectorAll(`input[type="radio"][name="${element.name}"]`);
          let found = false;
          radioGroup.forEach(radio => {
            if (!found && (radio.value.toLowerCase().includes(value.toLowerCase()) ||
                          value.toLowerCase().includes(radio.value.toLowerCase()))) {
              radio.checked = true;
              found = true;
            }
          });
          if (!found && radioGroup.length > 0) {
            radioGroup[0].checked = true;
          }
        }
      } else {
        // Handle text inputs and textareas
        element.value = value;
      }

      // Trigger events to ensure React/Angular/Vue detect the change
      ['input', 'change', 'blur'].forEach(eventType => {
        element.dispatchEvent(new Event(eventType, { bubbles: true }));
      });

      // Visual feedback
      if (this.config.settings.highlightFields) {
        element.style.backgroundColor = '#d4edda';
        setTimeout(() => {
          element.style.backgroundColor = '';
        }, 1000);
      }

      return true;
    } catch (error) {
      console.error('Error setting field value:', error);
      return false;
    }
  }

  async requestOpenAIFill(field) {
    const fieldDetails = {
      type: field.type,
      name: field.name,
      id: field.id,
      label: field.label,
      placeholder: field.placeholder,
      required: field.required,
      tagName: field.element.tagName.toLowerCase(),
      options: field.options || []
    };

    const prompt = `You are a form filling assistant. Based on the following field details, provide an appropriate fake/test value to fill in this form field. Respond with ONLY the value, nothing else.

Field Details:
- Type: ${fieldDetails.type}
- Name: ${fieldDetails.name}
- ID: ${fieldDetails.id}
- Label: ${fieldDetails.label}
- Placeholder: ${fieldDetails.placeholder}
- Required: ${fieldDetails.required}
- Element: ${fieldDetails.tagName}
${fieldDetails.options.length > 0 ? `- Options: ${fieldDetails.options.map(o => o.text).join(', ')}` : ''}

Provide a realistic but fake test value for this field:`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.openAI.apiKey}`
        },
        body: JSON.stringify({
          model: this.config.openAI.model,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that generates realistic fake data for form fields. Always respond with only the value, no explanations.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 50,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const generatedValue = data.choices[0].message.content.trim();
      
      // Clean up the response
      return generatedValue.replace(/^["']|["']$/g, '').trim();
    } catch (error) {
      console.error('OpenAI request failed:', error);
      throw error;
    }
  }

  generateFakeData(fieldType, field) {
    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    
    const generators = {
      text: () => 'Sample Text',
      number: () => randomInt(1, 100).toString(),
      date: () => {
        const date = new Date();
        return date.toISOString().split('T')[0];
      },
      email: () => `user${randomInt(1000, 9999)}@example.com`,
      phone: () => `+1-555-${randomInt(100, 999)}-${randomInt(1000, 9999)}`,
      url: () => 'https://example.com',
      unknown: () => {
        // Generate context-aware fake data
        if (field.element.tagName.toLowerCase() === 'textarea') {
          return 'This is sample text for the textarea field.';
        }
        return `Field_${field.name || field.id || 'unknown'}`;
      }
    };

    const generator = generators[fieldType] || generators.unknown;
    return generator();
  }

  showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #28a745;
      color: white;
      padding: 15px 20px;
      border-radius: 5px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
      animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const filler = new SmartFormFiller();
    filler.init();
  });
} else {
  const filler = new SmartFormFiller();
  filler.init();
}
