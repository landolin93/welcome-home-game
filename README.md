# Alder & Avenue
A mobile-friendly neighborhood flip-and-write game for game nights with up to 40 players. The rules follow the basic rules of *Welcome To... Your Perfect Home* (Blue Cocker Games). All artwork, icons and text in this project are original; it is a fan project, not affiliated with or endorsed by the publisher, and it does not reproduce the game's cards, sheets or art.

## Play locally
Run `python -m http.server 8000` in the repository, then open http://localhost:8000/docs/. Solo mode works without Firebase and saves automatically in the browser. Online play needs Firebase (below).

## Rules implemented
- **Sheet:** three streets of 10, 11 and 12 houses, all empty at the start. Planned pools are on houses 3/7/8, 1/4/8 and 2/7/11. Park tracks score 0-2-4-10, 0-2-4-6-14 and 0-2-4-6-8-18.
- **Deck:** 81 construction cards (numbers 1–15: three each of 1, 2, 14 and 15, up to nine 8s; effects: 18 Surveyor, 18 Real estate agent, 18 Landscaper, 9 Pool builder, 9 Temp agency, 9 Bis). Multiplayer uses three stacks of 27: each turn the flipped card shows the effect and the next card shows the number. Stacks are reshuffled when they run out.
- **Placement:** numbers go up left to right on each street, never repeat (except Bis), and gaps can be filled later. If no combination fits, the player takes a building permit refusal (0, 3 and 5 points).
- **Effects:** Surveyor (fence anywhere, not between Bis pairs or inside an estate already used for a plan), Real estate agent (estate values 1–6 houses), Landscaper (park on the street just built), Pool builder (only on a planned pool), Temp agency (±2, numbers 0–17; most temps 7 / 4 / 1, ties share), Bis (copy an adjacent number with no fence between; 0-1-3-6-9-12-16-20-24-28 penalty track).
- **Pools track:** 0-3-6-9-13-17-21-26-31-35.
- **City plans:** one n°1, n°2 and n°3 each game. Everyone who completes a plan in the same turn scores the higher value; later players score the lower one. Estates used for a plan are locked. The first player(s) to complete a plan may choose to reshuffle all 81 cards and deal three new stacks.
- **End:** after the turn in which someone takes a third refusal, completes all three plans or fills every house. Ties: most completed estates, then most 1-house estates, then 2-house, and so on.
- **Solo (house rule):** you pick one card pair per turn from the same three stacks as a group game, instead of the rulebook's draw-three-and-mix method. The Solo card is hidden in the bottom half of one stack and always turns up between turns 13 and 24; after that, plans only score their lower value. The game also ends when a stack runs out. Six or more temps score 7.

Not included: roundabouts and the advanced/expert variants. The rulebook does not list the 18 basic city plan cards, so the plan list in `docs/engine.mjs` (`PLANS`) should be checked against the physical cards. **House rule:** with a turn timer, a player who doesn't confirm in time takes a refusal.

## GitHub Pages
The static application is in `docs/`. In **Settings > Pages**, choose **Deploy from a branch**, `main`, `/docs`, then Save. If currently configured for `/(root)`, the root index redirects to the application, so either branch source works. Expected URL: https://landolin93.github.io/welcome-home-game/. The repository includes .nojekyll and uses relative module paths. Settings must be enabled in GitHub; committing files does not itself enable Pages. See https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site.

## Configure multiplayer in your own Firebase project
1. In https://console.firebase.google.com/ create a **personal** Firebase project. Set up the Web app, enable Anonymous sign-in under Authentication, and create a Cloud Firestore database in production mode. Add `landolin93.github.io` as an authorized domain if necessary.
2. Cloud Functions deployment needs the billing-enabled Blaze plan; configure budget alerts (not a hard spending cap) and check charges. This app uses callable functions in us-central1, with maxInstances 6.
3. Copy only the Web app's public client configuration from Project Settings into `docs/config.js` (replace `null`). Never commit service account keys, admin SDK secrets, tokens, or billing credentials.
4. Deploy the backend with GitHub Actions (no installs needed): in Google Cloud Console > IAM & Admin > Service Accounts for this project, create a service account with the roles **Firebase Admin**, **Cloud Functions Admin**, **Cloud Run Admin**, **Service Account User** and **Cloud Build Editor**, then create a JSON key and download it. In GitHub > Settings > Secrets and variables > Actions, add the secret `FIREBASE_SERVICE_ACCOUNT` (paste the whole JSON file) and the variable `FIREBASE_PROJECT_ID`. Delete the downloaded key file afterwards. Then open the Actions tab, choose **Deploy Firebase backend** and **Run workflow**. It also runs automatically when server files change on main. (Alternatively, with Node.js 22 and the Firebase CLI installed, run `cd functions && npm install && cd .. && firebase deploy --only functions,firestore:rules --project YOUR_PROJECT_ID`.)
5. Commit the edited public config to main. Wait for GitHub Pages to publish. Open the game, host a room, use an invite link/QR on another phone, and start the game.
6. Anonymous auth and browser storage preserve identity on refresh/reconnect. Clearing browser storage or switching devices loses that anonymous identity. QR generation is local browser-side through the pinned QR library loaded from jsDelivr; the game also supports manual room codes and copyable URLs.

### Multiplayer design
Firebase Auth identifies the host/players. The server stores game state and all private boards in one Firestore room document. Each callable transaction validates membership, role, round, deadlines, placement, project effects and duplicate submission. Clients receive only the visible offers, room readiness, their own board and final results; no future deck or other players' boards. All direct reads/writes are denied by rules. Clients poll authoritative snapshots every 1.8 seconds; this is synchronized polling rather than a WebSocket push stream. The host may pause, resume, advance early or use auto progression when everyone is ready/when the timer expires. At least one connected client must remain for automatic advancement. Host can play or use the TV display without a board.

This design is intended for small private game nights, not an untrusted public service. Anyone with a room code can join an open lobby. Rate limiting, Firebase App Check enforcement, automated room expiry/cleanup, and abuse monitoring should be added before broad public release. Use Firebase Console to remove old roomsV4 documents if needed.

## Tests
```bash
node --test test/engine.test.mjs
node --check docs/app.mjs
node --check functions/index.mjs
```
Tests check the sheet layout and scoring tracks, the 81-card distribution, stack offers, placement rules, refusals, every effect, city plans (first and later scores, locked estates), tiebreaks, the solo variant, a full simulated 20-player game, host authorization, timed rounds, paused rounds, duplicate submissions, reconnect snapshots, privacy, and shared engine consistency. They do not verify a running Firebase deployment or real mobile Safari/Chrome. Test with Firebase emulators and actual phones before game night. For emulator development set `useEmulators=true` with a Firebase test config, run `firebase emulators:start`, and serve static files locally. Never ship the emulator setting to Pages.

Official platform references:
- https://firebase.google.com/docs/auth/web/anonymous-auth
- https://firebase.google.com/docs/functions/callable
- https://firebase.google.com/docs/firestore/manage-data/transactions
- https://firebase.google.com/docs/firestore/security/get-started
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
