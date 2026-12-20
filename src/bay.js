// Shared bay identifier painted on the hangar sign, echoed on the CRT
// header and stencilled on the visible shoulder plate.
export const BAY_ID = '03';

// Stencil template: 9 columns (0..8) x 7 rows (0..6, top to bottom).
// Two 4x7 digits separated by a single blank column.
const DIGITS = {
  '0': [
    '1111',
    '1  1',
    '1  1',
    '1  1',
    '1  1',
    '1  1',
    '1111',
  ],
  '3': [
    '1111',
    '   1',
    '   1',
    '1111',
    '   1',
    '   1',
    '1111',
  ],
};

// Calls draw(col, row) for every set pixel of the BAY_ID template.
export function forEachBayPixel(draw) {
  for (let d = 0; d < BAY_ID.length; d++) {
    const glyph = DIGITS[BAY_ID[d]];
    const x0 = d * 5; // 4 wide + 1 column gap
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 4; col++) {
        if (glyph[row][col] === '1') draw(x0 + col, row);
      }
    }
  }
}
