# Momentum 30

A minimal iPhone-friendly challenge calendar. Tap any of the challenge days to mark it complete or undo it. Progress is stored locally on the current device; reset starts a new challenge. No accounts, backend or dependencies.

## Install on iPhone

Open the GitHub Pages site in Safari, tap Share, then Add to Home Screen. Once the service worker has installed successfully, the app can open offline. Clearing site data or switching browsers/devices may reset progress. No cloud sync.

## Hosting

Serve the repository root over HTTPS (e.g. GitHub Pages, main branch, root folder). No build step.

## Settings

Select 1–365 days, with quick presets. Shortening a challenge hides later days; Reset clears all completed days. Two daily reminder times default to 09:00 and 21:00 Melbourne time. The app connects to the single-device Cloudflare Worker at https://momentum-notifications.immohit6.workers.dev. Enable notifications from the iPhone home-screen app (iOS 16.4+), enter the private setup key, and save. The key is stored locally on that device, never committed to source. Send a test notification in Settings to confirm delivery. The Worker needs MOMENTUM_KV, SETUP_KEY and a recurring cron trigger (every minute recommended; five minutes may delay delivery by up to four minutes). No Apple Calendar integration. This repository does not contain the Cloudflare secret or Worker deployment credentials.
