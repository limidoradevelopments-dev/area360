/**
 * ─── Stage · the phone's tilt ───
 *
 * The camera's lean from the device's orientation (motion.ts PARALLAX.tilt),
 * on screens a pointer cannot hover: a phone or a tablet, where the mouse's
 * lean never comes and a finger's movement is the scroll.
 *
 * THE WAY IT IS HELD IS THE MIDDLE. A phone is held tipped back in a hand,
 * flat on a table, sideways in bed: the lean is the orientation's departure
 * from a middle that follows it slowly (`recentre`), so a tilt of the wrist
 * leans the scene and a change of posture does not leave it leaned.
 *
 * TURNED WITH THE SCREEN. `beta` and `gamma` are the device's own axes; on
 * a screen turned to landscape they are read the way the screen is
 * (screen.orientation.angle).
 *
 * PERMISSION, ONLY WHERE THE READINGS ARE WITHHELD. iOS Safari sends no
 * readings until DeviceOrientationEvent.requestPermission() is granted, and
 * only a user gesture may call it, synchronously in its handler (WebKit
 * refuses a call deferred through a promise or a worker). Chromium has the
 * same method now, but Android's browsers send the readings without it. So
 * the listener is attached at once, and the permission is asked only if no
 * reading has come by the first tap on the scene itself — never on a page
 * load, never on a tap meant for the menu or a link; a browser that already
 * sends them never shows a prompt. A refusal is final for the visit.
 *
 * NOTHING RUNS UNSEEN. The listener is attached only while the scene is
 * seen (`setActive`), so the sensor stops when the page is hidden or the
 * hero scrolled away; no work a frame here — an event sets the lean's
 * target, and the camera's spring does the rest on the engine's frame.
 */

import { PARALLAX } from "./motion";

/** The part of the engine the tilt drives: a lean toward a point, −1…1. */
export interface TiltTarget {
  tilt(nx: number, ny: number): void;
}

interface OrientationPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

/**
 * Starts following the device's orientation for `target`, asking for it on
 * a tap on `frame` where a browser withholds it. Returns its controls:
 * whether the scene is seen (the listener only then), and the undo.
 */
export function followTilt(target: TiltTarget, frame: HTMLElement): { setActive(on: boolean): void; stop(): void } {
  const inert = { setActive() {}, stop() {} };
  if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") return inert;
  /* Only where no pointer hovers: a laptop's touch screen has a mouse too. */
  if (!window.matchMedia("(hover: none)").matches) return inert;

  const T = PARALLAX.tilt;
  /* Called on its class, never torn off it: a static method called detached
     can throw an illegal invocation. */
  const permission = DeviceOrientationEvent as unknown as OrientationPermission;
  let refused = false;
  let asked = false;
  let received = false;
  let active = false;
  let listening = false;
  /* The orientation softened (deg, along the screen), the middle it is read
     against, and when the last reading came (ms). */
  let sx = 0;
  let sy = 0;
  let mx = 0;
  let my = 0;
  let last = -1;

  const clamp = (v: number) => Math.max(-1, Math.min(1, v));

  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return;
    received = true;
    /* Read along the screen as it is turned. */
    const angle = screen.orientation?.angle ?? 0;
    let x = event.gamma;
    let y = event.beta;
    if (angle === 90) {
      x = event.beta;
      y = -event.gamma;
    } else if (angle === 270 || angle === -90) {
      x = -event.beta;
      y = event.gamma;
    } else if (angle === 180) {
      x = -event.gamma;
      y = -event.beta;
    }
    const now = event.timeStamp || performance.now();
    if (last < 0) {
      /* The first reading is the middle: no jump to where it was. */
      sx = mx = x;
      sy = my = y;
      last = now;
      return;
    }
    /* Exact first-order follows at any rate of readings (frame-rate safe,
       as ui/easing.ts approach is); a gap of seconds is taken as one. */
    const dt = Math.min(Math.max(now - last, 0) / 1000, 1);
    last = now;
    const soften = 1 - Math.exp(-dt / T.smooth);
    sx += (x - sx) * soften;
    sy += (y - sy) * soften;
    const follow = 1 - Math.exp(-dt / T.recentre);
    mx += (sx - mx) * follow;
    my += (sy - my) * follow;
    /* Tipping the phone's right side down leans right; its top away from
       the face, up. */
    target.tilt(clamp((sx - mx) / T.range), clamp((my - sy) / T.range));
  };

  const sync = () => {
    const want = active && !refused;
    if (want === listening) return;
    listening = want;
    if (want) {
      /* A fresh middle each time it comes back into view. */
      last = -1;
      window.addEventListener("deviceorientation", onOrientation);
    } else {
      window.removeEventListener("deviceorientation", onOrientation);
      target.tilt(0, 0);
    }
  };

  /* A tap on the scene, where readings are withheld: the permission asked
     in the tap's own handler. Never again once asked, or once they come. */
  const onTap = () => {
    if (asked || received || typeof permission.requestPermission !== "function") return;
    asked = true;
    frame.removeEventListener("click", onTap);
    permission
      .requestPermission()
      .then((answer) => {
        if (answer !== "granted") {
          refused = true;
          sync();
        }
      })
      .catch(() => {
        /* Not asked after all (no gesture, an iframe): it may be asked on
           the next tap. */
        asked = false;
        frame.addEventListener("click", onTap);
      });
  };
  if (typeof permission.requestPermission === "function") frame.addEventListener("click", onTap);

  return {
    setActive(on: boolean) {
      active = on;
      sync();
    },
    stop() {
      active = false;
      sync();
      frame.removeEventListener("click", onTap);
    },
  };
}
