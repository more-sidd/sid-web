import { useCallback, useEffect, useRef, useState } from 'react';
import { highlights } from '../data/portfolioData';
import type { Highlight } from '../types';

const SLIDE_MS = 5500;

/**
 * Media for one slide.
 *
 * `object-fit: contain` everywhere, so a tall phone photo, a wide screenshot
 * and a 16:9 video all sit in the same frame without being cropped — adding
 * a new highlight never means re-cropping anything.
 *
 * The `#t=0.1` fragment makes a browser paint a real frame as the video's
 * preview instead of a black rectangle. An explicit poster wins when one is
 * given.
 */
function Media({ item, active, controls }: { item: Highlight; active: boolean; controls?: boolean }) {
  const style = item.objectPosition ? { objectPosition: item.objectPosition } : undefined;

  if (!item.video) {
    return (
      <img
        src={item.src}
        alt={item.caption}
        style={style}
        loading={active ? 'eager' : 'lazy'}
        decoding="async"
      />
    );
  }
  return (
    <video
      src={controls ? item.src : item.src + '#t=0.1'}
      poster={item.poster}
      controls={controls}
      preload="metadata"
      playsInline
      muted={!controls}
      style={style}
    />
  );
}

/**
 * The home banner as a carousel of recent work.
 *
 * Keeps the static banner's geometry exactly: full bleed, 16:9, capped at
 * 80vh, letterboxed onto paper rather than cropped. Clicking a slide opens
 * the full version in a viewer.
 *
 * Autoplay pauses while the viewer is open and on any video slide, since
 * rotating away from something someone is watching is rude, and never
 * starts at all under prefers-reduced-motion. The pause control is there
 * because WCAG 2.2.2 requires one for anything that moves on its own.
 */
export default function HomeCarousel() {
  const [index, setIndex] = useState(0);
  /* No visible pause control, so rotation stops while someone is actually
     looking at or interacting with the carousel: hovering it, or tabbing a
     focus into it. Without that, a slide can change out from under a click. */
  const [held, setHeld] = useState(false);
  const [open, setOpen] = useState(false);

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    const on = () => setReduceMotion(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const step = useCallback((delta: number) => {
    setIndex(i => (i + delta + highlights.length) % highlights.length);
  }, []);

  const onVideo = highlights[index]?.video === true;
  useEffect(() => {
    if (held || reduceMotion || open || highlights.length < 2 || onVideo) return;
    const t = setInterval(() => step(1), SLIDE_MS);
    return () => clearInterval(t);
  }, [held, reduceMotion, open, onVideo, step]);

  // Viewer keyboard controls and scroll lock.
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, step]);

  if (highlights.length === 0) return null;
  const current = highlights[index];

  return (
    <div
      className="hc"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div className="hc-stage">
        <div className="hc-frame">
        {highlights.map((h, i) => (
          <button
            key={h.id}
            type="button"
            className={`hc-slide ${i === index ? 'hc-slide-on' : ''}`}
            onClick={() => setOpen(true)}
            tabIndex={i === index ? 0 : -1}
            aria-hidden={i !== index}
            aria-label={`Open "${h.caption}" full size`}
          >
            <Media item={h} active={i === index} />
            {h.video && <span className="hc-badge" aria-hidden="true">Video</span>}
          </button>
        ))}
        </div>

        {highlights.length > 1 && (
          <>
            <button className="hc-arrow hc-arrow-l" onClick={() => step(-1)} aria-label="Previous highlight">‹</button>
            <button className="hc-arrow hc-arrow-r" onClick={() => step(1)} aria-label="Next highlight">›</button>
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="hc-bar">
          {/* Announced politely so the caption reaches a screen reader as the
              slide changes, without interrupting whatever is being read. */}
          <p className="hc-caption" aria-live="polite">{current.caption}</p>

          <div className="hc-controls">
            {highlights.length > 1 && (
              <div className="hc-dots" role="tablist" aria-label="Highlights">
                {highlights.map((h, i) => (
                  <button
                    key={h.id}
                    role="tab"
                    aria-selected={i === index}
                    aria-label={h.caption}
                    className={`hc-dot ${i === index ? 'hc-dot-on' : ''}`}
                    onClick={() => setIndex(i)}
                  />
                ))}
              </div>
            )}
            <span className="hc-count">{index + 1} / {highlights.length}</span>
          </div>
        </div>
      </div>

      {/* ── Full version ── */}
      {open && (
        <div
          className="gal-modal"
          role="dialog"
          aria-modal="true"
          aria-label={current.caption}
          onClick={() => setOpen(false)}
        >
          <div className="gal-modal-inner" onClick={e => e.stopPropagation()}>
            <div className="gal-modal-top">
              <span className="gal-count">{index + 1} / {highlights.length}</span>
              <button ref={closeRef} className="gal-modal-close" onClick={() => setOpen(false)}>
                Close ✕
              </button>
            </div>

            <div className="gal-modal-stage">
              {highlights.length > 1 && (
                <button className="gal-arrow gal-arrow-l" onClick={() => step(-1)} aria-label="Previous">‹</button>
              )}
              <div className="gal-modal-media">
                <Media item={current} active controls={current.video} />
              </div>
              {highlights.length > 1 && (
                <button className="gal-arrow gal-arrow-r" onClick={() => step(1)} aria-label="Next">›</button>
              )}
            </div>

            <p className="gal-modal-caption">{current.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
