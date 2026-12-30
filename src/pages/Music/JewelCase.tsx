import { memo } from 'react';
import type { Track } from '../../data/music';
import './JewelCase.css';

interface Props {
  track: Track;
  open?: boolean;
  priority?: boolean;
}

function Spine({ track, face }: { track: Track; face: 'label' | 'side' | 'reverse' }) {
  return (
    <span className={`jewel-spine jewel-${face}`}>
      <img src={track.cover} alt="" draggable={false} decoding="async" loading="lazy" />
      <span>{track.title} <small>{track.artist}</small></span>
    </span>
  );
}

// 440 × 384 × 32 units. The tray stays fixed when the clear front folds to the left.
export const JewelCase = memo(function JewelCase({ track, open, priority }: Props) {
  return (
    <span className="jewel" aria-hidden="true">
      <span className="jewel-face jewel-front">
        <span className="jewel-disc">
          <img src={track.cover} alt="" draggable={false} decoding="async"
            loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />
        </span>
      </span>
      <span className="jewel-face jewel-back">
        <span className="jewel-disc"><span className="jewel-spectrum" /></span>
      </span>
      <Spine track={track} face="label" />
      <Spine track={track} face="side" />
      <Spine track={track} face="reverse" />
      <span className="jewel-edge jewel-top" />
      <span className="jewel-edge jewel-bottom" />
      <span className="jewel-edge jewel-right" />
      <span className={open ? 'jewel-lid is-open' : 'jewel-lid'} />
    </span>
  );
});
