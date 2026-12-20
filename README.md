# Welcome Home — Neighborhood Builder

A personal, original, browser-based flip-and-write neighborhood game inspired by the genre of *Welcome To...*.

## Current status

**Playable solo prototype.** The game supports a 33-house neighborhood, selectable construction offers, incremental scoring, optional special actions, and automatic saving to localStorage. It is not an exact reproduction of the commercial board game's rules or artwork. Multiplayer, shared rooms, QR codes and Firebase are **not yet implemented**.

## Try locally

Open `index.html` in a modern browser. There are no dependencies or build commands.

## Publish with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose **main** and **/(root)**; click **Save**.
4. Once GitHub publishes, visit: https://landolin93.github.io/welcome-home-game/

If GitHub Pages is already configured, subsequent commits to `main` should update the site.

## Next steps

- Verify the original game's number and action frequencies, then finalize our own rule variants.
- Add guided interaction for fences and more precise scoring.
- Introduce game rooms, anonymous player sessions and server-side validation with Firebase.
- Build host display, shared reveal timer and leaderboard for 20+ players.
- Test on phones and multiple simultaneous browsers.

**Security note:** Do not put Firebase service-account credentials or other secrets in client-side source files. Configure database rules before opening multiplayer access.
