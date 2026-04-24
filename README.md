# Smart Form Filler - Chrome Extension

An intelligent Chrome extension that automatically fills forms with smart field detection and OpenAI fallback for complex or unrecognized fields.

## Features

### 🎯 Smart Field Detection
- Automatically identifies common form fields (name, email, phone, address, etc.)
- Supports all input types: text, email, password, tel, url, number, date, select, textarea, checkbox, radio
- Detects field labels from multiple sources (label tags, aria-labels, placeholders, parent elements)

### 🤖 OpenAI Integration
- When the extension cannot identify a field type, it can call OpenAI API
- Sends field details (name, id, label, placeholder, type, options) to generate appropriate fake data
- Configurable model selection (GPT-4o Mini recommended)
- Toggle on/off based on your needs

### ⚡ Quick Actions
- **Fill Current Form**: One-click form filling
- **Clear Form**: Reset all form fields
- **Auto-fill**: Optionally auto-fill forms on page load

### 🔧 Customizable Settings
- Configure default fill data (name, email, phone, etc.)
- Enable/disable field highlighting
- Show/hide notifications
- Set OpenAI API key and model preference

## Installation

### Development Mode

1. **Clone or download this repository**
   ```bash
   cd /workspace
   ```

2. **Open Chrome Extensions**
   - Navigate to `chrome://extensions/` in your browser
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the `/workspace` directory
   - The extension icon should appear in your toolbar

4. **Configure OpenAI (Optional)**
   - Click the extension icon
   - Expand "OpenAI Settings"
   - Enter your OpenAI API key
   - Enable OpenAI fallback

## Usage

### Basic Form Filling

1. Navigate to any webpage with a form
2. Click the extension icon in your toolbar
3. Click "Fill Current Form" button
4. Watch as the form is automatically filled!

### Setting Default Data

1. Click the extension icon
2. Expand "Default Data" section
3. Enter your preferred test data
4. Click "Save Default Data"

### Using OpenAI Fallback

For fields that the extension cannot identify:

1. Ensure OpenAI is enabled in settings
2. Add your OpenAI API key
3. When filling forms, unknown fields will automatically trigger an API call
4. OpenAI will generate contextually appropriate fake data

## File Structure

```
/workspace
├── manifest.json          # Extension configuration
├── background.js          # Service worker for background tasks
├── content.js             # Main form-filling logic
├── popup.html             # Extension popup UI
├── popup.js               # Popup functionality
├── config.json            # Default configuration template
├── icons/                 # Extension icons
│   ├── icon16.svg
│   ├── icon48.svg
│   └── icon128.svg
└── README.md              # This file
```

## How It Works

### Field Identification Process

1. **Collect Field Information**
   - Scans for all input, select, and textarea elements
   - Extracts name, id, placeholder, label, and type attributes

2. **Pattern Matching**
   - Analyzes field identifiers against known patterns
   - Examples: "email" → email field, "fname" → first name, "dob" → birthdate

3. **Predefined Data**
   - If field type is identified, uses configured default data

4. **OpenAI Fallback**
   - If field type is unknown and OpenAI is enabled:
     - Sends field details to OpenAI API
     - Receives generated fake data
     - Fills the field with AI-generated content

5. **Generic Fallback**
   - If all else fails, generates simple fake data based on field type

### Supported Field Types

- **Personal Information**: First name, last name, full name, email, phone
- **Address**: Street, city, state, zip/postal code, country
- **Work**: Company, job title
- **Account**: Username, password
- **Dates**: Birthdate, start date, end date, generic dates
- **Numbers**: Age, quantity, price
- **Other**: Website/URL, gender, checkboxes, radio buttons, selects

## Configuration

### Storage

The extension uses Chrome's `storage.sync` API to persist settings across devices.

### Default Configuration

```json
{
  "fillData": {
    "text": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1-555-0123"
    }
  },
  "openAI": {
    "apiKey": "",
    "model": "gpt-4o-mini",
    "enabled": true
  },
  "settings": {
    "autoFill": false,
    "highlightFields": true,
    "showNotifications": true
  }
}
```

## Privacy & Security

- **No data collection**: The extension does not collect or transmit your form data
- **Local processing**: Field identification happens locally in your browser
- **OpenAI API**: Only field metadata (not your actual form data) is sent to OpenAI when using AI fallback
- **API Key storage**: Your OpenAI API key is stored locally in Chrome's secure storage

## Troubleshooting

### Extension not filling forms
- Refresh the page after installing/updating the extension
- Check browser console for errors (F12 → Console)
- Ensure the extension has permission for the current website

### OpenAI not working
- Verify your API key is correct and has available credits
- Check that OpenAI fallback is enabled in settings
- Review browser console for API error messages

### Fields not highlighted
- Ensure "Highlight filled fields" is enabled in settings
- Some websites may override background colors with !important

## Development

### Testing

1. Create a test HTML file with various form fields
2. Load the extension in development mode
3. Test different field types and scenarios

### Debugging

- Open `chrome://extensions/` and click "Inspect views: background page"
- Use `console.log()` statements in content.js for field-level debugging
- Check the browser console on pages where you're testing form filling

## Contributing

Contributions are welcome! Areas for improvement:
- Support for more field types
- Better heuristics for field identification
- Additional language support
- Custom field mapping rules

## License

MIT License - Feel free to use and modify as needed.

## Support

For issues or questions, please check the troubleshooting section or review the code comments for implementation details.
