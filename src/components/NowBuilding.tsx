import { useState } from 'react';
import { nowBuilding } from '../data/portfolioData';

/**
 * A sticky-note window pinned beside the intro, showing the thing currently
 * on the bench.
 *
 * The frame is a transparent PNG and everything else is laid over it,
 * measured from the artwork rather than eyeballed:
 *   yellow panel  2.5% / 22.4%, 94.2% x 73.4%
 *   title bar     1.9% down, 8.8% tall
 *   minimize 67.7%, maximize 78.2%, close 87.4%
 * Those numbers are the only coupling between the picture and the layout,
 * so new artwork means re-measuring them and nothing else.
 *
 * The window buttons do what the chrome implies: minimize collapses to the
 * bar, close dismisses the note. That is also why the note is no longer one
 * big <a> — a link cannot contain buttons, and a click on minimize would
 * have followed the link on its way out.
 *
 * `href` can be an external link, a PDF in /public, or an in-app route like
 * #/portfolio. With no href the content renders as plain markup.
 */
export default function NowBuilding() {
  const { title, image, href, caption } = nowBuilding;
  const [minimized, setMinimized] = useState(false);
  const [closed, setClosed] = useState(false);

  if (!title || closed) return null;

  const inner = (
    <>
      {image && (
        <div className="sticky-thumb">
          <img src={image} alt="" loading="lazy" />
        </div>
      )}
      <p className="sticky-title">{title}</p>
      {caption && <p className="sticky-caption">{caption}</p>}
    </>
  );

  // Only a real external URL gets a new tab; an in-app hash route must not.
  const external = href ? /^https?:/i.test(href) : false;

  return (
    <div className={`sticky ${minimized ? 'is-min' : ''}`}>
      {/* The overlays are positioned in percentages of the frame. This
          wrapper always keeps the frame's full height, so collapsing the
          outer box cannot move them: minimizing clips this, it does not
          resize it. */}
      <div className="sticky-win">
      <img className="sticky-frame" src="/gallery/sticky-note.png" alt="" aria-hidden="true" />

      <span className="sticky-winlabel">what&rsquo;s cooking right now?</span>

      <button
        type="button"
        className="sticky-btn sticky-btn-min"
        onClick={() => setMinimized(m => !m)}
        aria-expanded={!minimized}
        aria-label={minimized ? 'Expand the note' : 'Minimize the note'}
      />
      <button
        type="button"
        className="sticky-btn sticky-btn-close"
        onClick={() => setClosed(true)}
        aria-label="Close the note"
      />

      {!minimized && (
        href ? (
          <a
            className="sticky-content"
            href={href}
            aria-label={`Currently building: ${title}`}
            {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            {inner}
          </a>
        ) : (
          <div className="sticky-content">{inner}</div>
        )
      )}
      </div>
    </div>
  );
}
