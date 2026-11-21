import { chapters } from '../content.js';
import { FiligreeFrame, GoldRule } from './Ornament.jsx';

export default function Contents({ visible, onSelect }) {
  const left = chapters.slice(0, 2);
  const right = chapters.slice(2);

  return (
    <section className={`overlay contents ${visible ? 'overlay-in' : ''}`} aria-hidden={!visible}>
      <div className="tome" role="navigation" aria-label="Table of contents">
        <article className="leaf leaf-left">
          <FiligreeFrame />
          <p className="leaf-kicker">Codex Primus</p>
          <h2>Tabula<br /><em>Capitulorum</em></h2>
          <GoldRule />
          <p className="leaf-lead">The volume opens. Choose a chapter, and the next illumination begins.</p>
          <ol className="toc">
            {left.map((chapter) => (
              <li key={chapter.id}>
                <button type="button" onClick={() => onSelect(chapter.id)}>
                  <span className="toc-roman">{chapter.roman}</span>
                  <span className="toc-copy">
                    <strong>{chapter.title}</strong>
                    <small>{chapter.subtitle}</small>
                  </span>
                  <span className="toc-folio">{chapter.folio}</span>
                </button>
              </li>
            ))}
          </ol>
        </article>
        <div className="gutter" aria-hidden="true" />
        <article className="leaf leaf-right">
          <FiligreeFrame />
          <p className="leaf-kicker">Continued</p>
          <h2>The later<br /><em>pages</em></h2>
          <GoldRule />
          <ol className="toc">
            {right.map((chapter) => (
              <li key={chapter.id}>
                <button type="button" onClick={() => onSelect(chapter.id)}>
                  <span className="toc-roman">{chapter.roman}</span>
                  <span className="toc-copy">
                    <strong>{chapter.title}</strong>
                    <small>{chapter.subtitle}</small>
                  </span>
                  <span className="toc-folio">{chapter.folio}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="leaf-foot">Touch a title. The page will turn of its own accord.</p>
        </article>
      </div>
    </section>
  );
}
