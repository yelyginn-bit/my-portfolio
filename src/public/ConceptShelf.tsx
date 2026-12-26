import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Play, X } from "lucide-react";
import { lazyImageSizes } from "../lib/responsiveImages";
import { concepts, type Concept } from "../portfolio/concepts";

const mediaRoot = (project: Concept) => `/v3-assets/concepts/${project.id}/`;

export function ConceptJump() {
  return <a className="concept-jump" href="#concepts">CGI И ИГРЫ <ArrowDown size={14} aria-hidden /></a>;
}

function ConceptCover({ project }: { project: Concept }) {
  const { triptych } = project;
  const previewWidths = triptych ? [360] : [720, 1080];
  const sizes = triptych ? "(max-width: 767px) 33vw, 16vw" : "(max-width: 767px) 100vw, 48vw";
  return (
    <div className="concept-cover">
      {project.stills.slice(0, triptych ? 3 : 1).map((still) => {
        const src = mediaRoot(project) + still.file;
        const previews = previewWidths.map((width) => `${src.replace(".webp", `-${width}w.webp`)} ${width}w`);
        return (
          <img key={src} src={src} srcSet={[...previews, `${src} ${still.width}w`].join(", ")}
            sizes={lazyImageSizes(sizes)} width={still.width} height={still.height}
            alt={still.alt} loading="lazy" decoding="async" />
        );
      })}
    </div>
  );
}

function ConceptViewer({ project, onClose }: { project: Concept; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const items = [...project.films, ...project.stills];
  const [selected, setSelected] = useState(0);
  const item = items[selected];
  const src = mediaRoot(project) + item.file;
  const landscape = "width" in item ? item.width > item.height : item.landscape;
  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="concept-viewer" aria-labelledby="concept-name" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="concept-viewer__layout">
        <header>
          <div>
            <p className="concept-label" aria-live="polite">{item.caption ?? "Самостоятельный концепт"}</p>
            <h3 id="concept-name">{project.title}</h3>
          </div>
          <button type="button" aria-label="Закрыть проект" onClick={() => dialog.current?.close()}><X aria-hidden /></button>
        </header>
        <div className="concept-viewer__stage" data-landscape={landscape}>
          {"duration" in item
            ? <video key={src} src={src} poster={mediaRoot(project) + item.poster} controls playsInline
                preload="none" aria-label={`${project.title} — ${item.label}`} />
            : <img key={src} src={src} width={item.width} height={item.height} alt={item.alt} />}
        </div>
        <div className="concept-viewer__choices" role="group" aria-label="Видео и кадры">
          {items.map((entry, index) => (
            <button type="button" key={entry.file} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              {"duration" in entry && <Play size={14} fill="currentColor" aria-hidden />}
              {entry.label}
              {"duration" in entry && <span>{entry.duration}</span>}
            </button>
          ))}
        </div>
        <div className="concept-viewer__copy">
          <p>{project.description}</p>
          <a href={src} target="_blank" rel="noopener">
            {"duration" in item ? "Открыть MP4" : "Открыть кадр"} <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </div>
    </dialog>
  );
}

export default function ConceptShelf() {
  const [selected, setSelected] = useState<Concept | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <section className="concept-shelf v3-shell" id="concepts" aria-labelledby="concepts-title">
      <link rel="stylesheet" href="/concept-shelf.css" />
      <header>
        <p className="concept-label">Самостоятельные концепты</p>
        <h2 id="concepts-title">CGI и игровые проекты</h2>
      </header>
      <div className="concept-grid">
        {concepts.map((project) => (
          <article key={project.id} className="concept-card">
            <ConceptCover project={project} />
            <p className="concept-label">
              {project.category}
              <span><Play size={14} fill="currentColor" aria-hidden />{project.films[0].duration}</span>
            </p>
            <h3>
              <button type="button" aria-haspopup="dialog" onClick={(event) => {
                trigger.current = event.currentTarget;
                setSelected(project);
              }}>
                {project.title}<ArrowUpRight aria-hidden />
              </button>
            </h3>
          </article>
        ))}
      </div>
      {selected && <ConceptViewer project={selected} onClose={() => {
        setSelected(null);
        trigger.current?.focus({ preventScroll: true });
      }} />}
    </section>
  );
}
