import { useCallback, useEffect, useRef, useState } from 'react';
import { playBookOpenSound, playSpotlightOnSound } from '../lib/audio.js';

const TOTAL_FRAMES = 240;

// Frames 232 to 240 have ZERO camera movement (exact 0,0 alignment with Frame 240)
// This guarantees the fireplace is 100% static with no shifting or horizontal movement bug
const FIRE_MIN_FRAME = 232;
const FIRE_CYCLE_LEN = 8; // 240 - 232

function pad4(n) {
  return String(n).padStart(4, '0');
}

export default function LandingScene({ phase, onReady, onBookClick, children }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const dustCanvasRef = useRef(null);

  const imagesRef = useRef(new Map());
  const cleanDeskPatchRef = useRef(null);
  const targetFrameRef = useRef(1);
  const currentFrameRef = useRef(1);
  const spotlightSoundPlayedRef = useRef(false);

  const maskCanvasRef = useRef(null);
  const flameCanvasRef = useRef(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Initialize offscreen canvases and pre-compute smooth cosine feathered alpha mask
  // Eliminates all hard clipping seams, box boundaries, and overlap lines over the fireplace
  useEffect(() => {
    const SW = 380;
    const SH = 220;
    const featherLeft = 70;
    const featherRight = 70;
    const featherTop = 50;
    const featherBottom = 40;

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = SW;
    maskCanvas.height = SH;
    const mctx = maskCanvas.getContext('2d');
    if (!mctx) return;

    const imgData = mctx.createImageData(SW, SH);
    const data = imgData.data;

    for (let y = 0; y < SH; y++) {
      let fy = 1.0;
      if (y < featherTop) {
        fy = 0.5 - 0.5 * Math.cos((Math.PI * y) / featherTop);
      } else if (y > SH - featherBottom) {
        fy = 0.5 - 0.5 * Math.cos((Math.PI * (SH - y)) / featherBottom);
      }

      for (let x = 0; x < SW; x++) {
        let fx = 1.0;
        if (x < featherLeft) {
          fx = 0.5 - 0.5 * Math.cos((Math.PI * x) / featherLeft);
        } else if (x > SW - featherRight) {
          fx = 0.5 - 0.5 * Math.cos((Math.PI * (SW - x)) / featherRight);
        }

        const alpha = Math.round(255 * fx * fy);
        const idx = (y * SW + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = alpha;
      }
    }

    mctx.putImageData(imgData, 0, 0);
    maskCanvasRef.current = maskCanvas;

    const flameCanvas = document.createElement('canvas');
    flameCanvas.width = SW;
    flameCanvas.height = SH;
    flameCanvasRef.current = flameCanvas;

    // Preload clean desk patch for seamless 3D book rotation
    const patch = new Image();
    patch.src = '/assets/clean_desk_patch.webp';
    patch.onload = () => {
      cleanDeskPatchRef.current = patch;
    };
  }, []);

  // Helper to draw the full 1920x1080 video frame onto the canvas
  const drawFrame = useCallback((frameNum) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(frameNum)));
    let imgToDraw = imagesRef.current.get(clamped);

    // If target frame is still decoding, find closest available frame
    if (!imgToDraw) {
      for (let offset = 1; offset <= 25; offset++) {
        if (imagesRef.current.has(clamped - offset)) {
          imgToDraw = imagesRef.current.get(clamped - offset);
          break;
        }
        if (imagesRef.current.has(clamped + offset)) {
          imgToDraw = imagesRef.current.get(clamped + offset);
          break;
        }
      }
    }

    if (imgToDraw) {
      ctx.drawImage(imgToDraw, 0, 0, 1920, 1080);
    }
  }, []);

  // Dedicated fire-alone renderer:
  // 1. Offscreen feathered alpha-blending with ZERO hard clip lines (removes all visible seams & overlapping).
  // 2. Uses forward-only playheads so flames strictly burn from DOWN to UP continuously!
  // 3. Both frames are drawn at exact (0, 0) coordinates with zero offset.
  // 4. Guarantees zero overlapping, zero shaking, and zero zooming in and out.
  const drawFireAlone = useCallback((ctx, now) => {
    if (!ctx) return;
    const flameCanvas = flameCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!flameCanvas || !maskCanvas) return;

    const flameCtx = flameCanvas.getContext('2d');
    if (!flameCtx) return;

    // Advance forward in time at ~14 frames per second (flames strictly rise from DOWN to UP)
    const speed = 0.014;
    const t = (now * speed) % FIRE_CYCLE_LEN;
    const t1 = t;
    const t2 = (t + FIRE_CYCLE_LEN / 2) % FIRE_CYCLE_LEN;

    const f1 = FIRE_MIN_FRAME + Math.floor(t1);
    const f2 = FIRE_MIN_FRAME + Math.floor(t2);

    const img1 = imagesRef.current.get(f1);
    const img2 = imagesRef.current.get(f2);
    const base240 = imagesRef.current.get(TOTAL_FRAMES);
    if (!img1 && !img2) return;

    // Smooth raised-sine crossfade between the two forward-moving playheads
    const p1 = t1 / FIRE_CYCLE_LEN;
    const p2 = t2 / FIRE_CYCLE_LEN;
    const w1 = Math.sin(p1 * Math.PI);
    const w2 = Math.sin(p2 * Math.PI);
    const totalW = w1 + w2 || 1;
    const alpha2 = w2 / totalW;

    const SX = 1420;
    const SY = 580;
    const SW = 380;
    const SH = 220;

    // Step 1: Render the rising animated flame into offscreen canvas
    flameCtx.clearRect(0, 0, SW, SH);
    flameCtx.globalCompositeOperation = 'source-over';

    if (img1) {
      flameCtx.globalAlpha = 1.0;
      flameCtx.drawImage(img1, SX, SY, SW, SH, 0, 0, SW, SH);
    }

    if (img2 && alpha2 > 0.01) {
      flameCtx.globalAlpha = alpha2;
      flameCtx.drawImage(img2, SX, SY, SW, SH, 0, 0, SW, SH);
      flameCtx.globalAlpha = 1.0;
    }

    // Step 2: Apply the smooth cosine feathered mask (dest-in) to melt the edges into 0 alpha
    flameCtx.globalCompositeOperation = 'destination-in';
    flameCtx.drawImage(maskCanvas, 0, 0);

    // Step 3: Reset hearth slot to pristine Frame 240 background to avoid alpha accumulation
    if (base240) {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(base240, SX, SY, SW, SH, SX, SY, SW, SH);
    }

    // Step 4: Draw the feathered animated flame seamlessly onto the main canvas
    ctx.drawImage(flameCanvas, SX, SY);
  }, []);

  // 1. Frame Preloading Engine
  useEffect(() => {
    let isCancelled = false;

    // Load Frame 1 immediately for instant dark screen
    const firstImg = new Image();
    firstImg.src = `/frames/frame_${pad4(1)}.webp`;
    firstImg.onload = () => {
      if (isCancelled) return;
      imagesRef.current.set(1, firstImg);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(firstImg, 0, 0, 1920, 1080);
      }
    };

    // Preload remaining frames in batches
    const loadBatch = async () => {
      const priorityMilestones = [80, 110, 140, 180, 200, 220, 226, 230, 235, 240];
      for (const idx of priorityMilestones) {
        if (isCancelled) return;
        const img = new Image();
        img.src = `/frames/frame_${pad4(idx)}.webp`;
        img.onload = () => {
          if (!isCancelled) imagesRef.current.set(idx, img);
        };
      }

      for (let i = 2; i <= TOTAL_FRAMES; i++) {
        if (isCancelled) return;
        if (imagesRef.current.has(i)) continue;

        const img = new Image();
        img.src = `/frames/frame_${pad4(i)}.webp`;
        img.onload = () => {
          if (!isCancelled) imagesRef.current.set(i, img);
        };

        if (i % 12 === 0) {
          await new Promise((r) => setTimeout(r, 8));
        }
      }
    };

    loadBatch();

    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. High-Precision 60fps RequestAnimationFrame Render Loop
  // Controls scroll scrubbing and keeps the fire ALONE burning constantly from down to up when settled
  useEffect(() => {
    let animId;

    const render = (now) => {
      const canvas = canvasRef.current;
      const ctx = canvas ? canvas.getContext('2d') : null;

      const target = targetFrameRef.current;
      const current = currentFrameRef.current;
      const diff = target - current;

      // Heavy, luxurious film inertia (slow, cinematic frame tracking)
      const LERP_FACTOR = 0.055;

      if (Math.abs(diff) > 0.02) {
        currentFrameRef.current += diff * LERP_FACTOR;
        if (Math.abs(target - currentFrameRef.current) < 0.03) {
          currentFrameRef.current = target;
        }
        drawFrame(currentFrameRef.current);
      }

      // When settled at the end of the scroll:
      // The whole room, desk, book, and mantle are completely frozen on Frame 240.
      // The fire ALONE burns continuously from DOWN TO UP without shaking or overlapping!
      if (Math.abs(diff) <= 0.02 && Math.round(currentFrameRef.current) >= TOTAL_FRAMES - 1) {
        if (ctx) {
          if (phase !== 'idle' && phase !== 'intro' && cleanDeskPatchRef.current) {
            ctx.drawImage(cleanDeskPatchRef.current, 560, 690);
          }
          drawFireAlone(ctx, now);
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [drawFrame, drawFireAlone]);

  // 3. Scroll Speed Damping (Slows down scroll speed by ~65% for cinematic pacing)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Damp mousewheel delta so fast wheel flicks only advance slowly and gracefully
    const onWheel = (e) => {
      e.preventDefault();
      const slowDelta = e.deltaY * 0.35;
      container.scrollTop += slowDelta;
    };

    // Damp touch swipe on mobile/trackpad
    let touchStartY = 0;
    const onTouchStart = (e) => {
      touchStartY = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      const currentY = e.touches[0].clientY;
      const deltaY = (touchStartY - currentY) * 0.45;
      touchStartY = currentY;
      container.scrollTop += deltaY;
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  // 4. Scroll Listener for the Scroll Track
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const maxScroll = container.scrollHeight - container.clientHeight;
    if (maxScroll <= 0) return;

    const raw = Math.min(1, Math.max(0, container.scrollTop / maxScroll));
    setScrollProgress(raw);

    if (raw > 0.015 && !hasScrolled) {
      setHasScrolled(true);
    }

    // Map scroll progress (0..1) directly to video frame index (1..240)
    const target = 1 + raw * (TOTAL_FRAMES - 1);
    targetFrameRef.current = target;

    // Trigger spotlight audio when light begins to pierce the dark (~frame 80)
    if (target >= 75 && !spotlightSoundPlayedRef.current) {
      spotlightSoundPlayedRef.current = true;
      playSpotlightOnSound();
    } else if (target < 40) {
      spotlightSoundPlayedRef.current = false;
    }

    // Notify App when scene is fully revealed
    if (raw >= 0.88 && onReady) {
      onReady();
    }
  }, [hasScrolled, onReady]);

  // 5. Subtle Floating Dust Motes in the Library
  useEffect(() => {
    const canvas = dustCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const count = 50;
    const motes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 0.8 + Math.random() * 1.8,
      speedY: 0.12 + Math.random() * 0.25,
      speedX: (Math.random() - 0.5) * 0.14,
      opacity: 0.15 + Math.random() * 0.40,
      pulse: Math.random() * Math.PI * 2,
    }));

    let running = true;
    const render = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);

      // Only show dust motes once the scene has illuminated (frame > 85)
      if (currentFrameRef.current > 85) {
        const factor = Math.min(1, (currentFrameRef.current - 85) / 60);
        for (let i = 0; i < count; i++) {
          const m = motes[i];
          m.y -= m.speedY;
          m.x += m.speedX;
          m.pulse += 0.02;

          if (m.y < -10) {
            m.y = h + 10;
            m.x = Math.random() * w;
          }
          if (m.x < -10) m.x = w + 10;
          if (m.x > w + 10) m.x = -10;

          const currentOp = m.opacity * factor * (0.65 + 0.35 * Math.sin(m.pulse));
          ctx.fillStyle = `rgba(245, 230, 205, ${currentOp})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleBookClick = () => {
    if (scrollProgress < 0.75) return;
    if (onBookClick) onBookClick();
  };

  const handleScrollToReveal = () => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  };

  const isRevealed = scrollProgress >= 0.85;
  const isBookClickable = scrollProgress >= 0.78;

  return (
    <div
      ref={containerRef}
      className={`cinematic-scroll-container ${isHovered ? 'book-hovered' : ''}`}
      onScroll={handleScroll}
    >
      {/* 1400vh Scroll Track: generous travel distance for slow, majestic, cinematic scrubbing */}
      <div className="scroll-track">
        {/* Sticky 100vh Viewport Stage */}
        <div className="sticky-stage">
          {/* Centered 16:9 Aspect-Ratio Preserving Stage (Full bleed, 0 letterbox, 0 shake) */}
          <div className="scene-stage">
            {/* HTML5 Canvas Rendering 1920x1080 Video Frames & Constant Hearth Fire */}
            <canvas
              ref={canvasRef}
              width={1920}
              height={1080}
              className="frame-canvas"
            />

            {/* 3D Interactive Codex Tome and Illuminated Content */}
            {children}

            {/* Interactive Book Hotspot resting pixel-perfectly on the desk (only in idle phase) */}
            {phase === 'idle' && (
              <div
                className={`table-book-hotspot ${isBookClickable ? 'hotspot-active' : 'hotspot-disabled'}`}
                role="button"
                tabIndex={isBookClickable ? 0 : -1}
                aria-label="Open Codex Volume"
                onClick={handleBookClick}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && isBookClickable) {
                    handleBookClick();
                  }
                }}
                onPointerEnter={() => isBookClickable && setIsHovered(true)}
                onPointerLeave={() => setIsHovered(false)}
              >
                {/* Subtle Golden Sheen on Hover */}
                <div className="table-book-sheen" aria-hidden="true" />

                {/* Floating Invitation Pill */}
                <div className="table-book-pill">
                  <span className="pill-star">✦</span> Click to Open Volume
                </div>
              </div>
            )}
          </div>

          {/* Floating Atmospheric Dust Particles */}
          <canvas ref={dustCanvasRef} className="ambient-dust-canvas" />

          {/* Cinematic Film Vignette */}
          <div className="film-vignette" aria-hidden="true" />

          {/* Initial Scroll Prompt: Invites user into the darkness */}
          <div
            className={`scroll-entry-prompt ${hasScrolled ? 'prompt-faded' : ''}`}
            onClick={handleScrollToReveal}
            role="button"
            tabIndex={0}
            aria-label="Scroll or Click to Enter the Archive"
          >
            <div className="prompt-content">
              <span className="prompt-kicker">✦ THE ARCHIVE AWAITS ✦</span>
              <span className="prompt-action">Scroll down slowly to illuminate the library</span>
              <div className="prompt-mouse-indicator">
                <span className="wheel-bead" />
              </div>
            </div>
          </div>

          {/* Top Header Typography (Fades in smoothly as library illuminates) */}
          <header className={`cinematic-header ${isRevealed ? 'ui-shown' : 'ui-hidden'}`}>
            <div className="header-brand">
              <span className="brand-star">✦</span>
              <span className="brand-name">Akarshana's Archive</span>
            </div>
            <div className="header-tagline">
              A PERSONAL PORTFOLIO · EST. WITH INTENTION
            </div>
          </header>

          {/* Upper Editorial Typography (Placed cleanly in upper atmosphere above the book) */}
          <div className={`cinematic-hero-copy ${isRevealed ? 'ui-shown' : 'ui-hidden'}`}>
            <div className="hero-eyebrow">
              <span className="gold-line" />
              <span className="eyebrow-text">AN OPEN INVITATION</span>
              <span className="gold-line" />
            </div>

            <h1 className="hero-title">
              A story still being written.
            </h1>

            <p className="hero-subtitle">
              Some lives are best told one chapter at a time.
            </p>
          </div>

          {/* Bottom Navigation */}
          <footer className={`cinematic-footer ${isRevealed ? 'ui-shown' : 'ui-hidden'}`}>
            <button
              type="button"
              className="footer-link"
              onClick={handleBookClick}
            >
              The Archive
            </button>
            <span className="footer-dot" />
            <button
              type="button"
              className="footer-link"
              onClick={handleBookClick}
            >
              Chapters
            </button>
          </footer>

          {/* Quick Auto-Play / Skip Button in Corner */}
          {!isRevealed && (
            <button
              type="button"
              className="skip-scroll-btn"
              onClick={handleScrollToReveal}
              aria-label="Skip Scroll to Library"
            >
              <span>Explore Library</span>
              <span className="skip-arrow">↓</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
