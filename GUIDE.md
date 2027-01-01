# Call of Durniti — ESP + aimbot guide

## What this is

A client-side cheat for Call of Durniti (`https://callofdurniti.com/`, browser three.js FPS). It reads enemy positions from the live game state and draws ESP, and (with the instance hook) steers aim toward the nearest enemy.

Confirmed against the live bundle (`/assets/index-CrdNnJcn.js`, fetched 2027-01-01, 1,686,834 bytes):

- Main client class: `Jv` (`Jv=class{...}` in the bundle).
- Instantiation: `o=p=new Jv(t.current,()=>n.current)` then `Qv(p)` stores the active instance (module-scope `Yv`, getter `Zv()`).
- Enemy state: `this.remotes` is a `Map`. Each remote is `{pid, ch, buf, flags, hp, emote, weapon, optic, fi, team, score, x, y, z, yaw, pitch, speed, koUntil, fall, ...}`.
- Local state: `this.yaw`, `this.pitch`, `this.lookYaw`, `this.lookPitch`, `this.team`, `this.pid`, `this.dead`, `this.spec`, `this.camera` (three.js `PerspectiveCamera`, `rotation.order='YXZ'`), `this.move`.
- Aim convention (confirmed in bundle): forward = `(-sin(yaw), 0, -cos(yaw))`; aim angles from delta: `yaw = atan2(-dx, -dz)`, `pitch = atan2(dy, horizDist)`. Pitch is clamped to `[-1.5, 1.5]`.
- Local eye is `this.camera.position` (world space).
- The game already projects remotes to screen for nameplates (`remotes.values()` -> `a.project(i)`), which confirms positions are live client-side.
- Server-side: D-GUARD anti-cheat, server-authoritative scoring, `toldYaw` sent with input. The aimbot writes `this.yaw/this.pitch` so the game's own input path sends them; it does not spoof server-side damage.

## Files

- `/root/projects/cod-cheat/cod_cheat.js` — console-injectable script. ESP works mid-match. Aimbot works when the `Jv` instance is captured.
- `/root/projects/cod-cheat/cod_cheat.user.js` — Tampermonkey userscript. Patches the bundle at load to expose `window.__COD__` and injects the cheat automatically. This is the reliable path.
- `/root/projects/cod-cheat/GUIDE.md` — this file.

## Option A — Tampermonkey (reliable, recommended)

1. Install Tampermonkey in your browser (desktop Chrome/Firefox/Edge; on Android use Kiwi Browser or Firefox + Tampermonkey).
2. Open Tampermonkey dashboard -> Create new script.
3. Paste the entire contents of `cod_cheat.user.js`. Save.
4. Open `https://callofdurniti.com/` (or `https://play.callofdurniti.com/`).
5. Join a match. The overlay appears top-left: `[COD CHEAT] ...`.
6. Confirm the status line shows `inst:yes cam:yes remotes:N`.

The userscript patches two anchor points in the live bundle:
- `function Qv(e){Yv!==e&&Xv++,Yv=e}` -> also sets `window.__COD__=e`
- `o=p=new Jv(t.current,()=>n.current)` -> also sets `window.__COD__=p`

If the game updates the bundle hash/name, the `Qv` anchor may change; the `new Jv(...)` anchor is the fallback. Both are checked at fetch time.

## Option B — Console paste (manual)

1. Open `https://callofdurniti.com/` and join a match.
2. Open DevTools console (F12 / Ctrl+Shift+I -> Console). On mobile, use a browser with remote/Eruda console.
3. Paste the entire contents of `cod_cheat.js` and press Enter.
4. You should see `[COD] cheat loaded...` in console and the overlay top-left.

ESP:
- Works mid-match. The script hooks `Map.prototype.set` to capture the `remotes` Map (detects entries with `pid,hp,team,x,y,z,ch`) and climbs the three.js scene graph from a remote's character object to find the `PerspectiveCamera`.

Aimbot:
- Needs the `Jv` instance (`inst:yes`). The script installs an `Object.prototype.remotes` setter hook that captures the instance when `remotes` is assigned during construction. That only fires if the hook is installed before the instance is constructed.
- So for aimbot via console: paste the script on the menu/lobby screen, then join a match. If you paste after you're already in a match, ESP works but aimbot will show `inst:no` (reload, paste early, rejoin).
- The userscript avoids this timing issue.

## Controls

- `F1` — toggle ESP
- `F2` — toggle aimbot
- `F3` — toggle team check
- `F4` — toggle head/chest aim point (head = `y+1.62`, chest = `y+1.2`)
- `F5` — toggle snap lines
- `F6` — toggle overlay panel
- `[` / `]` — decrease/increase aim FOV (screen pixels from crosshair, default 180)
- Hold `Right Mouse Button` — aim (when aimbot is ON). Set `window.__COD_CHEAT__.cfg.aimKey = 'always'` in console to aim without holding.

## Tuning (console)

```js
const c = window.__COD_CHEAT__.cfg;
c.aimSmooth = 0.15;   // 0 = instant snap, 0.35 = default smooth, 0.8 = slow
c.aimFov = 120;       // tighter target selection
c.aimHead = false;    // chest
c.maxDist = 300;      // ignore far targets
c.lines = true;       // draw lines from bottom-center
c.teamCheck = false;  // FFA / debug
```

## How it works (internals)

1. **Instance hook (userscript):** patches the bundle source during `fetch` to expose the `Jv` instance as `window.__COD__` at the `Qv(p)` store point.
2. **Instance hook (console fallback):** defines an `Object.prototype.remotes` setter; when any object gets a `remotes` property that is a Map and the object also has `camera/yaw/pitch`, captures it as the instance.
3. **Remotes hook:** wraps `Map.prototype.set`; when a value with `{pid,hp,team,x,y,z,ch}` is inserted, captures that Map as the remotes map.
4. **Camera:** uses `inst.camera` (three.js PerspectiveCamera). Fallback traverses `remote.ch.g.parent` up to the scene root, then finds a `PerspectiveCamera` in the scene.
5. **ESP projection:** manual three.js-style project: `world -> matrixWorldInverse -> projectionMatrix -> NDC -> screen`. Skips points behind camera (`viewZ > 0`).
6. **Aimbot:** picks the enemy whose projected aim point is closest to crosshair within `aimFov`; computes `yaw=atan2(-dx,-dz)`, `pitch=atan2(dy,dist)` from camera eye to target; lerps `inst.yaw/inst.pitch` (and `lookYaw/lookPitch`) with configurable smooth. The game's own tick reads these and sends them in the input payload.
7. **Teardown:** `window.__COD_CHEAT__.destroy()` removes the overlay and listeners.

## Operational notes

- D-GUARD is active on this game (client-side anti-cheat + server-side checks). The cheat runs in the page context; it does not patch D-GUARD. Aimbot writes normal yaw/pitch fields that the game already sends, but abrupt angle changes and impossible accuracy are detectable server-side.
- Server scoring is authoritative; this does not forge kills/damage.
- The cheat is per-page. Reloading the page removes it (re-paste or rely on the userscript).
- If the bundle is updated (new hash), the userscript's string patches still apply as long as `Qv(...)` / `new Jv(...)` keep the same shape. If they change, update the `PATCHES` anchors in `cod_cheat.user.js`.
