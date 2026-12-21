// Shared by the broken partition and the seated pose. Local +Z faces the room.
export const partition = { x: -3.32, z: -3.935, yaw: 0 };
export const fallenBeam = { z: 1.92, depth: .21, height: .145 };
export const callTimes = [.45, 2.65, 4.85];
export const ANSWER_TIME = 7.5;
export const cameraCheck = { start:15, whisper:15.53, end:16, rate:.24 };

export const lockerPosition = {x:.35, y:0, z:-3.5};
export const lockerPull = 20.78;
// Two turns of 2.16 seconds and a short step back into position.
export const unshoe = { start:24.36, end:24.48, turn:.054, rate:1/40,
  grip:.37, clear:.58, release:.61, landing:.76 };
export const shoePhase = (t,side) => (t-unshoe.start)/unshoe.turn - (side===1 ? 1 : 0);
export const belting = { start:24.48, clasp:24.887, end:25.08, rate:1/6 };
// Three seconds of movement between the shelf pickup and the backpack cue.
export const fitting = { start:25.48, end:26.48, rate:1/3 };
export const bootStart = side => side===-1 ? 25.58 : 26.01;
export const release = { catch:38.32, unlock:39.35, open:41.95 };
