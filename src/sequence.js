// 24 s narrative loop driving mecha/operator/terminal through their `state`
// objects + update(t, reduced). No camera moves, no footsteps.
//
// Timeline (loop time tl = t % 24):
//   0–6   irregular typing bursts; code scrolls in sync; visor dead.
//   6–12  first visor flicker dies (~7.5); second attempt ~9–10.5 with
//         shoulder jerk + terminal voltage sag; dead pause to 12.
//  12–15  correction typing burst 12–13.4, Enter ~13.4, frozen wait.
//  15–20  visor lights segment by segment (staggered), torso rises,
//         cables tense, head turns to the girl; she lifts hands, looks up.
//  20–23  held eye contact, faint motor hum.
//  23–24  fade to black, restart.
//
import { BAY_ID } from './bay.js';

const LOOP = 24;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ramp = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
// pulse that rises at a, falls at b
const pulse = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d));

// Each command drives both the display and the operator's hands.
const commands = [
  [.12, 1.44, `link(${BAY_ID})`],
  [1.93, 3.44, "bus = AUX"],
  [3.71, 4.6, "sync()"],
  [4.92, 5.96, "boot()"],
  [8.03, 8.85, "retry()"],
  [12, 13.44, "bus = MAIN"],
];

export function createSequence({ mecha, operator, terminal }) {
  const M = mecha.api.state;
  const O = operator.api.state;
  const T = terminal.api.state;

  function sampleCycle(tl, reduced) {
    T.code = `LINK: BAY ${BAY_ID}`;
    O.typing = 0;
    let keyPulse = 0;
    for (const [start, end, command] of commands) {
      if (tl < start) break;
      const progress = ramp(tl, start, end);
      const chars = progress * command.length;
      T.code += "\n> " + command.slice(0, Math.floor(chars));
      O.typing = Math.max(O.typing, pulse(tl, start, start + .12, end, end + .09));
      // keyLamp: short flash per character written while this command types
      if (progress > 0 && progress < 1)
        keyPulse = .4 + .6 * Math.abs(Math.sin(chars * Math.PI));
      if (end === 5.96 && tl > 7.6) T.code += "\n! NO LINK";
      if (end === 8.85 && tl > 10.7) T.code += "\n! LOW POWER";
    }
    O.enter = pulse(tl, 13.45, 13.59, 13.65, 13.85);
    if (tl > 13.6) T.code += "\n> boot()";
    if (tl > 15.2) T.code += "\nSYNC " + Math.floor(100 * ramp(tl, 15.2, 18.1)) + "%";
    if (tl > 18.1) T.code += "\nONLINE";

    // -------- mecha visor segments --------
    M.visor[0] = M.visor[1] = M.visor[2] = M.visor[3] = M.visor[4] = 0;
    // attempt 1: segs 0-1 gutter 6.4-7.6 then die
    const f1 = pulse(tl, 6.4, 6.7, 7.3, 7.8);
    M.visor[0] = f1 * (0.4 + 0.6 * Math.abs(Math.sin(tl * 23)));
    M.visor[1] = f1 * 0.6 * Math.abs(Math.sin(tl * 31 + 1));
    // attempt 2: segs 0-2 flare with the jerk 9-10.5, sag kills them
    const f2 = pulse(tl, 9.0, 9.3, 10.2, 10.8);
    M.visor[0] = Math.max(M.visor[0], f2 * 0.9);
    M.visor[1] = Math.max(M.visor[1], f2 * (0.5 + 0.5 * Math.sin(tl * 40)));
    M.visor[2] = f2 * 0.5;
    // wake sequence 15+: segments latch on one by one, then stable
    for (let i = 0; i < 5; i++) {
      const on = smooth(tl, 15.2 + i * 0.55, 15.8 + i * 0.55);
      const bootFlicker = on < 1 ? Math.abs(Math.sin(tl * 35 + i * 7)) : 1;
      M.visor[i] = Math.max(M.visor[i], on * bootFlicker);
      if (reduced) M.visor[i] = Math.max(on, i < 2 ? f1 * .29 : 0, i < 3 ? f2 * .49 : 0);
    }

    // -------- mecha body --------
    M.jerk = pulse(tl, 9.15, 9.3, 9.8, 10.4); // shoulder tirón on attempt 2
    M.wake = smooth(tl, 15.8, 19.5); // torso rises
    M.headTurn = smooth(tl, 17.5, 19.8); // head toward the girl
    M.cableTension = smooth(tl, 16.5, 19.5) * 0.9;
    M.hum = tl > 20 ? 0.25 + Math.sin(tl * 3) * 0.05 : 0;

    // -------- operator --------
    O.handsOff = smooth(tl, 16.8, 18.2); // lifts hands off the keyboard
    O.headUp = smooth(tl, 15.0, 15.6) * 0.4 + smooth(tl, 17.2, 18.6) * 0.6;
    O.lookAtMecha = smooth(tl, 17.8, 19.5);
    O.breath = 0.6 + smooth(tl, 20, 21) * 0.3;

    // -------- terminal --------
    T.diag = .4 + pulse(tl, 8.5, 9.0, 10.8, 11.6) * .57 + smooth(tl, 15.0, 16.0) * .49;
    // voltage sag during attempt 2
    T.sag = pulse(tl, 9.4, 9.7, 10.4, 10.9) * 0.75;
    // glow: baseline, dips on sag, warms up when visor boots
    T.glow = 0.85 + O.typing * 0.15 - T.sag * 0.5 + smooth(tl, 15.5, 17) * 0.15;
    // pilot lamps on the keyboard
    T.keyLamp = Math.max(O.typing * (reduced ? .84 : keyPulse), O.enter);
    const link = pulse(tl, .18, .56, 7.36, 7.64);
    const retry = pulse(tl, 8.46, 8.9, 9.4, 9.7);
    T.linkLamp = .68 * (link + retry + smooth(tl, 13.54, 13.82)) + .32 * smooth(tl, 17.9, 18.1);
  }

  let fade = 0;
  function tick(t, reduced) {
    const cycle = t % LOOP;
    const tl = cycle >= 23.5 ? 0 : cycle;
    sampleCycle(tl, reduced);
    fade = pulse(cycle, 23, 23.47, 23.53, 24);
    mecha.api.update(tl, reduced);
    operator.api.update(tl, reduced);
    terminal.api.update(tl, reduced);
  }
  tick.getFade = () => fade;
  return tick;
}
