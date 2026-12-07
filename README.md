# Momentum 30

A minimal iPhone-friendly challenge calendar. Tap any of the challenge days to mark it complete or undo it. Progress is stored locally on the current device; reset starts a new challenge. No accounts, backend or dependencies.

## Install on iPhone

Open the GitHub Pages site in Safari, tap Share, then Add to Home Screen. Once the service worker has installed successfully, the app can open offline. Clearing site data or switching browsers/devices may reset progress. No cloud sync.

## Hosting

Serve the repository root over HTTPS (e.g. GitHub Pages, main branch, root folder). No build step.

## Settings

Select 1–365 days, with quick presets. Shortening a challenge hides later days; Reset clears all completed days. Two reminder times are stored locally, defaulting to 09:00 and 21:00. The service worker can display push messages, but no push subscription or sending backend is configured yet. No Apple Calendar integration.
