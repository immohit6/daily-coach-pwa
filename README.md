# Evolution 2.0

A personal monthly execution planner and flexible challenge calendar. Set monthly goals (three starter slots, with a + Add goal button for more) and define measurable outcomes, add weekly milestones, and track up to three daily priorities. Choose 7, 15, 30 or 45 challenge days (or a custom length in Settings). Tap challenge days to mark them complete or undo them. Challenge progress is independent from the planner. Shortening the challenge hides later days without deleting progress.

The previous annual dashboard is available in Settings as an archive. Existing challenge progress, reminder settings and private notification key remain on the device under their original storage keys. The new planner stores month, week and daily entries separately in local storage. No cloud sync; changing browsers/devices or clearing site data may lose locally saved progress.

## Install on iPhone

Open the GitHub Pages site in Safari and tap Share, then Add to Home Screen. The app opens offline after the service worker has cached its files. Existing installations may need to close and reopen the app to refresh.

## Hosting

Serve the repository root over HTTPS (e.g. GitHub Pages, main branch, root folder). No build step.

## Reminders

Two daily reminder times default to 09:00 and 21:00 Melbourne time. The app connects to the existing single-device Cloudflare Worker at https://momentum-notifications.immohit6.workers.dev. Enable notifications from the iPhone home-screen app (iOS 16.4+), enter the private setup key, and save. The key is stored locally on the device, never committed to source. Send a test notification in Settings to confirm delivery. The Worker needs MOMENTUM_KV, SETUP_KEY and a recurring cron trigger (every minute recommended; five minutes may delay delivery by up to four minutes). No Apple Calendar integration. This repository does not contain the Cloudflare secret or Worker deployment credentials.
