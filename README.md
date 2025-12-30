# Constellation Screensaver

A minimal, black-and-white constellation background built with HTML, CSS, and vanilla JavaScript. It renders a full-viewport canvas of moving particles with subtle connecting lines.

## Features

- Full-screen canvas that resizes with the window
- White particles on a pure black background
- Distance-based line opacity for subtle connections
- M-key settings menu (hidden by default)
- Real-time controls for speed, dot count, and opacity
- Settings persisted to localStorage
- No external assets, libraries, or network requests

## Usage

Open `index.html` in any modern browser.

### Controls

- Press `M` to toggle the settings menu.
- The menu ignores `M` while typing in inputs.

## Files

- `index.html` - Markup and settings menu
- `styles.css` - Layout, typography, and menu styling
- `script.js` - Particle system and animation loop

## Notes

- Dot count is clamped for performance.
- Lines are intentionally more transparent than dots.