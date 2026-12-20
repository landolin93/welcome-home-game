# Alder & Avenue
A mobile-friendly original simultaneous neighborhood planning game, built for game nights with up to 40 participants. This is not the commercial board game or a reproduction of its cards, player sheets, or artwork. The older prototype remains available in Git history.

## Play locally
Run `python -m http.server 8000` in the repository, then open http://localhost:8000/docs/. Solo mode works without Firebase and saves automatically on the same browser. Modern browsers and an internet connection are required for online play.

## Game rules
Over 24 rounds, choose one of three shared offers. Each offer includes an address (1–17) and project. Fill empty lots across three streets of 8, 9, and 10, with increasing addresses in each street. Gaps are allowed; duplicate addresses on the same street are not. For flexible permits, choose an address within ±2, still 1–17. Preview the lot, then confirm or undo. Only pass voluntarily when no legal offer exists. A timed-out or host-skipped turn counts as a missed round (−2 points).
- Each placed building: 1 point. Complete a street: 7 extra.
- Garden: 2 points per garden, plus 4 for each group of three gardens on a street.
- Solar: 4 points on a designated sun lot; 1 otherwise.
- Transit: 2 points per already occupied immediate neighbor.
- Corner shop: 4 points if an immediate occupied neighbor differs by 1 or 2; 1 otherwise.
- Flexible permit: change the selected address by ±2.
- Open space: 3 points if no immediate neighbor is built; 1 otherwise.
- Three randomly selected city plans award personal bonuses upon final scoring.
- At round 24 the game ends. Highest total wins; equal totals share rank.

The deck has 72 randomized offers, 12 of each project. Number counts (1–17): 2,2,3,3,4,5,6,7,8,7,6,5,4,3,3,2,2. Each game draws without replacement. The six projects and eight possible plans are original rule variants and need real-world playtesting to confirm balance.

## GitHub Pages
The static application is in `docs/`. In **Settings > Pages**, choose **Deploy from a branch**, `main`, `/docs`, then Save. If currently configured for `/(root)`, the root index redirects to the application, so either branch source works. Expected URL: https://landolin93.github.io/welcome-home-game/. The repository includes .nojekyll and uses relative module paths. Settings must be enabled in GitHub; committing files does not itself enable Pages. See https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site.

## Configure multiplayer in your own Firebase project
1. In https://console.firebase.google.com/ create a **personal** Firebase project. Set up the Web app, enable Anonymous sign-in under Authentication, and create a Cloud Firestore database in production mode. Add `landolin93.github.io` as an authorized domain if necessary.
2. Cloud Functions deployment needs the billing-enabled Blaze plan; configure budget alerts (not a hard spending cap) and check charges. This app uses callable functions in us-central1, with maxInstances 6.
3. Copy only the Web app's public client configuration from Project Settings into `docs/config.js` (replace `null`). Never commit service account keys, admin SDK secrets, tokens, or billing credentials.
4. Install Node.js 22 and Firebase CLI. From the repo run:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   cd functions
   npm install
   cd ..
   firebase deploy --only firestore:rules,functions
   ```
   Confirm the selected project is the intended personal project before deploying. The included rules deny all direct client access; the callable backend uses Admin SDK transactions and authenticates each operation. If reusing a Firebase project with another app, **do not deploy these deny-all rules over existing rules**; create a dedicated project instead.
5. Commit the edited public config to main. Wait for GitHub Pages to publish. Open the game, host a room, use an invite link/QR on another phone, and start the game.
6. Anonymous auth and browser storage preserve identity on refresh/reconnect. Clearing browser storage or switching devices loses that anonymous identity. QR generation is local browser-side through the pinned QR library loaded from jsDelivr; the game also supports manual room codes and copyable URLs.

### Multiplayer design
Firebase Auth identifies the host/players. The server stores game state and all private boards in one Firestore room document. Each callable transaction validates membership, role, round, deadlines, placement, project effects and duplicate submission. Clients receive only the visible offers, room readiness, their own board and final results; no future deck or other players' boards. All direct reads/writes are denied by rules. Clients poll authoritative snapshots every 1.8 seconds; this is synchronized polling rather than a WebSocket push stream. The host may pause, resume, advance early or use auto progression when everyone is ready/when the timer expires. At least one connected client must remain for automatic advancement. Host can play or use the TV display without a board.

This design is intended for small private game nights, not an untrusted public service. Anyone with a room code can join an open lobby. Rate limiting, Firebase App Check enforcement, automated room expiry/cleanup, and abuse monitoring should be added before broad public release. Use Firebase Console to remove old room documents if needed.

## Tests
```bash
node --test test/engine.test.mjs
node --check docs/app.mjs
node --check functions/index.mjs
```
Tests check deck balance, legal addresses, each project, city plan scoring, a full simulated 20-player session, host authorization, timed rounds, paused rounds, duplicate submissions, reconnect snapshots, privacy, and shared engine consistency. They do not verify a running Firebase deployment or real mobile Safari/Chrome. Test with Firebase emulators and actual phones before game night. For emulator development set `useEmulators=true` with a Firebase test config, run `firebase emulators:start`, and serve static files locally. Never ship the emulator setting to Pages.

Official platform references:
- https://firebase.google.com/docs/auth/web/anonymous-auth
- https://firebase.google.com/docs/functions/callable
- https://firebase.google.com/docs/firestore/manage-data/transactions
- https://firebase.google.com/docs/firestore/security/get-started
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
