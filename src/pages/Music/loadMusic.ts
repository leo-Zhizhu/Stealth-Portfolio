export const loadMusic = () => import('./Music');

// Only warm the first few sleeves on intent. Fingerprinted URLs let the
// browser reuse these requests for the disc, spine and track list.
let warming: Promise<void> | undefined;

export function warmMusic() {
  warming ??= Promise.all([loadMusic(), import('../../data/music')])
    .then(([, { tracks, openingTrack }]) => {
      for (const track of tracks.slice(openingTrack - 3, openingTrack + 4)) {
        const image = new Image();
        image.decoding = 'async';
        image.src = track.cover;
      }
    })
    .catch(() => { warming = undefined; });
}
