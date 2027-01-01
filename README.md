# Call of Durniti Menu (Loader)

Tampermonkey loader for Call of Durniti. The shareable file is `dist/loader.user.js`.

## How it works
- `dist/loader.user.js` is the small userscript you share/install.
- It patches the game bundle at `document-start` (exposes `window.__COD__`) and then fetches the encoded payload from `PAYLOAD_URL`.
- `dist/payload.txt` is the encoded payload (not plain source).
- `src/cod_cheat.js` is the readable source (kept local by `.gitignore` by default).

## Install (user)
1. Install Tampermonkey (Kiwi Browser on Android, or any desktop browser).
2. Create a new userscript and paste the contents of `dist/loader.user.js`.
3. Open `https://callofdurniti.com/` and join a match.

## Update payload
1. Edit `src/cod_cheat.js`.
2. Run `node build.mjs`.
3. Commit and push `dist/payload.txt` (and loader if changed).

## Notes
- This is a loader/obfuscation setup, not real secrecy. Anyone with the loader can fetch and decode the payload.
- For stronger control, keep the repo private or host `payload.txt` on a private server and change `PAYLOAD_URL`.
- D-GUARD is active in-game; no bypass guarantee.
