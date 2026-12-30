import { competitions } from '../../../data/competitions';
import { createView, wrap, type GlobeLayout } from './layout';
import { radians, rippleDuration } from './surface';

const turn = 2 * Math.PI;

function nearestLongitude(target: number, from: number) {
  return target + turn * Math.round((from - target) / turn);
}

// A critically damped spring with an analytic step, independent of refresh rate.
function spring(initial: number) {
  return {
    value: initial,
    speed: 0,
    advance(target: number, rate: number, dt: number, instant: boolean) {
      const distance = this.value - target;
      const decay = Math.exp(-rate * dt);
      const momentum = (this.speed + rate * distance) * dt;
      this.value = target + (distance + momentum) * decay;
      this.speed = (this.speed - rate * momentum) * decay;
      if (instant || (Math.abs(target - this.value) < 0.002 && Math.abs(this.speed) < 0.018)) {
        this.value = target;
        this.speed = 0;
      }
    },
  };
}

type Drag = {
  id: number;
  x: number;
  y: number;
  time: number;
  horizontal?: boolean;
};

export function mountGlobe(
  root: HTMLElement,
  mode: GlobeLayout,
  initial: number,
  onSelect: (index: number) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const count = competitions.length;
  const dial = spring(initial);
  const longitude = spring(competitions[initial].lng * radians);
  const latitude = spring(competitions[initial].lat * radians);
  let view = createView(root, mode);
  let selected = initial;
  let selectedStep = initial;
  let departure = competitions[initial];
  let departureLongitude = longitude.value;
  let landing = longitude.value;
  let flingDirection = 0;
  let destination: number | null = initial;
  let drag: Drag | null = null;
  let dragged = false;
  let wheelUntil = 0;
  let frameId = 0;
  let previous = 0;
  let resting = true;
  let ripple = -1;
  let highlight = 1;

  function paint() {
    view.render(dial.value, selected, {
      longitude: longitude.value,
      latitude: latitude.value,
      country: competitions[selected].country,
      highlight,
      ripple,
    });
  }

  function select(position: number, input: 'step' | 'fling' | 'jump') {
    const step = Math.round(position);
    const movement = step - selectedStep;
    if (!movement && !flingDirection && input !== 'fling') return;
    selectedStep = step;
    const next = wrap(step, count);
    if (next !== selected) {
      selected = next;
      onSelect(next);
    }

    // Wait for the fling to finish before choosing the landing meridian.
    if (input === 'fling') {
      flingDirection = -Math.sign(dial.speed);
      return;
    }

    // Pick one unwrapped destination. Recomputing the nearest longitude during
    // the animation would pull the globe back before it crossed the halfway point.
    const place = competitions[next];
    const target = place.lng * radians;
    landing = nearestLongitude(target, longitude.value);
    // Advancing the dial decreases longitude, just as it does during a fling.
    const direction = flingDirection || -Math.sign(movement);
    flingDirection = 0;
    if (input === 'jump' || reduced.matches) return;
    if (place.country === departure.country) {
      // Measure from the last stop so passing several cities doesn't queue laps.
      landing = nearestLongitude(target, departureLongitude) + direction * turn;
    }
    // A fast fling can already have passed the intended landing. Aim ahead.
    const behind = (longitude.value - landing) * direction;
    if (behind > 0) landing += direction * turn * Math.ceil(behind / turn);
  }

  function animate(now: number) {
    frameId = 0;
    const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
    previous = now;
    const instant = reduced.matches;

    // Trackpad deltas already include momentum. Only a pointer fling needs coasting.
    if (drag && now - drag.time > 75) dial.speed = 0;
    if (destination === null && !drag && now >= wheelUntil) {
      if (!instant && Math.abs(dial.speed) > 1.5) {
        dial.value += dial.speed * dt;
        dial.speed *= Math.exp(-5 * dt);
      } else {
        destination = Math.round(dial.value + (instant ? 0 : dial.speed * 0.07));
      }
    }
    if (destination !== null) dial.advance(destination, 19, dt, instant);
    const spinning = destination === null && Math.abs(dial.speed) > 5 && !instant;
    select(destination ?? dial.value, spinning ? 'fling' : 'step');
    const location = competitions[selected];
    if (spinning) {
      longitude.speed += (-0.65 * dial.speed - longitude.speed) * (1 - Math.exp(-10 * dt));
      longitude.value += longitude.speed * dt;
    } else {
      const distance = landing - longitude.value;
      // Ease into long turns, then use the usual spring for the last two radians.
      const rate = 11 / Math.max(1, Math.abs(distance) / 2);
      // Keep a fast approach from overshooting a newly selected pin.
      if (distance === 0 || longitude.speed / distance > rate) longitude.speed = rate * distance;
      longitude.advance(landing, rate, dt, instant);
    }
    latitude.advance(location.lat * radians, 11, dt, instant);

    const arrived = longitude.value === landing && latitude.value === location.lat * radians;
    if (!resting && dial.value === destination && arrived) {
      resting = true;
      root.toggleAttribute('data-resting', true);
      ripple = instant ? -1 : 0;
      dial.value = destination = selectedStep = selected;
      departure = location;
      departureLongitude = landing;
    }
    const goal = resting ? 1 : 0;
    highlight += (goal - highlight) * (1 - Math.exp(-(resting ? 6 : 16) * dt));
    if (instant || Math.abs(highlight - goal) < 0.004) highlight = goal;
    if (ripple >= 0) ripple += dt;
    if (instant || ripple > rippleDuration) ripple = -1;
    paint();

    const stillHeld = drag && destination === null && arrived && !spinning;
    if ((!resting && !stillHeld) || ripple >= 0 || highlight !== goal) {
      frameId = requestAnimationFrame(animate);
    }
  }

  function start() {
    resting = false;
    ripple = -1;
    root.removeAttribute('data-resting');
    if (frameId) return;
    previous = performance.now();
    frameId = requestAnimationFrame(animate);
  }

  function go(index: number, direct = true) {
    const here = Math.round(dial.value);
    destination = direct ? here + wrap(index - here + count / 2, count) - count / 2 : index;
    dial.speed = 0;
    if (destination === dial.value && resting) return;
    select(destination, direct ? 'jump' : 'step');
    start();
  }

  function move(delta: number) {
    go((destination ?? Math.round(dial.value)) + delta, false);
  }

  root.addEventListener('wheel', event => {
    if (event.ctrlKey || drag) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    if (event.deltaMode !== 0 || (Number.isInteger(delta) && Math.abs(delta) >= 60)) {
      move(Math.sign(delta));
    } else {
      dial.value += delta / view.step;
      dial.speed = 0;
      destination = null;
      wheelUntil = performance.now() + 105;
      start();
    }
  }, { passive: false, signal });

  root.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    dragged = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
    (event.target as Element).setPointerCapture(event.pointerId);
  }, { signal });

  root.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (drag.horizontal === undefined) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.horizontal = Math.abs(dx) > Math.abs(dy);
      dragged = true;
      root.toggleAttribute('data-dragging', true);
      dial.speed = 0;
    }
    const time = performance.now();
    const delta = -(drag.horizontal ? dx : dy) / view.step;
    const speed = delta * 1000 / Math.max(8, time - drag.time);
    dial.value += delta;
    dial.speed = Math.max(-16, Math.min(16, (dial.speed + speed) / 2));
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.time = time;
    destination = null;
    start();
  }, { signal });

  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    if (destination === null) {
      if (performance.now() - drag.time > 75 || event.type !== 'pointerup') dial.speed = 0;
      wheelUntil = 0;
      start();
    }
    root.removeAttribute('data-dragging');
    drag = null;
  }
  root.addEventListener('pointerup', release, { signal });
  root.addEventListener('pointercancel', release, { signal });
  root.addEventListener('lostpointercapture', release, { signal });
  root.addEventListener('click', event => {
    if (dragged && event.detail > 0) return;
    const target = (event.target as Element).closest<HTMLElement>('[data-index]');
    if (target) go(Number(target.dataset.index));
  }, { signal });

  let query = '';
  let typedAt = 0;
  window.addEventListener('keydown', event => {
    const switchingView = event.target instanceof Element && event.target.closest('.competition-views');
    if (event.target !== root && event.target !== document.body && !switchingView) return;
    if (event.ctrlKey || event.metaKey || event.altKey || drag) return;
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowRight') move(1);
    else if (key === 'ArrowUp' || key === 'ArrowLeft') move(-1);
    else if (key === 'Home') go(0);
    else if (key === 'End') go(count - 1);
    else if (key.length === 1 && /[a-z]/i.test(key)) {
      const now = performance.now();
      query = (now - typedAt > 700 ? '' : query) + key.toLowerCase();
      typedAt = now;
      if (query === query[0].repeat(query.length)) query = query[0];
      for (let j = 0; j < count; j++) {
        const i = (selected + j + (query.length === 1 ? 1 : 0)) % count;
        if (competitions[i].city.toLowerCase().startsWith(query)) {
          go(i);
          break;
        }
      }
    } else return;
    event.preventDefault();
    if (switchingView) root.focus({ preventScroll: true });
  }, { signal });

  function resize() {
    view = createView(root, mode);
    paint();
  }
  const observer = new ResizeObserver(() => {
    if (root.clientWidth !== view.width || root.clientHeight !== view.height) resize();
  });
  observer.observe(root);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', resize, { signal });
  root.toggleAttribute('data-resting', true);
  paint();

  return () => {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frameId);
  };
}
