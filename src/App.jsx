import { useCallback, useEffect, useState } from 'react';
import ChapterView from './components/ChapterView.jsx';
import CinematicBook from './components/CinematicBook.jsx';
import LandingScene from './components/LandingScene.jsx';
import { playBookCloseSound, playMultiPageRiffle, playPageTurnSound } from './lib/audio.js';

export default function App() {
  const [phase, setPhase] = useState('intro'); // 'intro', 'idle', 'opening', 'contents', 'chapter', 'closing'
  const [chapter, setChapter] = useState(null);
  const [turning, setTurning] = useState(false);

  const onReady = useCallback(() => setPhase((current) => (current === 'intro' ? 'idle' : current)), []);

  // When user taps on the book:
  // 1. Plays the 190 Google Flow frames from /book_video_frames/ (~7.6s)
  //    - Book rotates flat on table (1-25)
  //    - Front cover opens (26-48) with creak sound
  //    - Individual pages flip right-to-left while camera smoothly glides overhead (49-140) with page sounds
  //    - Page flipping stops at overhead angle (141-160)
  //    - Camera settles/zooms overhead (161-190)
  // 2. Settles on Frame 190 with illuminated contents on the RIGHT PAGE ONLY (Left page 100% blank)
  const onBookClick = useCallback(() => {
    setPhase('opening');
    window.setTimeout(() => {
      setPhase('contents');
    }, 8000);
  }, []);

  const selectChapter = useCallback((id) => {
    playPageTurnSound();
    setTurning(true);
    window.setTimeout(() => {
      setChapter(id);
      setPhase('chapter');
      setTurning(false);
    }, 500);
  }, []);

  const backToContents = useCallback(() => {
    playPageTurnSound();
    setTurning(true);
    window.setTimeout(() => {
      setChapter(null);
      setPhase('contents');
      setTurning(false);
    }, 450);
  }, []);

  const backToLanding = useCallback(() => {
    playBookCloseSound();
    setPhase('closing');
    window.setTimeout(() => {
      setChapter(null);
      setPhase('idle');
    }, 600);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.key === 'Enter' || event.key === ' ') && phase === 'idle') {
        onBookClick();
      }
      if (event.key === 'Escape') {
        if (phase === 'chapter') backToContents();
        else if (phase === 'contents' || phase === 'opening') backToLanding();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, onBookClick, backToContents, backToLanding]);

  return (
    <div className={`site phase-${phase}`}>
      {/* Photorealistic Landing Page: Real Book lying on table in Gothic Library */}
      <LandingScene
        phase={phase}
        onReady={onReady}
        onBookClick={onBookClick}
      >
        {/* Cinematic 3D Multi-Page Opening Book & Illuminated Contents (Matching Real Antique Tome Image) */}
        <CinematicBook
          phase={phase}
          activeChapter={chapter}
          onSelect={selectChapter}
          onBackToContents={backToContents}
          onClose={backToLanding}
        />
      </LandingScene>

      {/* Page turning veil transition */}
      <div className={`page-veil ${turning ? 'page-veil-on' : ''}`} aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
