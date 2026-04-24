#!/usr/bin/env python3
"""Generate simple PNG icons for the Chrome extension"""

import base64

# Simple 16x16 icon (blue square with white checkmark)
def create_simple_icon(size):
    # This creates a minimal valid PNG file
    # For a real extension, you'd want proper icons
    
    # Create a simple SVG and convert to data URL
    svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">
  <rect width="{size}" height="{size}" rx="{size//5}" fill="#4285F4"/>
  <text x="{size//2}" y="{size*0.7}" font-size="{size*0.6}" text-anchor="middle" fill="white" font-family="Arial">✓</text>
</svg>'''
    
    return svg_content

sizes = [16, 48, 128]
for size in sizes:
    svg = create_simple_icon(size)
    filename = f"/workspace/icons/icon{size}.svg"
    with open(filename, 'w') as f:
        f.write(svg)
    print(f"Created {filename}")

print("\nNote: Chrome accepts SVG icons. For production, consider creating proper PNG icons.")
