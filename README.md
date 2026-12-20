# Alder & Avenue
A mobile-friendly original simultaneous neighborhood planning game, built for game nights with up to 40 participants. This is not the commercial board game or a reproduction of its cards, player sheets, or artwork. The older prototype remains available in Git history.

## Play locally
Run `python -m http.server 8000` in the repository, then open http://localhost:8000/docs/. Solo mode works without Firebase and saves automatically on the same browser. Modern browsers and an internet connection are required for online play.

## Game rules
Alder & Avenue has three streets with 8, 9, and 10 lots, each with one fixed address. Choose one of three shared number/project offers per round (or press 1–3). Tap a glowing lot to place the address; the project step opens right away. Pick its target on the board or from the chips, then confirm or skip the project. Undo (or Esc) is available until the turn is confirmed, and Enter confirms. Addresses increase left to right; the Bis action is the only way to duplicate an address. Pool-marked lots have blue circles. Boundary markers divide streets into estates.

- **Swimming pool:** build at the pool-ready lot you just numbered. Each pool scores 3 points, plus 4 for every three pools.
- **Park:** add to the street of your placement. Each scores 2 points; filling a street's park track grants 5 extra.
- **Estate boundary:** place a divider between lots; a boundary cannot split equal adjacent addresses.
- **Estate appraisal:** increase the value of an estate size, 1–5 houses, up to three times. Completed estates are worth 2 points per house plus the size's appraisal bonus.
- **Workers:** adjust the offer by up to two before placing (range 1–17). Confirm the hire to use the adjustment. Each worker scores 2 points, plus 3 at four workers.
- **Bis:** duplicate an adjacent address into a vacant lot without crossing a boundary; maintains nondecreasing address order. Each use costs 2 points.
- **City plans:** three randomly selected personal objectives track progress and award bonuses.
- Each non-anchor numbered lot scores 1, complete streets score 5, missed turns cost 2. Game ends after 24 rounds or when a player fills all lots (after the round). Equal final scores share rank.

The original 72-offer deck has 12 of each project and weighted addresses 1–17. These are custom rules, not a reproduction of the commercial game's cards, board or scoring. The previous solo save version remains in browser storage but cannot be resumed in this revised version. Backend room storage uses roomsV3; deploy the new Functions code before multiplayer play.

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

This design is intended for small private game nights, not an untrusted public service. Anyone with a room code can join an open lobby. Rate limiting, Firebase App Check enforcement, automated room expiry/cleanup, and abuse monitoring should be added before broad public release. Use Firebase Console to remove old roomsV3 documents if needed.

## Tests
```bash
node --test test/engine.test.mjs
node --check docs/app.mjs
node --check functions/index.mjs
```
Tests check deck balance, legal addresses, each special ability, prefilled addresses, pool eligibility, estate boundaries and appraisal, city plan scoring, a full simulated 20-player session, host authorization, timed rounds, paused rounds, duplicate submissions, reconnect snapshots, privacy, and shared engine consistency. They do not verify a running Firebase deployment or real mobile Safari/Chrome. Test with Firebase emulators and actual phones before game night. For emulator development set `useEmulators=true` with a Firebase test config, run `firebase emulators:start`, and serve static files locally. Never ship the emulator setting to Pages.

Official platform references:
- https://firebase.google.com/docs/auth/web/anonymous-auth
- https://firebase.google.com/docs/functions/callable
- https://firebase.google.com/docs/firestore/manage-data/transactions
- https://firebase.google.com/docs/firestore/security/get-started
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
