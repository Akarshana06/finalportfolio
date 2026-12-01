import { useEffect, useRef, useState } from 'react';
import { playCoinChime } from '../lib/audio.js';

const ROADMAP_MILESTONES = [
  {
    id: 'onetoz',
    tier: 'Gold',
    title: 'OneToZ Technologies',
    domain: 'onetoztechnologies.com',
    url: 'https://onetoztechnologies.com/',
    status: 'Live Domain',
    x: 13.8,
    y: 44.5,
    delay: '0s',
    palette: {
      hi: '#fff5bf',
      crown: '#f2c144',
      mid: '#d4931d',
      shadow: '#7e4c06',
      core: '#ffe985',
      edge: '#9b640f',
      stroke: '#4e2d04',
      glow: 'rgba(245, 198, 66, 0.94)',
    },
  },
  {
    id: 'breezy',
    tier: 'Silver',
    title: 'Breezy',
    domain: 'www.breezynapkins.com',
    url: 'https://www.breezynapkins.com/',
    status: 'Live Domain',
    x: 31.0,
    y: 66.5,
    delay: '0.55s',
    palette: {
      hi: '#ffffff',
      crown: '#e6edf4',
      mid: '#a6b3c2',
      shadow: '#535f70',
      core: '#f5f9fc',
      edge: '#7c8899',
      stroke: '#2e3642',
      glow: 'rgba(222, 236, 250, 0.96)',
    },
  },
  {
    id: 'endura',
    tier: 'Emerald',
    title: 'Endura',
    domain: 'www.wearendura.com',
    url: 'https://www.wearendura.com/',
    status: 'Live Domain',
    x: 63.5,
    y: 45.0,
    delay: '1.1s',
    palette: {
      hi: '#c7ffdd',
      crown: '#33e084',
      mid: '#10994f',
      shadow: '#064a25',
      core: '#7ef7b3',
      edge: '#0b6935',
      stroke: '#043319',
      glow: 'rgba(44, 230, 128, 0.92)',
    },
  },
  {
    id: 'little-essentials',
    tier: 'Ruby',
    title: 'Little Essentials',
    domain: 'www.littleessentials.in',
    url: 'https://www.littleessentials.in/',
    status: 'Ongoing Project',
    x: 84.5,
    y: 69.5,
    delay: '1.65s',
    palette: {
      hi: '#ffd1da',
      crown: '#f23d5e',
      mid: '#b31433',
      shadow: '#5c0618',
      core: '#ff8da2',
      edge: '#820b23',
      stroke: '#3a030d',
      glow: 'rgba(244, 64, 98, 0.94)',
    },
  },
];

function FacetedDiamondSvg({ palette }) {
  return (
    <svg viewBox="0 0 64 78" className="diamond-coin-svg" aria-hidden="true">
      {/* Outer beveled diamond facets */}
      <polygon points="32,2 4,39 16,39 32,14" fill={palette.hi} />
      <polygon points="32,2 32,14 48,39 60,39" fill={palette.crown} />
      <polygon points="4,39 32,76 32,64 16,39" fill={palette.mid} />
      <polygon points="60,39 48,39 32,64 32,76" fill={palette.shadow} />

      {/* Raised central crystal table */}
      <polygon points="32,14 48,39 32,64 16,39" fill={palette.core} />
      <polygon points="32,14 32,64 16,39" fill={palette.hi} fillOpacity="0.45" />
      <polygon points="32,14 48,39 32,64" fill={palette.mid} fillOpacity="0.28" />

      {/* Crisp facet creases */}
      <path
        d="M32 2 L60 39 L32 76 L4 39 Z M32 14 L48 39 L32 64 L16 39 Z M32 2 L32 14 M60 39 L48 39 M32 76 L32 64 M4 39 L16 39"
        fill="none"
        stroke={palette.stroke}
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Specular diagonal gleam */}
      <path d="M23 26 L29 19 L34 22 L26 32 Z" fill="#ffffff" fillOpacity="0.62" />
    </svg>
  );
}

export function ExperienceRoadmap() {
  // 'hidden' | 'glowing' | 'revealed' per milestone id
  const [stages, setStages] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [cursorPos, setCursorPos] = useState(null);

  const stageRef = useRef(null);
  const stagesRef = useRef({});
  const timersRef = useRef([]);

  useEffect(() => {
    stagesRef.current = stages;
  }, [stages]);

  // Clear pending reveal timeouts on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Close popup when clicking outside the coins/popup
  useEffect(() => {
    const onPointerDown = (e) => {
      if (
        stageRef.current &&
        e.target instanceof Node &&
        !stageRef.current.contains(e.target)
      ) {
        setSelectedId(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const revealMilestone = (m) => {
    const current = stagesRef.current[m.id] || 'hidden';
    if (current !== 'hidden') return;

    // Phase 1: Glow the coin color warmly on that floating island first
    stagesRef.current = { ...stagesRef.current, [m.id]: 'glowing' };
    setStages((prev) => ({ ...prev, [m.id]: 'glowing' }));

    // Phase 2: Reveal the jumping & spinning small diamond coin right in that glowing spot
    const timer = window.setTimeout(() => {
      stagesRef.current = { ...stagesRef.current, [m.id]: 'revealed' };
      setStages((prev) => ({ ...prev, [m.id]: 'revealed' }));
      playCoinChime(m.tier);
    }, 440);
    timersRef.current.push(timer);
  };

  const handleMapPointerMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setCursorPos({ x: px, y: py });

    for (const m of ROADMAP_MILESTONES) {
      const dx = px - m.x;
      const dy = (py - m.y) * (rect.height / rect.width);
      if (Math.hypot(dx, dy) < 7.8) {
        revealMilestone(m);
      }
    }
  };

  const handleSpotClick = (m) => {
    const st = stagesRef.current[m.id] || 'hidden';
    if (st === 'hidden') {
      revealMilestone(m);
      return;
    }
    if (st === 'revealed') {
      playCoinChime(m.tier);
      setSelectedId((prev) => (prev === m.id ? null : m.id));
    }
  };

  const foundCount = ROADMAP_MILESTONES.filter(
    (m) => stages[m.id] === 'revealed'
  ).length;
  const activeMilestone =
    ROADMAP_MILESTONES.find((m) => m.id === selectedId) || null;

  return (
    <div
      className="treasure-spread-stage"
      ref={stageRef}
      onPointerMove={handleMapPointerMove}
      onPointerLeave={() => setCursorPos(null)}
    >
      {/* Landscape Recomposition of the Celestial Cliffs Map blended onto both pages */}
      <img
        src="/assets/celestial_map_landscape.webp"
        alt="Celestial Cliffs Floating Islands Treasure Map"
        className="treasure-map-bg-img"
        draggable={false}
      />

      {/* Subtle dotted path linking the 4 floating island stations across the spine */}
      <svg
        className="treasure-cartography-svg"
        viewBox="0 0 1152 800"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 159 356 C 228 425, 255 495, 357 532 C 475 572, 570 432, 731 360 C 825 318, 882 478, 973 556"
          fill="none"
          stroke="#462810"
          strokeOpacity="0.45"
          strokeWidth="2.2"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Subtle inked treasure rings at the 4 island landmarks before reveal */}
        {ROADMAP_MILESTONES.map((m) => {
          const cx = (m.x / 100) * 1152;
          const cy = (m.y / 100) * 800;
          const isFound = stages[m.id] === 'revealed';
          return (
            <g key={m.id} opacity={isFound ? 0.18 : 0.6}>
              <circle
                cx={cx}
                cy={cy}
                r="10"
                fill="none"
                stroke="#6b1c22"
                strokeWidth="1.2"
                strokeDasharray="2.5 2.5"
              />
              <path
                d={`M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx + 5} ${cy - 5} L ${cx - 5} ${cy + 5}`}
                stroke="#6b1c22"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </svg>

      {/* Soft Candlelight Cursor Seeker Halo */}
      {cursorPos && (
        <div
          className="treasure-cursor-lantern"
          style={{ left: `${cursorPos.x}%`, top: `${cursorPos.y}%` }}
          aria-hidden="true"
        />
      )}

      {/* Milestones Title Centered at Top Middle of Both Open Pages */}
      <h2 className="treasure-spread-title">
        <span className="eyebrow-accent">✦</span> MILESTONES <span className="eyebrow-accent">✦</span>
      </h2>

      {/* Pop Message Guiding User to Move Cursor Across the Map */}
      {!promptDismissed && (
        <div className="treasure-prompt-banner" role="status">
          <button
            type="button"
            className="treasure-prompt-close"
            aria-label="Dismiss hint"
            onClick={() => setPromptDismissed(true)}
          >
            ×
          </button>
          <div className="treasure-prompt-title">
            {foundCount < 4
              ? '✦ UNCHARTED TREASURE MAP ✦'
              : '✦ ALL 4 COINS DISCOVERED ✦'}
          </div>
          <div className="treasure-prompt-body">
            {foundCount < 4
              ? `Move your cursor across the floating islands to find the coins (${foundCount} / 4)`
              : 'Click any glowing diamond coin to open its project'}
          </div>
        </div>
      )}

      {/* 4 Hidden Floating Island Coin Stations (No names below coins) */}
      {ROADMAP_MILESTONES.map((m) => {
        const stage = stages[m.id] || 'hidden';
        const isGlowing = stage === 'glowing' || stage === 'revealed';
        const isRevealed = stage === 'revealed';
        const isSelected = selectedId === m.id;

        return (
          <div
            key={m.id}
            className={`roadmap-coin-station tier-${m.tier.toLowerCase()} stage-${stage} ${
              isSelected ? 'coin-selected' : ''
            }`}
            style={{ left: `${m.x}%`, top: `${m.y}%` }}
            onPointerEnter={() => revealMilestone(m)}
          >
            {/* Step 1: Coin color glows first directly on the floating island */}
            {isGlowing && (
              <div
                className={`coin-discovery-bloom ${isRevealed ? 'bloom-settled' : 'bloom-erupting'}`}
                style={{ '--gem-glow': m.palette.glow }}
                aria-hidden="true"
              />
            )}

            {/* Step 2: Small 3D Temple-Run Diamond Coin jumps & rotates in place */}
            <button
              type="button"
              className={`coin-interactive-btn ${isRevealed ? 'coin-visible' : 'coin-concealed'}`}
              onClick={() => handleSpotClick(m)}
              aria-label={
                isRevealed
                  ? `${m.title} — click to preview and visit`
                  : 'Hidden treasure landmark — move cursor or tap to reveal'
              }
              aria-expanded={isSelected}
            >
              {isRevealed && (
                <>
                  <span className="coin-ground-shadow" style={{ animationDelay: m.delay }} />
                  <span className="coin-aura" style={{ animationDelay: m.delay }} aria-hidden="true" />
                  <span className="coin-jump-bob" style={{ animationDelay: m.delay }}>
                    <span className="coin-3d-spinner" style={{ animationDelay: m.delay }}>
                      <span className="coin-slice coin-front">
                        <FacetedDiamondSvg palette={m.palette} />
                      </span>
                      <span className="coin-slice coin-rim-1" style={{ background: m.palette.edge }} />
                      <span className="coin-slice coin-rim-2" style={{ background: m.palette.shadow }} />
                      <span className="coin-slice coin-rim-3" style={{ background: m.palette.edge }} />
                      <span className="coin-slice coin-back">
                        <FacetedDiamondSvg palette={m.palette} />
                      </span>
                    </span>
                  </span>
                </>
              )}
            </button>
          </div>
        );
      })}

      {/* Small Pop-up Card showing Project Name -> Clicking redirects to Live Website */}
      {activeMilestone && (
        <div
          className="roadmap-popup-anchor"
          style={{
            left:
              activeMilestone.x < 25
                ? `${activeMilestone.x + 19}%`
                : `${Math.min(79, Math.max(21, activeMilestone.x))}%`,
            top:
              activeMilestone.y > 55
                ? `${activeMilestone.y - 22}%`
                : activeMilestone.x < 25
                  ? `${activeMilestone.y - 6}%`
                  : `${activeMilestone.y + 13}%`,
          }}
        >
          <div className="roadmap-popup-card">
            <button
              type="button"
              className="roadmap-popup-close"
              aria-label="Close popup"
              onClick={() => setSelectedId(null)}
            >
              ×
            </button>
            <a
              href={activeMilestone.url}
              target="_blank"
              rel="noopener noreferrer"
              className="roadmap-popup-box"
              title={`Visit ${activeMilestone.domain}`}
            >
              <div className="popup-tier-row">
                ✦ {activeMilestone.status.toUpperCase()}
              </div>
              <div className="popup-project-name">{activeMilestone.title}</div>
              <div className="popup-visit-link">
                <span>{activeMilestone.domain}</span>
                <span className="popup-arrow">↗</span>
              </div>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExperienceRoadmap;
