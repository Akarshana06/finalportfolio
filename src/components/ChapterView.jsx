import { about, future, ongoing, projects } from '../content.js';
import { FiligreeFrame, GoldRule } from './Ornament.jsx';

function Shell({ children, kicker, title, italic, onBack }) {
  return (
    <section className="chapter-shell">
      <button className="back-contents" type="button" onClick={onBack}>
        <span>←</span> Return to contents
      </button>
      <article className="chapter-page">
        <FiligreeFrame />
        <p className="leaf-kicker">{kicker}</p>
        <h2>{title} {italic && <em>{italic}</em>}</h2>
        <GoldRule />
        {children}
      </article>
    </section>
  );
}

function About({ onBack }) {
  return (
    <Shell kicker="Chapter I" title="About" italic="the maker" onBack={onBack}>
      <div className="about-grid">
        <div className="reliquary" aria-hidden="true">
          <span className="reliquary-glow" />
          <span className="reliquary-mark">A</span>
          <small>Fig. I — The Author</small>
        </div>
        <div>
          <p className="drop-lead"><span className="drop">A</span>{about.lead.slice(1)}</p>
          {about.body.map((para) => <p key={para} className="body-copy">{para}</p>)}
          <ul className="seals">
            {about.traits.map((trait) => <li key={trait}>{trait}</li>)}
          </ul>
        </div>
      </div>
    </Shell>
  );
}

function Ongoing({ onBack }) {
  return (
    <Shell kicker="Chapter II" title="Experiences &" italic="the atelier" onBack={onBack}>
      <ol className="progress-list">
        {ongoing.map((item, index) => (
          <li key={item.title} style={{ '--i': index }}>
            <span className="wax" />
            <div>
              <h3>{item.title}</h3>
              <em>{item.status}</em>
              <p>{item.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </Shell>
  );
}

function Projects({ onBack }) {
  return (
    <Shell kicker="Chapter III" title="Selected" italic="projects" onBack={onBack}>
      <ul className="work-list">
        {projects.map((project, index) => (
          <li key={project.name} style={{ '--i': index }}>
            <span className="work-num">{project.number}</span>
            <div>
              <header>
                <h3>{project.name}</h3>
                <time>{project.year}</time>
              </header>
              <p>{project.note}</p>
              <small>{project.category}</small>
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function Future({ onBack }) {
  return (
    <Shell kicker="Chapter IV" title="Future" italic="goals & omens" onBack={onBack}>
      <p className="vow">{future.vow}</p>
      <ul className="omens">
        {future.omens.map((omen, index) => (
          <li key={omen.title} style={{ '--i': index }}>
            <span className="star" aria-hidden="true" />
            <h3>{omen.title}</h3>
            <p>{omen.line}</p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

const views = {
  about: About,
  experiences: Ongoing,
  ongoing: Ongoing,
  projects: Projects,
  future: Future,
};

export default function ChapterView({ id, visible, onBack }) {
  const View = views[id];
  if (!View) return null;
  return (
    <div className={`overlay chapter-overlay ${visible ? 'overlay-in' : ''}`} aria-hidden={!visible}>
      <View onBack={onBack} />
    </div>
  );
}
