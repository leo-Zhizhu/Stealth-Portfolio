export const arrangements = ['Skewed', 'Wave', 'Shelf', 'Arc'] as const;
export type Arrangement = typeof arrangements[number];

export const caseWidth = 440;

// Positions are in case widths. d is the signed distance along the continuous
// carousel, including fractional positions while scrolling between tracks.
export function place(mode: Arrangement, d: number, portrait: boolean) {
  const distance = Math.abs(d);
  switch (mode) {
    case 'Skewed': {
      const lead = Math.exp(-d * d * 3);
      return {
        x: (portrait ? .14 : .28) * d + lead * (portrait ? .095 : .245),
        y: -(portrait ? .37 : .265) * d + .065 * lead,
        scale: 1 - .04 * d,
        angle: 'rotateX(19deg) rotateY(32deg)',
        depth: -d,
      };
    }
    case 'Wave': {
      const twist = Math.sin(d * .76);
      return {
        x: (portrait ? .1 : .165) * d + .07 * twist,
        y: .29 * d - .075 * twist,
        scale: 1 - .022 * distance,
        angle: `rotateZ(${twist * 27}deg) rotateX(47deg) rotateY(-29deg)`,
        depth: -d,
      };
    }
    case 'Shelf':
      return {
        x: .256 * d,
        y: 0,
        scale: 1 - .012 * distance,
        angle: `rotateY(${90 + Math.atan(d * .09) * 180 / Math.PI}deg)`,
        depth: -distance,
      };
    case 'Arc':
      return {
        x: .995 * d + .075 * d * d,
        y: -.223 * d - .035 * d * d,
        scale: 1 + .14 * d,
        angle: `rotateZ(${-14 - 4 * d}deg) rotateY(${-31 + 9 * d}deg) rotateX(23deg)`,
        depth: d,
      };
  }
}

export function caseSize(mode: Arrangement, width: number, height: number) {
  switch (mode) {
    case 'Skewed': return Math.min(height * .505, width * .73);
    case 'Wave': return Math.min(height * .505, width * .66);
    case 'Shelf': return Math.min(height * .525, width * .71);
    case 'Arc': return Math.min(height * .57, width * .68);
  }
}
