import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playBookCloseSound,
  playCoverCreakSound,
  playMultiPageRiffle,
  playPageTurnSound,
  startPageFlippingAudio,
  stopPageFlippingAudio,
} from '../lib/audio.js';
import ExperienceRoadmap from './ExperienceRoadmap.jsx';

const TOTAL_FRAMES = 190;
const FPS = 25; // 25 frames/sec cinematic cadence (~7.6s total playback)

// Pad frame number to 4 digits (e.g. 1 -> "0001")
function pad4(n) {
  return String(n).padStart(4, '0');
}

// Module-level persistent frame cache: preloads all 190 Google Flow frames once
const globalFrameCache = new Map();
let preloadingStarted = false;

function preloadAllFrames() {
  if (preloadingStarted || typeof window === 'undefined') return;
  preloadingStarted = true;

  // Priority 1: Key stage milestones (instant readiness)
  const milestones = [1, 25, 48, 75, 110, 140, 160, 190];
  for (const idx of milestones) {
    const img = new Image();
    img.src = `/book_video_frames/frame_${pad4(idx)}.webp`;
    img.onload = () => {
      globalFrameCache.set(idx, img);
    };
  }

  // Priority 2: Full chronological sequence
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    if (globalFrameCache.has(i)) continue;
    const img = new Image();
    img.src = `/book_video_frames/frame_${pad4(i)}.webp`;
    img.onload = () => {
      globalFrameCache.set(i, img);
    };
  }
}

// Start preloading immediately upon module evaluation
if (typeof window !== 'undefined') {
  preloadAllFrames();
}

export default function CinematicBook({ phase, activeChapter: propChapter, onSelect, onBackToContents, onClose }) {
  const isOpening = phase === 'opening';
  const isContents = phase === 'contents' || phase === 'chapter';
  const isClosing = phase === 'closing';
  const isActive = isOpening || isContents;

  const canvasRef = useRef(null);
  const animStateRef = useRef('IDLE');
  const [animState, setAnimState] = useState('IDLE');

  // Chapter Navigation & Camera Zoom State
  const [selectedChapter, setSelectedChapter] = useState(propChapter || null);
  const [isZoomed, setIsZoomed] = useState(Boolean(propChapter));
  const [isFlippingPage, setIsFlippingPage] = useState(false);
  const [inkRevealed, setInkRevealed] = useState(false);
  const flipAnimIdRef = useRef(null);

  const isAnimatingRef = useRef(false);
  const animFrameIdRef = useRef(null);
  const startTimeRef = useRef(null);
  const currentFrameRef = useRef(1);

  const changeAnimState = useCallback((newState) => {
    if (animStateRef.current !== newState) {
      animStateRef.current = newState;
      setAnimState(newState);
    }
  }, []);

  // Sync prop chapter if provided by parent
  useEffect(() => {
    if (propChapter !== undefined && propChapter !== selectedChapter) {
      setSelectedChapter(propChapter);
      setIsZoomed(Boolean(propChapter));
    }
  }, [propChapter, selectedChapter]);

  // Trigger preloading on mount if not already begun
  useEffect(() => {
    preloadAllFrames();
  }, []);

  // Helper to draw a specific frame onto the 1920x1080 canvas
  const drawFrame = useCallback((frameNum) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(frameNum)));
    let img = globalFrameCache.get(clamped);

    // Graceful fallback to nearest decoded frame
    if (!img) {
      for (let offset = 1; offset <= 20; offset++) {
        if (globalFrameCache.has(clamped - offset)) {
          img = globalFrameCache.get(clamped - offset);
          break;
        }
        if (globalFrameCache.has(clamped + offset)) {
          img = globalFrameCache.get(clamped + offset);
          break;
        }
      }
    }

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, 1920, 1080);
    }
  }, []);

  // 2. High-Precision Coordinated Animation Playback Loop
  // IDLE -> FRAME_BASED_ROTATION -> COVER_OPENING -> PAGE_FLIPPING + CAMERA_TRANSITION -> PAGE_STOP -> FINAL_ZOOM -> PORTFOLIO_REVEAL
  useEffect(() => {
    if (!isOpening) return;
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    changeAnimState('FRAME_BASED_ROTATION');
    startTimeRef.current = performance.now();
    currentFrameRef.current = 1;
    // Paint first frame immediately to eliminate any flash
    drawFrame(1);

    let coverAudioPlayed = false;
    let flippingAudioStarted = false;
    let flippingAudioStopped = false;

    const renderLoop = (now) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      // Precise frame calculation at 25 fps
      const targetFrame = Math.min(TOTAL_FRAMES, Math.max(1, 1 + Math.floor(elapsed * FPS)));
      currentFrameRef.current = targetFrame;

      // Stage 1: FRAME_BASED_ROTATION (Frames 1 - 25)
      // Book rotates flat on table around its vertical axis from diagonal to straight reading position

      // Stage 2: COVER_OPENING (Frames 26 - 48)
      if (targetFrame >= 26 && targetFrame < 49) {
        if (!coverAudioPlayed) {
          coverAudioPlayed = true;
          changeAnimState('COVER_OPENING');
          playCoverCreakSound();
        }
      }

      // Stage 3 & 4: PAGE_FLIPPING + CAMERA_TRANSITION (Frames 49 - 140)
      if (targetFrame >= 49 && targetFrame < 141) {
        if (!flippingAudioStarted) {
          flippingAudioStarted = true;
          changeAnimState('PAGE_FLIPPING + CAMERA_TRANSITION');
          startPageFlippingAudio();
        }
      }

      // Stage 5: PAGE_STOP (Frames 141 - 160)
      // Overhead top-down view reached; page flipping stops; audio ramps down
      if (targetFrame >= 141 && targetFrame < 161) {
        if (!flippingAudioStopped) {
          flippingAudioStopped = true;
          changeAnimState('PAGE_STOP');
          stopPageFlippingAudio();
        }
      }

      // Stage 6: FINAL_ZOOM (Frames 161 - 189)
      if (targetFrame >= 161 && targetFrame < TOTAL_FRAMES) {
        changeAnimState('FINAL_ZOOM');
      }

      // Render the current frame to the canvas
      drawFrame(targetFrame);

      if (targetFrame < TOTAL_FRAMES) {
        animFrameIdRef.current = requestAnimationFrame(renderLoop);
      } else {
        // Stage 7: PORTFOLIO_REVEAL (Settled on Frame 190)
        changeAnimState('PORTFOLIO_REVEAL');
        isAnimatingRef.current = false;
      }
    };

    animFrameIdRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      stopPageFlippingAudio();
    };
  }, [isOpening, drawFrame, changeAnimState]);

  // Component unmount cleanup
  useEffect(() => {
    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (flipAnimIdRef.current) cancelAnimationFrame(flipAnimIdRef.current);
      stopPageFlippingAudio();
    };
  }, []);

  // Handle direct contents phase (e.g. reload or navigation)
  useEffect(() => {
    if (isContents && animStateRef.current !== 'PORTFOLIO_REVEAL') {
      currentFrameRef.current = TOTAL_FRAMES;
      drawFrame(TOTAL_FRAMES);
      changeAnimState('PORTFOLIO_REVEAL');
      isAnimatingRef.current = false;
    }
  }, [isContents, drawFrame, changeAnimState]);

  // Automatically mark ink as settled after reveal duration completes (~5s)
  useEffect(() => {
    if (animState === 'PORTFOLIO_REVEAL' && !inkRevealed) {
      const timer = window.setTimeout(() => {
        setInkRevealed(true);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [animState, inkRevealed]);

  // Master Multiple Page Turning Animation using the authentic Google Flow frames
  const triggerPageTurn = useCallback((targetChapterId) => {
    if (isFlippingPage || isAnimatingRef.current) return;
    if (flipAnimIdRef.current) cancelAnimationFrame(flipAnimIdRef.current);

    setIsFlippingPage(true);
    setInkRevealed(true);
    if (!targetChapterId) {
      setIsZoomed(false);
    }
    playMultiPageRiffle();

    const FLIP_START_FRAME = 116;
    const FLIP_END_FRAME = 160;
    const FLIP_DURATION = 1400; // 1.4s authentic multi-page riffle playback matching audio
    const startTime = performance.now();

    const pageFlipLoop = (now) => {
      const elapsed = now - startTime;
      const linearProgress = Math.min(1, elapsed / FLIP_DURATION);
      // Smooth organic cubic easing
      const progress = linearProgress < 0.5
        ? 2 * linearProgress * linearProgress
        : -1 + (4 - 2 * linearProgress) * linearProgress;

      const targetF = Math.min(
        FLIP_END_FRAME,
        Math.max(FLIP_START_FRAME, Math.round(FLIP_START_FRAME + (FLIP_END_FRAME - FLIP_START_FRAME) * progress))
      );
      drawFrame(targetF);

      if (linearProgress < 1) {
        flipAnimIdRef.current = requestAnimationFrame(pageFlipLoop);
      } else {
        // Settle on clean reference frame 190 and glide camera zoom onto open spread
        drawFrame(TOTAL_FRAMES);
        setSelectedChapter(targetChapterId);
        setIsFlippingPage(false);
        setIsZoomed(Boolean(targetChapterId));
        if (targetChapterId && onSelect) onSelect(targetChapterId);
        if (!targetChapterId && onBackToContents) onBackToContents();
      }
    };

    flipAnimIdRef.current = requestAnimationFrame(pageFlipLoop);
  }, [isFlippingPage, drawFrame, onSelect, onBackToContents]);

  // Interactive Chapter Click: Plays authentic multiple page turn and opens chapter
  const handleOpenChapter = useCallback((chapterId) => {
    triggerPageTurn(chapterId);
  }, [triggerPageTurn]);

  // Return to Table of Contents Index: Plays authentic multiple page turn and opens index
  const handleReturnToIndex = useCallback(() => {
    triggerPageTurn(null);
  }, [triggerPageTurn]);

  // Handle book closing
  const handleClose = useCallback(() => {
    if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    if (flipAnimIdRef.current) cancelAnimationFrame(flipAnimIdRef.current);
    stopPageFlippingAudio();
    playBookCloseSound();
    changeAnimState('IDLE');
    setSelectedChapter(null);
    setIsZoomed(false);
    setInkRevealed(false);
    setIsFlippingPage(false);
    isAnimatingRef.current = false;
    if (onClose) onClose();
  }, [onClose, changeAnimState]);

  // Keyboard shortcut listener (Escape to close or return to index)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedChapter) {
          handleReturnToIndex();
        } else if (animStateRef.current === 'PORTFOLIO_REVEAL' || isContents) {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedChapter, isContents, handleReturnToIndex, handleClose]);

  // Shared bottom page navigation (Return to Contents + Next Page)
  const renderChapterBottomNav = (onReturn, nextChapterId) => (
    <nav className="folio-bottom-nav" aria-label="Page navigation">
      {onReturn ? (
        <button type="button" className="folio-nav-link return-index-link" onClick={onReturn}>
          <span>←</span> Return to Contents
        </button>
      ) : (
        <span />
      )}
      {nextChapterId && (
        <button
          type="button"
          className="folio-nav-link next-page-link"
          onClick={() => handleOpenChapter(nextChapterId)}
        >
          Next Page <span>→</span>
        </button>
      )}
    </nav>
  );

  // Master Folio Content Renderer
  const renderFolioContent = (chapterId, onReturn) => {
    if (!chapterId || chapterId === 'contents') {
      return (
        <div className={`toc-inscribed-page ${inkRevealed ? 'toc-ink-settled' : 'toc-ink-revealing'}`}>
          <header className="toc-page-header">
            <span className="toc-flourish-crown">✦ · ⚜ · ✦</span>
            <h2 className="toc-book-title">CONTENTS</h2>
            <div className="antique-parchment-rule" />
          </header>

          <nav className="toc-inscribed-entries" aria-label="Table of Contents">
            {/* I. AUTHOR EPILOGUE */}
            <div
              className="toc-chapter-row"
              role="button"
              tabIndex={isFlippingPage ? -1 : 0}
              onClick={() => handleOpenChapter('epilogue')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenChapter('epilogue')}
            >
              <div className="toc-row-title-wrap">
                <span className="toc-roman-numeral">I.</span>
                <span className="toc-chapter-title">AUTHOR EPILOGUE</span>
              </div>
            </div>

            {/* II. EXPERIENCE */}
            <div
              className="toc-chapter-row"
              role="button"
              tabIndex={isFlippingPage ? -1 : 0}
              onClick={() => handleOpenChapter('experience')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenChapter('experience')}
            >
              <div className="toc-row-title-wrap">
                <span className="toc-roman-numeral">II.</span>
                <span className="toc-chapter-title">EXPERIENCE</span>
              </div>
            </div>

            {/* III. SELECTED CHRONICLES */}
            <div
              className="toc-chapter-row"
              role="button"
              tabIndex={isFlippingPage ? -1 : 0}
              onClick={() => handleOpenChapter('chronicles')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenChapter('chronicles')}
            >
              <div className="toc-row-title-wrap">
                <span className="toc-roman-numeral">III.</span>
                <span className="toc-chapter-title">SELECTED CHRONICLES</span>
              </div>
            </div>

            {/* IV. FUTURE GOALS & INTERESTS */}
            <div
              className="toc-chapter-row"
              role="button"
              tabIndex={isFlippingPage ? -1 : 0}
              onClick={() => handleOpenChapter('future')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenChapter('future')}
            >
              <div className="toc-row-title-wrap">
                <span className="toc-roman-numeral">IV.</span>
                <span className="toc-chapter-title">FUTURE GOALS &amp; INTERESTS</span>
              </div>
            </div>
          </nav>

          <footer className="toc-page-footer">
            <div className="antique-parchment-rule-short" />
            <span className="toc-colophon-mark">⚜</span>
          </footer>
        </div>
      );
    }

    if (chapterId === 'epilogue') {
      return (
        <div className="chapter-folio-view">
          <div className="folio-top-bar">
            <span className="folio-leaf-indicator">FOLIO I · 03</span>
          </div>

          <div className="chapter-page-content">
            <div className="chapter-eyebrow">
              <span className="eyebrow-accent">✦</span> THE AUTHOR <span className="eyebrow-accent">✦</span>
            </div>
            <h2 className="chapter-heading">Author Epilogue</h2>
            <p className="chapter-subheading">About the Maker · Philosophy &amp; Narrative</p>
            <div className="antique-parchment-rule" />

            <div className="chapter-body-placeholder">
              <div className="placeholder-prose-block prose-centered">
                <p className="lead-paragraph">
                  I am a <strong className="ink-highlight-crimson">Creative MERN Stack Developer</strong> &amp; <strong className="ink-highlight-crimson">Freelancer</strong> with <strong className="ink-highlight">3+ real-world projects</strong>.
                </p>
                <p className="secondary-paragraph">
                  Building these taught me <strong className="ink-highlight">new tools</strong> to craft <strong className="ink-highlight">secure websites</strong> with <strong className="ink-highlight">impressive animations</strong>.
                </p>
                <p className="secondary-paragraph">
                  Through <strong className="ink-highlight-crimson">5+ hackathons</strong>, I adopt <strong className="ink-highlight">modern tech</strong>—growing technically &amp; <strong className="ink-highlight">professionally</strong>.
                </p>
              </div>
            </div>
          </div>

          {renderChapterBottomNav(onReturn, 'experience')}
        </div>
      );
    }

    if (chapterId === 'experience') {
      return (
        <div className="chapter-folio-view chapter-folio-passthrough">
          <div className="folio-top-bar">
            <span className="folio-leaf-indicator">FOLIO II · 09</span>
          </div>

          {renderChapterBottomNav(onReturn, 'chronicles')}
        </div>
      );
    }

    if (chapterId === 'chronicles') {
      return (
        <div className="chapter-folio-view">
          <div className="folio-top-bar">
            <span className="folio-leaf-indicator">FOLIO III · 17</span>
          </div>

          <div className="chapter-page-content">
            <div className="chapter-eyebrow">
              <span className="eyebrow-accent">✦</span> SELECTED WORKS <span className="eyebrow-accent">✦</span>
            </div>
            <h2 className="chapter-heading">Selected Chronicles</h2>
            <p className="chapter-subheading">Project Data, Technical Case Studies &amp; Archives</p>
            <div className="antique-parchment-rule" />

            <div className="chapter-body-placeholder">
              <div className="chronicles-inscribed-list">
                <div className="chronicle-ink-entry">
                  <div className="chronicle-ink-head">
                    <span className="chronicle-vol">VOL. I</span>
                    <span className="chronicle-ink-name">Lumen Journal</span>
                    <span className="chronicle-ink-date">2025</span>
                  </div>
                  <p className="chronicle-ink-text">A digital reading room scored with light, interactive typography, and dynamic ambient illumination.</p>
                </div>

                <div className="chronicle-ink-entry">
                  <div className="chronicle-ink-head">
                    <span className="chronicle-vol">VOL. II</span>
                    <span className="chronicle-ink-name">Forma Studio</span>
                    <span className="chronicle-ink-date">2025</span>
                  </div>
                  <p className="chronicle-ink-text">Tactile product interface and generative canvas geometries exploring organic haptic feedback.</p>
                </div>

                <div className="chronicle-ink-entry">
                  <div className="chronicle-ink-head">
                    <span className="chronicle-vol">VOL. III</span>
                    <span className="chronicle-ink-name">The Codex Engine</span>
                    <span className="chronicle-ink-date">2024</span>
                  </div>
                  <p className="chronicle-ink-text">Proprietary narrative codex system with 60 FPS frame sequence synchronization and spatial audio.</p>
                </div>
              </div>

              <div className="folio-flourish">⚜ · ✦ · ⚜</div>
            </div>
          </div>

          {renderChapterBottomNav(onReturn, 'future')}
        </div>
      );
    }

    if (chapterId === 'future') {
      return (
        <div className="chapter-folio-view">
          <div className="folio-top-bar">
            <span className="folio-leaf-indicator">FOLIO IV · 25</span>
          </div>

          <div className="chapter-page-content">
            <div className="chapter-eyebrow">
              <span className="eyebrow-accent">✦</span> HORIZONS &amp; VISION <span className="eyebrow-accent">✦</span>
            </div>
            <h2 className="chapter-heading">Future Goals &amp; Interests</h2>
            <p className="chapter-subheading">Aspirations, Research &amp; Future Inventions</p>
            <div className="antique-parchment-rule" />

            <div className="chapter-body-placeholder">
              <div className="focus-inscribed-list">
                <div className="focus-ink-block">
                  <div className="focus-ink-tag">✦ SPATIAL WORLDS</div>
                  <h4 className="focus-ink-head">Volumetric &amp; Cinematic Narratives</h4>
                  <p className="focus-ink-body">Merging physical museum aesthetics, WebGPU real-time shaders, and spatial audio to build exploratory environments.</p>
                </div>

                <div className="focus-ink-block">
                  <div className="focus-ink-tag">✦ ACOUSTIC TACTILITY</div>
                  <h4 className="focus-ink-head">Organic Haptic Web Systems</h4>
                  <p className="focus-ink-body">Synthesized physics-based micro-acoustics calibrated to scroll velocity, finger momentum, and friction.</p>
                </div>

                <div className="focus-ink-block">
                  <div className="focus-ink-tag">✦ COLLABORATION</div>
                  <h4 className="focus-ink-head">Ateliers &amp; Visionary Houses</h4>
                  <p className="focus-ink-body">Partnering with design houses, authors, and experimental studios to construct lasting digital monographs.</p>
                </div>
              </div>

              <div className="folio-flourish">⚜ · ✦ · ⚜</div>
            </div>
          </div>

          {renderChapterBottomNav(onReturn, null)}
        </div>
      );
    }

    return null;
  };

  if (!isActive && !isClosing) {
    return null;
  }

  return (
    <div
      className={`frame-book-animation-container ${isActive ? 'active' : ''} state-${animState}`}
      role="region"
      aria-label="Interactive Cinematic Antique Book"
    >
      {/* Book Stage Rig: Smoothly zooms onto open two-page spread when reading a chapter */}
      <div className={`book-zoom-rig ${isZoomed ? 'camera-zoomed-in' : 'camera-overhead'}`}>
        {/* 1920x1080 HTML5 Canvas rendering Google Flow frame sequence */}
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="book-animation-canvas"
        />

        {/* =====================================================================
            LEFT-PAGE AUTHOR FRONTISPIECE PLATE:
            Displays Akarshana's portrait mounted on the left parchment page
            when Author Epilogue is open; stays clean & blank on Contents
            ===================================================================== */}
        <div
          className={`book-left-page-overlay ${animState === 'PORTFOLIO_REVEAL' && selectedChapter === 'epilogue'
            ? 'overlay-visible'
            : 'overlay-hidden'
            } ${isFlippingPage ? 'overlay-flipping' : ''}`}
          aria-hidden={selectedChapter !== 'epilogue'}
        >
          {selectedChapter === 'epilogue' && (
            <figure className="author-portrait-plate">
              <div className="portrait-plate-frame">
                <div className="portrait-image-wrap">
                  <img
                    src="/assets/author_portrait.webp"
                    alt="Akarshana — Author Portrait"
                    className="author-portrait-img"
                  />
                </div>
              </div>

              <figcaption className="portrait-plate-caption">
                <div className="portrait-caption-name">AKARSHANA</div>
                <div className="portrait-caption-role">Creative MERN Stack Developer</div>
              </figcaption>
            </figure>
          )}
        </div>

        {/* =====================================================================
            FULL TWO-PAGE TREASURE MAP SPREAD (EXPERIENCE CHAPTER):
            Spans across both left and right open parchment pages
            ===================================================================== */}
        {animState === 'PORTFOLIO_REVEAL' && selectedChapter === 'experience' && !isFlippingPage && (
          <div className="book-treasure-spread-overlay">
            <ExperienceRoadmap />
          </div>
        )}

        {/* =====================================================================
            RIGHT-PAGE OVERLAY: Positioned strictly within the right page of Frame 190
            RIGHT PAGE: Table of Contents Index OR Chapter Folio Page
            All text inked directly onto the parchment (Zero tabular/card backgrounds)
            During page turn, overlay fades out cleanly while canvas flips real pages
            ===================================================================== */}
        <div
          className={`book-right-page-overlay ${animState === 'PORTFOLIO_REVEAL' ? 'overlay-visible' : 'overlay-hidden'
            } ${isFlippingPage ? 'overlay-flipping' : ''} ${selectedChapter === 'experience' ? 'overlay-passthrough' : ''
            }`}
        >
          {/* Top Close Folio Return Button (visible on index view) */}
          {!selectedChapter && !isFlippingPage && (
            <button
              type="button"
              className="book-close-button"
              onClick={handleClose}
              aria-label="Close Tome"
              title="Return to Library (Esc)"
            >
              ✕ Close Folio
            </button>
          )}

          {/* Scrollable Folio Parchment Container */}
          <div className="folio-scroll-container">
            {renderFolioContent(selectedChapter, handleReturnToIndex)}
          </div>
        </div>
      </div>
    </div>
  );
}

