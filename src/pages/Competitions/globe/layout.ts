import { createSurface, radians, type Frame, type View } from './surface';
import { competitions } from '../../../data/competitions';

export type GlobeLayout = 'globe' | 'horizon';
export const wrap = (n: number, length: number) => (n % length + length) % length;

function geometry(root: HTMLElement, mode: GlobeLayout) {
  const { width, height, left, bottom } = root.getBoundingClientRect();
  const caption = root.parentElement!.querySelector('.competition-caption')!.getBoundingClientRect();
  const horizon = mode === 'horizon';
  const stacked = !horizon && caption.top >= bottom;
  const arc = horizon || (stacked && width < 680);
  const besideCaption = horizon && caption.right < left;
  const x = width / 2 - (stacked && !arc ? 80 : 0);
  const top = width < 680 ? 50 : 64;
  const available = stacked ? x - 8 : x - (caption.right - left) - Math.min(32, width * 0.024);
  const radius = horizon
    ? Math.max(width * 0.48, (height - top) * (besideCaption ? 0.7 : 1.04))
    : Math.max(1, Math.min(available, (height - (arc ? top : 0)) * (stacked ? 0.48 : 0.455)));
  const y = horizon ? top + radius : (height + (arc ? top : 0)) / 2;
  const tilt = horizon ? Math.asin(1 - 0.42 * (height - top) / radius) : 0;
  return { arc, radius, x, y, tilt, width, height };
}

// Space names by their measured widths on the horizon and by line height on the side.
function makeDial(root: HTMLElement, view: View & { arc: boolean }) {
  const labels = [...root.querySelectorAll<HTMLElement>('[role="option"]')];
  const { x, y, radius, width, height, arc } = view;
  const orbit = radius + (width < 680 ? 28 : 39);
  const pitch = Math.min(0.18, Math.max(0.146, (height < 400 ? 31 : 42) / orbit));
  const gap = Math.max(34, orbit * 0.087);
  let total = 0;
  const stops = labels.map(label => {
    const length = label.offsetWidth;
    const center = total + length / 2;
    total += length + gap;
    return center;
  });
  const span = arc
    ? Math.min(1.38, Math.asin(Math.min(1, width / 2 / orbit)), total / (2 * orbit))
    : Math.min(1.15, pitch * labels.length / 2);
  const positionOf = (i: number) => stops[wrap(i, stops.length)] + Math.floor(i / stops.length) * total;

  return (position: number) => {
    const i = Math.floor(position);
    const offset = positionOf(i) + (positionOf(i + 1) - positionOf(i)) * (position - i);

    labels.forEach((label, index) => {
      const delta = wrap(index - position + labels.length / 2, labels.length) - labels.length / 2;
      const distance = wrap(stops[index] - offset + total / 2, total) - total / 2;
      const angle = arc ? distance / orbit : delta * pitch;
      const fade = Math.max(0, 1 - (Math.abs(angle) / span) ** 2.5);
      const weight = Math.max(0, 1 - Math.abs(delta));
      const left = x + orbit * (arc ? Math.sin(angle) : Math.cos(angle));
      const top = y + orbit * (arc ? -Math.cos(angle) : Math.sin(angle));
      label.style.opacity = String(fade * (0.48 + 0.52 * weight));
      label.style.pointerEvents = fade < 0.1 ? 'none' : '';
      label.style.transform = `translate3d(${left}px,${top}px,0) translate(${arc ? '-50%' : '0'},-50%) rotate(${angle}rad)`;
      label.style.setProperty('--bracket', String(Math.max(0, weight * 3 - 2)));
    });
  };
}

// One pin per location. The dial also reaches visits to the same site and
// nearby cities whose hit areas would otherwise overlap at this scale.
function placePins(root: HTMLElement, view: View, index: number) {
  const current = competitions[index];
  const pitch = current.lat * radians - view.tilt;
  const occupied = [{ x: view.x, y: view.y - view.radius * Math.sin(view.tilt) }];
  root.querySelectorAll<HTMLElement>('.competition-place').forEach((pin, i) => {
    const place = competitions[i];
    const angle = (place.lng - current.lng) * radians;
    const lat = place.lat * radians;
    const depth = Math.cos(lat) * Math.cos(angle);
    const z = Math.sin(lat) * Math.sin(pitch) + depth * Math.cos(pitch);
    const x = view.x + view.radius * Math.cos(lat) * Math.sin(angle);
    const y = view.y - view.radius * (Math.sin(lat) * Math.cos(pitch) - depth * Math.sin(pitch));
    pin.hidden = z < 0.18 || occupied.some(p => Math.hypot(p.x - x, p.y - y) < 14);
    if (!pin.hidden) {
      occupied.push({ x, y });
      pin.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    }
  });
}

export function createView(root: HTMLElement, mode: GlobeLayout) {
  const view = geometry(root, mode);
  const { arc, x, y, radius, tilt } = view;
  root.toggleAttribute('data-arc', arc);
  root.style.setProperty('--pin-x', `${x}px`);
  root.style.setProperty('--pin-y', `${y - radius * Math.sin(tilt)}px`);

  const dial = makeDial(root, view);
  const draw = createSurface(root.querySelector('canvas')!, view);
  let lastPosition: number | undefined;
  let lastPlace: number | undefined;
  return {
    width: Math.round(view.width),
    height: Math.round(view.height),
    step: arc ? 92 : 52,
    render(position: number, selected: number, frame: Frame) {
      if (lastPosition !== position) {
        dial(position);
        lastPosition = position;
      }
      if (lastPlace !== selected) {
        placePins(root, view, selected);
        lastPlace = selected;
      }
      draw(frame);
    },
  };
}
