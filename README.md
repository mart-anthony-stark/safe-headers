<div align="center">
  <img src="icon128.png" alt="SafeHeaders Logo" width="128" />
  <h1>SafeHeaders</h1>
</div>

A sleek, intuitive Chrome Extension built to audit and evaluate the security headers of modern websites. Designed with a premium custom dark mode UI and a dynamic grading system.

Created by: [mart-anthony-stark](https://github.com/mart-anthony-stark)

---

![SafeHeaders Screenshot](screenshot.png)

## Features

- **Dynamic Weighted Scoring**: Generates a precise score (e.g., `8.6/10`) mathematically weighted based on the critical severity of detected headers (factors in `HSTS` and `CSP` heavier than standard policies).
- **Two Operation Modes**:
  - *Lightweight Fetch Mode (Default)*: Immediately triggers a lightweight HTTP HEAD request from the popup exactly when you need to inspect.
  - *Background Tracking Mode*: Actively proxies exact network traffic using `webRequest` mechanisms for catching authenticated headers that restrict CORS.
- **Custom Header Configurations**: Includes a built-in Options control panel where you can manually append and track specialized custom headers.
- **Accordion Metadata**: Click any header in the UI to seamlessly unfold documentation, including what the header secures, how to deploy it on Apache servers, and MDN Web Docs reference links.

## Evaluated Headers

By default, the following core headers are tracked:
- `Strict-Transport-Security`
- `Content-Security-Policy`
- `X-Frame-Options`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Cross-Origin-Opener-Policy`
- `Cross-Origin-Embedder-Policy`
- `Cross-Origin-Resource-Policy`

## Installation Instructions (Developer Mode)

Since this extension is unpacked, you need to manually load it via Chrome's Developer Mode:

1. Open Google Chrome.
2. In your URL bar, type exactly `chrome://extensions/` and hit Enter.
3. Toggle the **Developer mode** switch in the top right corner to **ON**.
4. Click the **Load unpacked** button that appears on the top left.
5. Select the `security-headers` directory containing your `manifest.json`.
6. Ensure you *Pin* the extension to your toolbar using the puzzle piece icon for easy access!

## Usage Guide

1. Navigate to any standard website (like `https://example.com/`).
2. Click the extension icon.
3. If you want to configure settings or add a custom header string, just click the **Gear Icon ⚙️** at the top right of the popup!

*(Note: Chrome actively blocks extensions from running on fundamental `chrome://` system URLs.)*
