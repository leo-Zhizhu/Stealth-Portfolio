import { useEffect, useEffectEvent, useRef } from 'react';

interface Props {
  draft: string;
  text: string;
  analyser?: AnalyserNode;
  ascii: boolean;
  finishing: boolean;
}

// Use the actual last line of the transcript as the landing point, including
// after a wrap or scroll. Only the newest few letters are still forming.
export function VoiceWave({ draft, text, analyser, ascii, finishing }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const settled = useRef<HTMLSpanElement>(null);
  const forming = useRef<HTMLSpanElement>(null);
  const latest = useEffectEvent(() => ({ text, analyser, ascii, finishing }));

  useEffect(() => {
    const surface = canvas.current!;
    const solid = settled.current!;
    const tail = forming.current!;
    const ctx = surface.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    // A fixed seed per dot avoids both diagonal banding and frame-to-frame flicker.
    const seeds = Float32Array.from({ length: 4096 }, () => Math.random() * Math.PI * 2);
    const samples = new Float32Array(1024);
    const sparks: { x: number; y: number; born: number; offset: number; size: number }[] = [];
    let revealed = draft.length;
    let targetX = 0, targetY = 0;
    let width = 0, height = 0;
    let amplitude = 0;
    let last = 0;
    let lastWord = 0;
    let frame = 0;

    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, window.devicePixelRatio);
      width = surface.clientWidth;
      height = surface.clientHeight;
      surface.width = width * scale;
      surface.height = height * scale;
      ctx?.setTransform(scale, 0, 0, scale, 0, 0);
      targetX = 0;
    });
    resize.observe(surface);

    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - last < 1000 / 50 || !width) return;
      const dt = Math.min(50, now - last);
      last = now;
      const { text, analyser, ascii, finishing } = latest();
      const animate = ctx && !reduced.matches;
      const remaining = text.length - revealed;
      revealed = animate ? Math.min(text.length, revealed + dt * Math.max(0.018, remaining / (finishing ? 85 : 240))) : text.length;
      const visible = text.slice(0, revealed).replace(/[\uD800-\uDBFF]$/, '');
      const changed = visible !== solid.textContent! + tail.textContent!;
      if (changed) lastWord = now;
      const forming = animate && now - lastWord < 190 && visible.length > draft.length;
      if (!targetX || changed || (!forming && tail.textContent)) {
        let index = forming ? Math.max(draft.length, visible.length - 3) : visible.length;
        if (/[\uDC00-\uDFFF]/.test(visible.charAt(index))) index--;
        solid.textContent = visible.slice(0, index);
        tail.textContent = visible.slice(index);
        const box = solid.parentElement!;
        box.scrollTop = box.scrollHeight;
        const end = tail.getClientRects();
        const point = end[end.length - 1] ?? box.getBoundingClientRect();
        const bounds = surface.getBoundingClientRect();
        targetX = point.right - bounds.left;
        targetY = point.top + point.height / 2 - bounds.top;
      }
      ctx?.clearRect(0, 0, width, height);
      if (!ctx || !animate) return;

      let power = 0;
      if (analyser) {
        analyser.getFloatTimeDomainData(samples);
        for (const sample of samples) power += sample * sample;
      }
      const level = Math.min(1, Math.sqrt(power / samples.length) * 9);
      amplitude += (level - amplitude) * (level > amplitude ? .45 : .13);
      const t = now / 1000;
      const step = ascii ? 6.1 : 5.5;
      const radius = width * .395;
      const peak = height * (.09 + .34 * amplitude) * (finishing ? .33 : 1);
      const center = width * (.49 + .048 * Math.sin(4 * t));
      const glyphs = '.,:;+/xzmW8#@';
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      let column = 0;
      for (let x = width * .5 - radius; x < width * .5 + radius; x += step) {
        let cell = 32 * column++;
        const u = (x - center) / radius;
        const envelope = Math.exp(-4.8 * u * u);
        const ridge = .84 + .16 * Math.sin(8 * u + 6 * t) + .1 * Math.cos(21 * u - 9 * t);
        const top = peak * envelope * ridge;
        for (let y = 4; y <= top + 4; y += ascii ? 9 : step) {
          const noise = .55 + .43 * Math.sin(seeds[cell++] + 6 * t);
          const light = Math.min(1, noise * 1.4 * Math.sqrt(envelope) * Math.min(1, (top + 5 - y) / 7));
          ctx.globalAlpha = light;
          if (ascii) {
            ctx.fillText(glyphs[Math.floor(light * (glyphs.length - 1))], x, height - y + 2);
          } else {
            ctx.beginPath();
            ctx.arc(x, height - y, .5 + 1.8 * light, 0, Math.PI * 2);
            ctx.fill();
          }
          if (light > .7) {
            ctx.globalAlpha = .06;
            ctx.beginPath();
            ctx.arc(x, height - y, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (forming && envelope > .55 && Math.random() < dt / 200) {
          sparks.push({ x, y: height - top, born: now, offset: Math.random() - .5, size: .9 + Math.random() });
        }
      }

      // Fly up from the crest along a quadratic arc and scatter into the glyphs.
      ctx.shadowColor = '#fff';
      ctx.shadowBlur = 5;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = (now - sparks[i].born) / 520;
        if (p >= 1) { sparks.splice(i, 1); continue; }
        const { x, y, size, offset } = sparks[i];
        const q = 1 - p;
        const px = x * q * q + 2 * q * p * (x * .74 + targetX * .26) + p * p * (targetX + offset * 35);
        const py = y * q * q + 2 * q * p * (targetY - 14 + offset * 32) + p * p * (targetY + offset * 11);
        ctx.globalAlpha = Math.min(1, q * 4) * (.75 + offset * .5);
        ctx.fillRect(px, py, size, size);
        ctx.globalAlpha *= .37;
        ctx.fillRect(px, py, (x - targetX) * .026, .8);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [draft]);

  return (
    <>
      <canvas className="voice-wave" ref={canvas} aria-hidden="true" />
      <div className="voice-text" aria-label="Live transcript">
        <span ref={settled} /><span ref={forming} />
      </div>
    </>
  );
}
