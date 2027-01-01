# Evolution 2.0

A personal monthly execution planner and flexible challenge calendar. Set monthly goals (three starter slots, with a + Add goal button for more) and define measurable outcomes, add weekly milestones, and track up to three daily priorities. Calendar is the first and default tab. Choose 7, 15, 30 or 45 challenge days (or a custom length in Settings). Tap challenge days to mark them complete or undo them. Challenge progress is independent from the planner. Shortening the challenge hides later days without deleting progress.

## Smart productivity

Choose Workday, Day off, or Rest day, and adjust the daily focus-time budget. The Today tab suggests unfinished weekly milestones and monthly-goal next steps, prioritising earlier deadlines, existing daily tasks, and available focus capacity. Add a suggestion to an empty daily priority slot; existing priorities are never overwritten. Suggestions are local rules, not a connected AI service. Monthly and weekly dates are optional and default to period end.

The dedicated Focus tab has a large circular countdown, 15, 25, 50 and 90 minute presets, start/pause/resume/reset, and logs completed sessions to weekly performance. Calendar remains the default opening tab. Today has a shortcut to Focus. The timer uses a saved finish time and resumes its correct countdown after reopening. With notification permission enabled, the standard app timer shows a system notification at completion while its code is active, including when another Evolution tab is selected. The alert opens Focus; it is not duplicated for Clock handoffs and stale completions over a minute old are only logged. It cannot guarantee an alert while the app is closed or locked. Scheduled background pushes would require a Cloudflare Worker update. The optional Start with iPhone Clock button launches an Apple Shortcuts URL handoff with remaining duration in seconds. Set up a personal shortcut named Evolution Focus Timer with Clock's Start Timer action, use Shortcut Input as the duration, and set the unit to seconds. The native Clock timer is independent: Evolution cannot verify or control it; pause and reset it in Clock separately. It is not installed automatically. Weekly performance summarises daily priorities, logged days, finished focus sessions and overdue milestones. Existing daily reminder schedules are retained; notification taps open Today.

The previous annual dashboard is available in Settings as an archive. Existing challenge progress, reminder settings and private notification key remain on the device under their original storage keys. The new planner stores month, week and daily entries separately in local storage. No cloud sync; changing browsers/devices or clearing site data may lose locally saved progress.

## Install on iPhone

Open the GitHub Pages site in Safari and tap Share, then Add to Home Screen. The app opens offline after the service worker has cached its files. Existing installations may need to close and reopen the app to refresh.

## Hosting

Serve the repository root over HTTPS (e.g. GitHub Pages, main branch, root folder). No build step.

## Reminders

Two daily reminder times default to 09:00 and 21:00 Melbourne time. The app connects to the existing single-device Cloudflare Worker at https://momentum-notifications.immohit6.workers.dev. Enable notifications from the iPhone home-screen app (iOS 16.4+), enter the private setup key, and save. The key is stored locally on the device, never committed to source. Send a test notification in Settings to confirm delivery. The Worker needs MOMENTUM_KV, SETUP_KEY and a recurring cron trigger (every minute recommended; five minutes may delay delivery by up to four minutes). No Apple Calendar integration. This repository does not contain the Cloudflare secret or Worker deployment credentials.
