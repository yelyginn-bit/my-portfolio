import {posterSrcSet, responsiveSrcSet, lazyImageSizes} from "../lib/responsiveImages";
import ServiceLandingPage from "./ServiceLandingPage";
import { createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Menu, Pause, Play, X } from "lucide-react";
import { AiAskBlock } from "../components/site/AiAskBlock";
import { LEGAL } from "../config/legal";
import { SITE } from "../config/site";
import { secureFetch } from "../lib/api";
import { trackAnalyticsEvent } from "../lib/analytics";
import { resolveServiceContext } from "../lib/service-context";
import { COLOR_COMPARE_PAIRS } from "../lib/colorCompare.data";
import ColorCompare from "../components/ColorCompare";
import {
  CATEGORY_META,
  HERO_SHOWREEL_ID,
  assetsForProject,
  posterUrl,
  PORTFOLIO_CATEGORY_ORDER,
  projectById,
  projectMatchesCategory,
  projects,
  projectsForCategory,
  type PortfolioCategory,
  type Project,
} from "../portfolio/v3PortfolioData";
import PortfolioSystem from "./PortfolioSystem";
import ConceptShelf, { ConceptJump } from "./ConceptShelf";
import { PRIMARY_SOCIALS, SECONDARY_SOCIALS } from "../config/socials";
import { BLOG_ENTRIES, MARQUEE_ITEMS, RESOLVE_STAGES, RESOLVE_SESSION_STAGES } from "./v3Content";
import { resolveV3Route } from "./routeManifest";
import { CALCULATOR_LINK, CATEGORY_TO_SERVICE, CONTACT_LINK, FOOTER_GROUPS, PRICES_LINK, PRIMARY_NAV, SERVICE_LINKS, type NavLink } from "../lib/navigation.data";
import { isNavEntryActive, NavDropdownMenu } from "../components/site/NavMenu";
import { KinescopeEmbed } from "../components/media/KinescopeEmbed";
import { longestWordEm } from "../lib/capsFit";
import { projectWork } from "./seoCopy";
import { setMotionAllowed, useMotionAllowed } from "../lib/motion";

/** PROMPT-36 §4.7: «<название> — <вид работы>, кадр NN из MM»; имён людей нет. */
const posterAlt = (project: { slug: string; title: string }, index: number, total: number) =>
  `${project.slug === "egovtsev-podcast-reels" ? "Podcast Reels" : project.title} — ${projectWork(project.slug) ?? "видеоработа"}, кадр ${String(index + 1).padStart(2, "0")} из ${String(total).padStart(2, "0")}`;

// Экспортируются для Prices.tsx/ColorGrading.tsx (PROMPT-33 §Б.2) — общая
// шапка/подвал не копия классов, а тот же компонент, обёрнутый в свой Provider
// с известным path (у V3-страниц path приходит из RouteSwitch ниже).
export const RoutePathContext = createContext("/");
const roleLabels: Record<string, string> = {
  camera: "камера", operator: "оператор", edit: "монтаж", multicam: "мультикам",
  color: "цвет", sound: "звук", graphics: "графика", cleanup: "очистка", sde: "монтаж день в день", light: "свет",
};
const formatLabels: Record<string, string> = {
  commercial: "реклама", event: "событие", reels: "reels", concert: "концерт",
  interview: "интервью", podcast: "подкаст", theatre: "театр", product: "продукт",
  architecture: "архитектура", education: "обучение", factory: "производство",
  presentation: "презентация", broadcast: "прямой эфир", showreel: "шоурил",
};
const contactServices = ["Съёмка // оператор", "Фотосъёмка", "Рекламный ролик", "Событие", "Reels", "Прямая трансляция", "Монтаж", "Цветокоррекция", "Контент-съёмка // фото и видео", "SDE // отчётное видео", "Интервью // подкаст", "Другая задача"];
const selectedWorkProjectIds = ["metro-concerts", "sibur-women", "scientists-nn", "sber-architecture"] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = useContext(RoutePathContext);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !menuRef.current || !menuButtonRef.current) return;
    const panel = menuRef.current;
    const button = menuButtonRef.current;
    const background = [...document.querySelectorAll<HTMLElement>("main, footer")].map((el) => ({ el, inert: el.inert }));
    background.forEach(({ el }) => { el.inert = true; });
    document.body.classList.add("v3-menu-open");
    const close = () => { setOpen(false); button.focus(); };
    const place = () => {
      if (!button.getClientRects().length) { setOpen(false); return; }
      panel.style.setProperty("--mobile-menu-top", `${button.getBoundingClientRect().bottom + 16}px`);
    };
    const focusables = () => [button, ...panel.querySelectorAll<HTMLElement>("a[href], summary, button")].filter((el) => el.getClientRects().length);
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key === "Tab") {
        const items = focusables(), index = items.indexOf(document.activeElement as HTMLElement);
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && (index === items.length - 1 || index < 0)) { event.preventDefault(); items[0]?.focus(); }
      }
    };
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !panel.contains(event.target) && !button.contains(event.target)) close(); };
    place();
    panel.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });
    document.addEventListener("keydown", keydown);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    return () => {
      document.body.classList.remove("v3-menu-open");
      background.forEach(({ el, inert }) => { el.inert = inert; });
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
    };
  }, [open]);
  return (
    <>
      <header className="v3-header">
        <nav className="v3-nav" aria-label="Основная навигация">
          <a className="v3-nav__brand" href="/" aria-label="YELYGINN — главная">Y</a>
          <div className="v3-nav__links">
            {PRIMARY_NAV.map((entry) => (
              <Fragment key={entry.label}>
                {entry.kind === "dropdown"
                  ? <NavDropdownMenu entry={entry} path={path} />
                  : <a href={entry.href} aria-current={isNavEntryActive(entry, path) ? "page" : undefined}>{entry.label}</a>}
              </Fragment>
            ))}
          </div>
          <a className="nav-calc-button" href={CALCULATOR_LINK.href}>{CALCULATOR_LINK.label}</a>
          <span className="v3-nav__status">CORE // READY</span>
          <a className="v3-nav__cta" href={CONTACT_LINK.href}><span className="v3-nav__cta-full">{CONTACT_LINK.label.toUpperCase()}</span><span className="v3-nav__cta-short">ОБСУДИТЬ</span><ArrowUpRight size={14} /></a>
          <button ref={menuButtonRef} className="v3-nav__menu" type="button" aria-expanded={open} aria-controls="v3-mobile-menu" aria-label={open ? "Закрыть меню" : "Открыть меню"} onClick={() => { setOpen(!open); if (open) menuButtonRef.current?.focus(); }}>{open ? <X /> : <Menu />}</button>
        </nav>
      </header>
      {open && (
          <div ref={menuRef} id="v3-mobile-menu" className="v3-mobile-menu" role="dialog" aria-modal="true" aria-label="Меню сайта">
            <a className="v3-mobile-menu__calc" href={CALCULATOR_LINK.href} onClick={() => setOpen(false)}>{CALCULATOR_LINK.label}</a>
            {PRIMARY_NAV.map((entry) => (
              <Fragment key={entry.label}>
                {entry.kind === "dropdown"
                  ? <NavDropdownMenu entry={entry} path={path} mobile onNavigate={() => setOpen(false)} />
                  : <a href={entry.href} onClick={() => setOpen(false)} aria-current={isNavEntryActive(entry, path) ? "page" : undefined}>{entry.label}</a>}
              </Fragment>
            ))}
            <a href={CONTACT_LINK.href} onClick={() => setOpen(false)}>{CONTACT_LINK.label} <ArrowUpRight size={16} /></a>
            <div className="v3-mobile-menu__contacts">
              <a href={SITE.telegramUrl}>Telegram</a>
              <a href={`mailto:${SITE.email}`}>Email</a>
            </div>
          </div>
      )}
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="v3-footer">
      <div className="v3-footer__wordmark" role="img" aria-label="YELYGINN">
        <svg viewBox="0 -981 4713 1235" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true">
          <text x="0" y="0" textLength="4713" lengthAdjust="spacing">YELYGINN</text>
        </svg>
      </div>
      <div className="v3-footer__groups">
        {FOOTER_GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <strong>{group.title}</strong>
            {group.links.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
          </nav>
        ))}
      </div>
      <AiAskBlock />
      <div className="v3-footer__meta">
        <span>© 2026 YELYGINN</span>
        <nav aria-label="Юридическая информация"><a href="/privacy-policy">Политика</a><a href="/personal-data-consent">Согласие</a><a href="/cookie-policy">Cookies</a><button type="button" data-cookie-settings>Настройки cookie</button><MotionPreferenceToggle /></nav>
        <span>НИЖНИЙ НОВГОРОД // РОССИЯ</span>
      </div>
    </footer>
  );
}

function MotionPreferenceToggle() {
  const allowed = useMotionAllowed();
  return <button type="button" data-motion-toggle aria-pressed={!allowed} onClick={() => setMotionAllowed(!allowed)}>{allowed ? "Отключить движение" : "Включить движение"}</button>;
}

function HeroShowreel() {
  const motionAllowed = useMotionAllowed();
  const videoRef = useRef<HTMLVideoElement>(null);
  const userControlled = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    video.muted = true;
    video.defaultMuted = true;
    // The source is already in the markup (autoplay muted playsinline for Safari);
    // this only resumes or retries playback, it never assigns a new source.
    void video.play().catch(() => setPlaying(false));
  }, [videoFailed]);

  useEffect(() => {
    const video = videoRef.current;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!video) return;
    // The source is requested while the HTML is parsed, so its error can fire before hydration.
    if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) { setVideoFailed(true); setPlaying(false); return; }
    // Only the visitor's own footer switch (or Save-Data) stops the video; the
    // system "reduce motion" setting does not.
    if (!motionAllowed || connection?.saveData) {
      video.pause();
      // A later gesture can make the browser honour `autoplay`; keep the visitor's choice.
      const keepStopped = () => { if (!userControlled.current) video.pause(); };
      video.addEventListener("play", keepStopped);
      return () => video.removeEventListener("play", keepStopped);
    }
    // The markup autoplays; pick up the playing video and retry only if the
    // browser paused it. Visibility observation controls off-screen playback.
    if (video.paused && !document.hidden && !userControlled.current) startPlayback();
    const observer = new IntersectionObserver(([entry]) => {
      if (userControlled.current) return;
      if (!entry.isIntersecting || document.hidden) video.pause();
      else startPlayback();
    }, { threshold: 0.25 });
    observer.observe(video);
    const onVisibility = () => {
      if (document.hidden) video.pause();
      else if (!userControlled.current && video.getBoundingClientRect().bottom > 0 && video.getBoundingClientRect().top < window.innerHeight) startPlayback();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      video.pause();
    };
  }, [startPlayback, motionAllowed]);

  const togglePlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    userControlled.current = true;
    if (video.paused) startPlayback();
    else video.pause();
  }, [videoFailed, startPlayback]);

  useEffect(() => {
    // Retry with a visible, ready frame; browser autoplay policy may still
    // require the visitor to use the explicit play control.
    const video = videoRef.current;
    if (!videoReady || !motionAllowed || userControlled.current || document.hidden || !video) return;
    const rect = video.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) startPlayback();
  }, [videoReady, motionAllowed, startPlayback]);

  return (
    <section
      className="v32-hero"
      aria-label="YELYGINN — операторская работа и постпродакшн"
    >
      <div className={`v32-showreel${videoReady && !videoFailed ? " is-ready" : ""}`}>
        <img
          src="/v3-assets/hero-showreel-poster.webp"
          sizes="100vw"
          alt="Шоурил Юрия Елыгина — видеосъёмка, монтаж и цвет"
          width="1920"
          height="1080"
          fetchPriority="high"
          decoding="async"
        />
        {!videoFailed && <video
          ref={videoRef}
          poster="/v3-assets/hero-showreel-poster.webp"
          muted
          autoPlay
          loop
          playsInline
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          onPlaying={() => { setVideoReady(true); setPlaying(true); }}
          onPause={() => setPlaying(false)}
          onError={() => { setVideoFailed(true); setPlaying(false); }}
          aria-label="Шоурил YELYGINN"
        ><source src="/v3-assets/hero-showreel-48.mp4" type="video/mp4" onError={() => { setVideoFailed(true); setPlaying(false); }} /></video>}
      </div>
      <div className="v32-hero__copy">
        <p className="v3-kicker">ВИДЕОСЪЁМКА // МОНТАЖ // ЦВЕТОКОРРЕКЦИЯ</p>
        <div className="v32-hero__title" aria-hidden="true">СНИМАЮ<span>МОНТИРУЮ</span><span>ФОТОГРАФИРУЮ</span></div>
        <div className="v32-hero__position"><b>YELYGINN</b><span>НИЖНИЙ НОВГОРОД // РОССИЯ // ВЫЕЗД // УДАЛЁННЫЙ ПОСТ</span></div>
        <p className="v32-hero__lead">Фото для бизнеса, деловые и личные портреты, семейные серии и мероприятия. Реклама, Reels, многокамерный монтаж и цвет. На трансляциях работаю в команде.</p>
        <div className="v32-hero__actions">
          <a className="v3-button v3-button--orange" href="/portfolio">СМОТРЕТЬ РАБОТЫ <ArrowRight /></a>
          <a className="v3-button v3-button--line" href="#contact">ОБСУДИТЬ ПРОЕКТ <ArrowUpRight /></a>
        </div>
      </div>
      {videoFailed ? <button type="button" className="v32-showreel-toggle" onClick={() => setFallbackOpen(true)}><Play fill="currentColor" /><span>ШОУРИЛ // СМОТРЕТЬ</span></button> : <div className="v32-showreel-controls">
        <button type="button" onClick={togglePlayback} aria-label={playing ? "Поставить шоурил на паузу" : "Воспроизвести шоурил"}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}<span>{playing ? "ПАУЗА" : "ШОУРИЛ"}</span></button>
      </div>}
      {fallbackOpen && <ShowreelDialog onClose={() => setFallbackOpen(false)} />}
    </section>
  );
}

function ShowreelDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-label="Шоурил YELYGINN" className="v32-showreel-dialog" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" onClick={onClose} aria-label="Закрыть шоурил"><X /></button>
    <KinescopeEmbed id={HERO_SHOWREEL_ID} orientation="16:9" title="Шоурил YELYGINN" />
  </dialog>;
}

function ClientMarquee() {
  const motionAllowed = useMotionAllowed();
  return <section className="v3-marquee" aria-label="Бренды и проекты" data-motion={motionAllowed}>
    <div className="v3-marquee__track">
      {[0, 1].map((copy) => <div className="v3-marquee__group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
        {MARQUEE_ITEMS.map((brand) => <span key={brand}>{brand}<b>//</b></span>)}
      </div>)}
    </div>
  </section>;
}

const HOME_SERVICES = [
  { number: "01", title: "Рекламные ролики", description: "Продуктовые, имиджевые и презентационные ролики для брендов и компаний. Полный цикл: идея, сценарий, съёмка, монтаж, цвет и звук.", href: "/reklamnye-roliki" },
  { number: "02", title: "Видеосъёмка мероприятий", description: "Конференции, форумы, концерты, корпоративы, открытия и спортивные события. Репортажная съёмка, highlights-ролики, работа с несколькими камерами.", href: "/event-video" },
  { number: "03", title: "Reels для бизнеса", description: "Короткие вертикальные ролики для Instagram и ВКонтакте: рекламные, имиджевые и продуктовые. Съёмка, монтаж, субтитры, цвет.", href: "/reels" },
  { number: "04", title: "Видео для маркетплейсов", description: "Карточки товаров и видеообзоры для Wildberries и Ozon. Предметная съёмка, свет, монтаж под требования площадок.", href: "/video-dlya-marketpleysov" },
  { number: "05", title: "Контент-день", description: "Одна съёмочная смена — набор готовых Reels и обработанных фотографий для соцсетей и сайта. Формат для компаний, которым нужен регулярный контент.", href: "/content-day" },
  { number: "06", title: "Фотосъёмка", description: "Репортажная и студийная фотосъёмка для бизнеса: мероприятия, портреты команды, предметная съёмка.", href: "/photo" },
] as const;

function HomeServices() {
  return (
    <section className="v32-services v3-shell" aria-labelledby="home-services-title">
      <header className="v32-services__head">
        <p className="v3-kicker">УСЛУГИ // НИЖНИЙ НОВГОРОД</p>
        <h1 id="home-services-title" style={{ "--title-em": longestWordEm("Видеограф и фотограф в Нижнем Новгороде") } as CSSProperties}>Видеограф и фотограф в Нижнем Новгороде</h1>
        <h2>Фото, видеосъёмка и монтаж в Нижнем Новгороде</h2>
        <nav className="v32-home-service-shortcuts" aria-label="Выбрать задачу">
          <a href="/photo">Нужен фотограф</a>
          <a href="/event-video">Снять мероприятие</a>
          <a href="/reels">Смонтировать короткий ролик</a>
          <a href="/pryamye-translyacii">Организовать эфир</a>
        </nav>
      </header>
      <div className="v32-services__grid">
        {HOME_SERVICES.map((service) => (
          <a className="v32-services__card" key={service.href} href={service.href}>
            <p>{service.number} /</p>
            <h3>{service.title}</h3>
            <p>{service.description}</p>
            <span className="v32-services__link">ПОДРОБНЕЕ <ArrowUpRight aria-hidden="true" /></span>
          </a>
        ))}
      </div>
      <nav className="bb-link-grid" aria-label="Полезные разделы">
        {[["/ceny", "ЦЕНЫ"], ["/calculator", "КАЛЬКУЛЯТОР"], ["/portfolio", "ПОРТФОЛИО"], ["/ceny#field-video", "ОПЕРАТОР С КАМЕРОЙ НА СЪЁМОЧНЫЙ ДЕНЬ"]].map(([href, label], index) => (
          <a className="bb-link-card" href={href} key={href}><span className="bb-link-card__kicker">{String(index + 1).padStart(2, "0")}</span><span className="bb-link-card__title">{label}</span></a>
        ))}
      </nav>
      {/* TODO: сюда добавятся /montazh-video, /pryamye-translyacii, /korporativnoe-video, /promyshlennaya-videosemka, /intervyu-podkasty после создания страниц. */}
    </section>
  );
}

function MultiAngleColorComparison() {
  const [activeId, setActiveId] = useState(COLOR_COMPARE_PAIRS[0].id);
  const active = COLOR_COMPARE_PAIRS.find((pair) => pair.id === activeId) || COLOR_COMPARE_PAIRS[0];
  return (
    <article className="v32-proof__color">
      <div className="v32-proof__label"><span>ЦВЕТ // ДО И ПОСЛЕ</span><b>ВЫБЕРИТЕ РАКУРС</b></div>
      <ColorCompare pair={active} />
      <div className="v32-angle-selector" role="group" aria-label="Ракурс сравнения цвета">
        {COLOR_COMPARE_PAIRS.map((pair, index) => (
          <button key={pair.id} type="button" aria-pressed={pair.id === activeId} onClick={() => setActiveId(pair.id)}>
            {pair.thumbnail && <img src={pair.thumbnail} srcSet={responsiveSrcSet(pair.thumbnail)} sizes="auto, 100vw" width="260" height="146" loading="lazy" decoding="async" alt="" />}
            <span>{String(index + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </div>
    </article>
  );
}

type ResolveStage = (typeof RESOLVE_STAGES)[number];

const RESOLVE_CHAPTERS: ReadonlyArray<{ id: string; label: string; stages: ResolveStage[] }> = [
  {
    id: "grading-session",
    label: "РЕАЛЬНАЯ СЕССИЯ",
    // Из полного рабочего таймлайна оставлены только визуально разные этапы.
    stages: RESOLVE_SESSION_STAGES,
  },
];

const RESOLVE_IMAGE_SIZES = "(max-width: 767px) 100vw, 50vw";

function ResolveChapter({ chapter }: { chapter: (typeof RESOLVE_CHAPTERS)[number]; key?: string }) {
  const [stageIndex, setStageIndex] = useState(0);
  const active = chapter.stages[stageIndex];

  useEffect(() => {
    [stageIndex - 1, stageIndex + 1].forEach((index) => {
      const stage = chapter.stages[index];
      if (!stage) return;
      [stage.clean, stage.resolve].forEach((src) => {
        const image = new Image();
        image.sizes = RESOLVE_IMAGE_SIZES;
        image.srcset = responsiveSrcSet(src) ?? "";
        image.src = src;
      });
    });
  }, [chapter.stages, stageIndex]);

  return (
    <section className="v32-resolve-chapter" aria-label={`${chapter.label}: восемь этапов цветокоррекции`}>
      <header>
        <div><span>ПОСТ // DAVINCI RESOLVE</span><b>{chapter.label}</b></div>
        <p>{String(stageIndex + 1).padStart(2, "0")} // ЭТАП <span>{active.timestamp}</span></p>
      </header>
      <div className="v32-resolve-chapter__media">
        <figure><img key={`${active.id}-clean`} src={active.clean} srcSet={responsiveSrcSet(active.clean)} sizes={RESOLVE_IMAGE_SIZES} width="1600" height="900" loading="lazy" decoding="async" alt={`${chapter.label}, этап ${stageIndex + 1}: чистый кадр`} /><figcaption>ЧИСТЫЙ КАДР</figcaption></figure>
        <figure><img key={`${active.id}-resolve`} src={active.resolve} srcSet={responsiveSrcSet(active.resolve)} sizes={RESOLVE_IMAGE_SIZES} width="1800" height="1171" loading="lazy" decoding="async" alt={`${chapter.label}, этап ${stageIndex + 1}: настоящее рабочее окно DaVinci Resolve`} /><figcaption>DAVINCI RESOLVE // NODE GRAPH</figcaption></figure>
      </div>
      <div className="v32-resolve-chapter__scrubber">
        <input
          aria-label={`${chapter.label}: выбрать этап цветокоррекции`}
          aria-valuetext={`Этап ${stageIndex + 1} из ${chapter.stages.length}, ${active.timestamp}`}
          type="range"
          min="0"
          max={chapter.stages.length - 1}
          step="1"
          value={stageIndex}
          onChange={(event) => setStageIndex(Number(event.currentTarget.value))}
        />
        <div className="v32-resolve-chapter__markers" role="group" aria-label={`${chapter.label}: этапы`}>
          {chapter.stages.map((stage, index) => (
            <button
              key={stage.id}
              type="button"
              className={index === stageIndex ? "is-active" : ""}
              aria-pressed={index === stageIndex}
              onClick={() => setStageIndex(index)}
            >
              {String(index + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ResolveBreakdown() {
  return <article id="davinci-breakdown" className="v32-resolve-breakdown">{RESOLVE_CHAPTERS.map((chapter) => <ResolveChapter key={chapter.id} chapter={chapter} />)}</article>;
}

function ProductionProof() {
  return (
    <section id="process" className="v32-proof">
      <div className="v3-shell">
        <header className="v32-proof__head"><p className="v3-kicker">ПРОЦЕСС // ИЗНУТРИ</p><h2>КАК ЭТО<br /><i>СДЕЛАНО.</i></h2><p>Исходники, цвет, монтаж и BTS из реальных проектов.</p></header>
        <div className="v32-proof__grid">
          <MultiAngleColorComparison />
          <ResolveBreakdown />
          <figure className="v32-proof__operator"><img src="/v3-assets/about/portrait.webp" width="1200" height="1200" loading="lazy" decoding="async" alt="Чёрно-белый портрет Юрия Елыгина" /><figcaption><span>ЮРИЙ ЕЛЫГИН</span><b>ПОРТРЕТ</b></figcaption></figure>
          <figure className="v32-proof__vertical"><img src="/v3-assets/reels-dji-osmo-mobile-8-v2.webp" width="900" height="1600" loading="lazy" decoding="async" alt="Иллюстрация: смартфон на ручном стабилизаторе для съёмки коротких вертикальных видео" /><figcaption><span>ИЛЛЮСТРАЦИЯ ФОРМАТА // 9:16</span><b>REELS ДЛЯ БИЗНЕСА</b></figcaption></figure>
          <figure className="v32-proof__live"><img src="/v3-assets/multicam-sony-pxw-z190-smallrig-v2-portrait.webp" width="900" height="1600" loading="lazy" decoding="async" alt="Иллюстрация многокамерной съёмки: три видеокамеры на отдельных штативах в зале" /><figcaption><span>ИЛЛЮСТРАЦИЯ // МУЛЬТИКАМ</span><b>РАБОТА В КОМАНДЕ</b></figcaption></figure>
        </div>
      </div>
    </section>
  );
}

function ProjectEvidence({ project }: { project: Project }) {
  if (project.id !== "sibur-women") return null;
  return (
    <section className="v32-project-proof">
      <header><p className="v3-kicker">МАТЕРИАЛЫ // ЦВЕТ</p><h2>ДО // ПОСЛЕ</h2><p>Одинаковый момент и кроп из рабочего набора проекта. Слайдер работает мышью, касанием и клавиатурой.</p></header>
      <ColorCompare pair={COLOR_COMPARE_PAIRS[0]} />
      <figure><img src="/v3-assets/post-davinci-nodes.webp" width="1600" height="900" loading="lazy" decoding="async" alt="DaVinci Resolve: node tree и scopes рабочего проекта" /><figcaption>РАБОЧЕЕ ОКНО // DAVINCI RESOLVE</figcaption></figure>
    </section>
  );
}

function ContactSection({ pageHeading = false }: { pageHeading?: boolean }) {
  const routePath = useContext(RoutePathContext);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [service, setService] = useState(contactServices[0]);
  const serviceTouchedRef = useRef(false);
  const [message, setMessage] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const submittingRef = useRef(false);

  // Preselect only a known service context. The select remains fully editable;
  // tariff text and service context never overwrite a visitor's own input.
  useEffect(() => {
    const context = resolveServiceContext(window.location.search, routePath);
    const params = new URLSearchParams(window.location.search);
    const serviceWasProvided = params.has("service") || context.sourcePath !== "/";
    if (serviceWasProvided && !serviceTouchedRef.current) setService(context.service);
    const tariff = params.get("tariff");
    if (tariff) setMessage((current) => current || `Тариф: ${tariff}\n`);
  }, [routePath]);
  const telegramUrl = `${SITE.telegramUrl}?text=${encodeURIComponent(`Здравствуйте, Юрий!\nУслуга: ${service}\nИмя: ${name}\nКонтакт: ${contact}\nЗадача: ${message}\nИсточник: ${routePath}`)}`;
  const Heading = pageHeading ? "h1" : "h2";

  const submit = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current || !name.trim() || !contact.trim() || !message.trim() || !privacy || !consent) return;
    submittingRef.current = true;
    setStatus("sending");
    try {
      const response = await secureFetch("/api/send-form", {
        signal: AbortSignal.timeout(30_000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), contact: contact.trim(), service, message: message.trim(), website: "", source: resolveServiceContext(window.location.search, routePath).sourcePath, consentAccepted: true, consentVersion: LEGAL.consentVersion, policyVersion: LEGAL.policyVersion, formId: "homepage-contact", pageUrl: resolveServiceContext(window.location.search, routePath).sourcePath }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body?.ok) throw new Error("delivery failed");
      setStatus("success");
      trackAnalyticsEvent("lead_submit", { service, source: window.location.pathname });
      setName(""); setContact(""); setMessage(""); setPrivacy(false); setConsent(false);
    } catch {
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  }, [consent, contact, message, name, privacy, routePath, service]);

  return (
    <section id="contact" className="v3-contact v3-contact--unified v3-shell">
      <div className="v3-contact__intro">
        <p className="v3-kicker">КОНТАКТ // КОРОТКИЙ БРИФ</p>
        <Heading>ЕСТЬ ЗАДАЧА? <br /><i>РАССКАЖИТЕ</i></Heading>
        <p>Напишите, что нужно снять или собрать на посте. Отвечу сам и уточню детали.</p>
        <div className="v3-social-grid" aria-label="Основные способы связи">
          {PRIMARY_SOCIALS.map((social, index) => <a key={social.id} className={`v3-social v3-social--${social.id}`} href={social.href} target={social.id === "email" ? undefined : "_blank"} rel={social.id === "email" ? undefined : "noreferrer"}><span>{String(index + 1).padStart(2, "0")} // {social.label}</span><ArrowUpRight aria-hidden="true" /></a>)}
          <div className="v3-social-grid__secondary">{SECONDARY_SOCIALS.map((social) => <a key={social.id} href={social.href} target="_blank" rel="noreferrer">{social.label} <ArrowUpRight aria-hidden="true" /></a>)}</div>
        </div>
      </div>
      <form className="v3-form" onSubmit={submit}>
        <label><span>01 // КАК ВАС ЗОВУТ?</span><input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Имя или компания" /></label>
        <label><span>02 // КАК С ВАМИ СВЯЗАТЬСЯ?</span><input value={contact} onChange={(e) => setContact(e.target.value)} required placeholder="Telegram, email или телефон" /></label>
        <label><span>03 // ЧТО НУЖНО?</span><select value={service} onChange={(e) => { serviceTouchedRef.current = true; setService(e.target.value); }}>{contactServices.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label><span>04 // О ПРОЕКТЕ</span><textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} placeholder="Формат, дата, город, объём и ссылка на референс — если есть" /></label>
        <label className="v3-check"><input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} required /><span><Check />Ознакомлен с <a href="/privacy-policy">политикой обработки данных</a></span></label>
        <label className="v3-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span><Check />Даю <a href="/personal-data-consent">согласие на обработку данных</a></span></label>
        <button className="v3-button v3-button--dark" type="submit" disabled={status === "sending"}>{status === "sending" ? "ОТПРАВКА…" : "ОТПРАВИТЬ ЗАДАЧУ"}<ArrowUpRight /></button>
        {status === "success" && <p role="status" className="v3-form__status">Заявка отправлена. Юрий свяжется с вами по указанному контакту.</p>}
        {status === "error" && <p role="alert" className="v3-form__status v3-form__status--error">Не удалось подтвердить отправку заявки. Текст сохранён в форме. <a href={telegramUrl} target="_blank" rel="noreferrer">Отправить в Telegram ↗</a> или напишите на <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>}
      </form>
    </section>
  );
}

function HomePage() {
  const selectedWorkProjects = selectedWorkProjectIds.map((id) => projectById.get(id)!);
  return (
    <>
      <SiteHeader />
      <main className="v32-home">
        <HeroShowreel />
        <HomeServices />
        <ClientMarquee />
        <div className="v32-work-proof">
          <section className="v3-work"><div className="v3-shell"><header className="v3-section-head"><p className="v3-kicker">ОТОБРАННЫЕ // ПРОЕКТЫ</p><h2>ВЫБРАННЫЕ<br /><i>РАБОТЫ</i></h2><a href="/portfolio">ВСЕ РАБОТЫ <ArrowUpRight /></a></header><PortfolioSystem projects={selectedWorkProjects} /></div></section>
          <ProductionProof />
        </div>
        <section id="about" className="v3-about v3-shell">
          <div className="v3-about__lead">
            <p className="v3-kicker">ОБО МНЕ</p>
            <h2>СНИМАЮ <span>//</span> <i>МОНТИРУЮ</i></h2>
            <ul className="v3-about__roles" aria-label="Роли">
              <li>Фотограф</li>
              <li>Видеооператор</li>
              <li>Режиссёр монтажа</li>
              <li>Колорист</li>
            </ul>
          </div>
          <div className="v3-about__text">
            <p>Снимаю портреты, концерты и мероприятия, делаю видео для бизнеса и личных проектов. Как видеограф и монтажёр помогаю от съёмки до готового ролика; монтаж и цветокоррекция доступны удалённо.</p>
            <p>После площадки собираю мультикам, делаю монтаж и цвет. Могу вести задачу целиком или подключиться на отдельный этап.</p>
            <p>Преподаю видеопроизводство на Медиафоруме молодых журналистов в ВДЦ «Смена», стажировался на ГТРК «Нижний Новгород».</p>
            <p>Среди клиентов — Сберуниверситет, СИБУР, Cartier, HOFF, Caprigo.</p>
            <a href="/about">ПОДРОБНЕЕ <ArrowUpRight aria-hidden="true" /></a>
          </div>
        </section>
        <ContactSection />
      </main>
      <SiteFooter />
    </>
  );
}

function PortfolioPage({ category }: { category?: PortfolioCategory }) {
  const visible = category ? projectsForCategory(category) : projects;
  const editorialPriority = ["metro-concerts", "scientists-nn", "sibur-women", "hoff-products", "become-legendary", "small-homeland", "skrf-hockey", "gorky-war"];
  const presented = [...visible].sort((left, right) => {
    const leftPriority = editorialPriority.indexOf(left.id);
    const rightPriority = editorialPriority.indexOf(right.id);
    if (leftPriority >= 0 || rightPriority >= 0) return (leftPriority < 0 ? Number.MAX_SAFE_INTEGER : leftPriority) - (rightPriority < 0 ? Number.MAX_SAFE_INTEGER : rightPriority);
    return Number(right.featured) - Number(left.featured)
    || right.videos.length - left.videos.length
    || projects.indexOf(left) - projects.indexOf(right);
  });
  const meta = category ? CATEGORY_META[category] : null;
  const concertIntro = category === "concerts" ? "Концертные видео: режиссура монтажа выступлений «Станции метро Горьковская» и сборка материала с восьми камер. Моя роль — монтаж; цвет выполнял другой специалист." : null;
  return (
    <><SiteHeader /><main className="v3-catalog"><header className="v3-catalog__hero v3-shell"><p className="v3-kicker">ПОРТФОЛИО // {visible.length} ПРОЕКТОВ</p><h1>{meta ? meta.title : "Портфолио видеосъёмки"}</h1><p>{concertIntro || meta?.description || "Видео сгруппированы по проектам; внутри каждого проекта сохранены все подтверждённые материалы и роли."}</p></header>{category === "concerts" && <nav className="v3-shell v32-home-service-shortcuts" aria-label="Услуги для концертов"><a href="/event-video">Съёмка мероприятий</a><a href="/pryamye-translyacii">Прямые трансляции</a></nav>}<nav className="v3-filters v3-shell" aria-label="Разделы портфолио"><a href="/portfolio" aria-current={!category ? "page" : undefined}>ВСЕ</a><a href="/portfolio/camera" aria-current={category === "camera" ? "page" : undefined}>СЪЁМКА</a><a href="/portfolio/post" aria-current={category === "post" ? "page" : undefined}>ПОСТ</a>{!category && <ConceptJump />}</nav><section className="v3-catalog__list v3-shell" aria-labelledby="portfolio-list-title"><h2 id="portfolio-list-title" className="v3-catalog__list-title">Проекты портфолио</h2><PortfolioSystem projects={presented} firstMediaPriority /></section>
    {!category && <ConceptShelf />}
    {category === "events" && <aside className="v3-shell v3-catalog__related" aria-label="Смотрите также"><p className="v3-kicker">СМОТРИТЕ ТАКЖЕ</p><nav className="v32-home-service-shortcuts" aria-label="Связанные страницы"><a href="/event-video">Видеосъёмка мероприятий — услуга</a><a href="/portfolio/concerts">Концерты — работы</a><a href="/reportazhnaya-fotosemka">Репортажная фотосъёмка</a></nav></aside>}</main><SiteFooter /></>
  );
}

/** Первая подходящая категория в PORTFOLIO_CATEGORY_ORDER — «основная» для
 * этого проекта (PROMPT-21 §5: «кейс в портфолио → услуга, к которой он
 * относится, и соседние кейсы»). Проект может подходить под несколько
 * категорий (projectMatchesCategory) — берём первую по общему порядку. */
function primaryCategory(project: Project): PortfolioCategory {
  return PORTFOLIO_CATEGORY_ORDER.find((category) => projectMatchesCategory(project, category)) ?? "post";
}

/** «Куда дальше»: project.caseStudy.relatedServiceHrefs переопределяет
 * авто-вывод услуги по категории, когда категория портфолио не отражает
 * точную услугу (PROMPT-23 §3.8, найдено на HOFF: formats includes
 * "commercial" авто-выводит «Рекламные ролики», хотя по сути это «Видео
 * для маркетплейсов»). Без переопределения — прежнее поведение, один
 * авто-вывод по категории, ни один из 37 остальных проектов не меняется. */
function resolveRelatedServices(project: Project, category: PortfolioCategory): NavLink[] {
  const overrideHrefs = project.caseStudy?.relatedServiceHrefs ?? ({ "well-teaser": ["/reels", "/cvetokorrekciya"], "sber-architecture": ["/reklamnye-roliki"] } as Record<string, string[]>)[project.id];
  if (!overrideHrefs) return [CATEGORY_TO_SERVICE[category] ?? PRICES_LINK];
  return overrideHrefs.map((href) => {
    const known = [...SERVICE_LINKS, PRICES_LINK].find((item) => item.href === href);
    if (!known) throw new Error(`resolveRelatedServices: "${href}" is not a known service link`);
    return known;
  });
}

function ProjectPage({ project }: { project: Project }) {
  const assets = assetsForProject(project.id);
  const currentIndex = projects.indexOf(project);
  const next = projects[(currentIndex + 1) % projects.length];
  const category = primaryCategory(project);
  const neighbors = projectsForCategory(category).filter((item) => item.id !== project.id).slice(0, 3);
  const serviceLinks = resolveRelatedServices(project, category);
  const caseStudy = project.caseStudy;
  return (
    <><SiteHeader /><main className="v3-project v3-shell"><a className="v3-project__back" href="/portfolio"><ArrowLeft /> ВСЕ РАБОТЫ</a><header className="v3-project__head"><div className="v3-project__title"><p className="v3-kicker">ПРОЕКТ // {String(currentIndex + 1).padStart(2, "0")}</p><h1 style={{ "--title-em": longestWordEm(project.title) } as CSSProperties}>{project.title}</h1></div><dl>{project.client && <><dt>КЛИЕНТ</dt><dd>{project.client}</dd></>}<dt>ФОРМАТ</dt><dd>{project.formats.map((item) => formatLabels[item]).join(" // ")}</dd><dt>МОЯ РОЛЬ</dt><dd>{project.roles.map((item) => roleLabels[item]).join(" // ")}</dd><dt>ВИДЕО</dt><dd>{assets.length}</dd></dl></header>{project.description && <p className="v3-project__description">{project.description}</p>}{caseStudy && <section className="v3-project__case"><div><h2>Задача</h2><p>{caseStudy.task}</p></div><div><h2>Моя роль</h2><p>{caseStudy.role}</p></div><div><h2>Как сделано</h2><p>{caseStudy.method}</p></div><div><h2>Результат</h2><p>{caseStudy.result}</p></div></section>}<section className="v3-project__media">{assets.map((asset, index) => <article key={asset.kinescopeId}><div className="v3-project__media-meta"><span>{String(index + 1).padStart(2, "0")} // {String(assets.length).padStart(2, "0")}</span><a href={`#video-${asset.kinescopeId}`}>{asset.title ?? `ВИДЕО ${String(index + 1).padStart(2, "0")} // ${String(assets.length).padStart(2, "0")}`}</a></div><div id={`video-${asset.kinescopeId}`}><KinescopeEmbed id={asset.kinescopeId} orientation={asset.orientation === "portrait" ? "9:16" : "16:9"} title={asset.title ?? project.title} poster={{ src: posterUrl(asset.kinescopeId, "md"), srcSet: posterSrcSet(asset.kinescopeId), sizes: "(max-width: 720px) 94vw, 72vw", alt: posterAlt(project, index, assets.length) }} /></div></article>)}</section><ProjectEvidence project={project} /><section className="v3-project__credits"><div><p className="v3-kicker">МОЯ РОЛЬ // ПОДТВЕРЖДЕНО ИСТОЧНИКОМ</p><h2>ЧТО Я СДЕЛАЛ</h2></div><ul>{project.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul></section>{neighbors.length > 0 && <div className="v3-project__related-group"><section className="v3-project__related"><div><p className="v3-kicker">{CATEGORY_META[category].title.toUpperCase()}</p><h2>Соседние <i>кейсы</i></h2></div><div className="v3-project__related-list">{neighbors.map((item) => <a key={item.slug} href={`/portfolio/${item.slug}`}>{item.title}</a>)}</div><div className="v3-project__related-actions">{serviceLinks.map((item) => <a key={item.href} className="v3-project__related-service" href={item.href}>Об услуге «{item.label}» <ArrowUpRight aria-hidden="true" /></a>)}</div></section><div className="v3-project__calculator-row"><a className="v3-project__related-service" href={CALCULATOR_LINK.href}>{CALCULATOR_LINK.label} <ArrowUpRight aria-hidden="true" /></a></div></div>}<a className="v3-next" href={`/portfolio/${next.slug}`}><span>СЛЕДУЮЩИЙ // ПРОЕКТ</span><strong style={{ "--title-em": longestWordEm(next.title, 0) } as CSSProperties}>{next.title}</strong><ArrowRight /></a></main><SiteFooter /></>
  );
}

function BlogPage() {
  return (
    <><SiteHeader /><main className="v3-editorial-page"><header className="v3-editorial-hero v3-shell"><p className="v3-kicker">БЛОГ // ПРАКТИКА</p><h1>О СЪЁМКЕ <br /><i>И МОНТАЖЕ</i></h1><p>Короткие разборы подготовки, съёмки и монтажа — без универсальных рецептов.</p></header><section className="v3-blog-grid v3-shell">{BLOG_ENTRIES.map((entry, index) => <a key={entry.href} href={entry.href}><span>{String(index + 1).padStart(2, "0")} // {entry.tag}</span><h2>{entry.title}</h2><p>{entry.description}</p><ArrowUpRight aria-hidden="true" /></a>)}</section></main><SiteFooter /></>
  );
}

function AboutPage() {
  return (
    <><SiteHeader /><main className="v3-editorial-page"><header className="v3-editorial-hero v3-shell"><p className="v3-kicker">ОБО МНЕ</p><h1>Юрий <i>Елыгин</i> — фотограф и видеооператор</h1><p>Фотограф, видеооператор, режиссёр монтажа и колорист из Нижнего Новгорода.</p></header><section className="v3-about-page v3-shell"><figure><img src="/v3-assets/about/portrait.webp" srcSet={responsiveSrcSet("/v3-assets/about/portrait.webp")} sizes="(min-width: 768px) 56vw, calc(100vw - 40px)" width="1200" height="1200" loading="eager" decoding="async" alt="Чёрно-белый портрет Юрия Елыгина" /><figcaption>ПОРТРЕТ // ЮРИЙ ЕЛЫГИН</figcaption></figure><div><h2>СНИМАЮ И РАБОТАЮ С МАТЕРИАЛОМ ПОСЛЕ ПЛОЩАДКИ.</h2><p>Снимаю деловые и личные портреты, семейные серии, мероприятия и контент для бизнеса. В видеопроектах могу вести съёмку целиком или работать оператором в production-команде.</p><p>Собираю монтаж, мультикам, работаю с цветом и довожу материал до готовой версии. Подключаюсь как на весь процесс, так и на отдельный этап.</p><a className="v3-button v3-button--orange" href="/photo">ФОТОСЪЁМКА <ArrowRight /></a> <a className="v3-button v3-button--orange" href="/portfolio">СМОТРЕТЬ ВИДЕОРАБОТЫ <ArrowRight /></a></div></section><section className="v3-about-photos v3-shell" aria-label="Юрий Елыгин: портреты и съёмочная работа">
  <figure><img src="/v3-assets/about/portrait.webp" srcSet={responsiveSrcSet("/v3-assets/about/portrait.webp")} sizes={lazyImageSizes("50vw")} width="1200" height="1200" loading="lazy" decoding="async" alt="Чёрно-белый портрет Юрия Елыгина в чёрной одежде" /><figcaption>ПОРТРЕТ</figcaption></figure>
  <figure><img src="/v3-assets/about/live-camera.webp" srcSet="/v3-assets/about/live-camera-480w.webp 480w, /v3-assets/about/live-camera.webp 1200w" sizes="50vw" width="1200" height="1200" loading="lazy" decoding="async" alt="Юрий Елыгин работает у видеокамеры перед сценой" /><figcaption>У КАМЕРЫ</figcaption></figure>
  <figure><img src="/v3-assets/about/on-set.webp" srcSet="/v3-assets/about/on-set-480w.webp 320w, /v3-assets/about/on-set.webp 800w" sizes="50vw" width="800" height="1200" loading="lazy" decoding="async" alt="Юрий Елыгин сидит на кофре с камерой на съёмочной площадке" /><figcaption>НА ПЛОЩАДКЕ</figcaption></figure>
  <figure><img src="/v3-assets/about/camera-backstage.webp" srcSet="/v3-assets/about/camera-backstage-480w.webp 480w, /v3-assets/about/camera-backstage.webp 1200w" sizes="50vw" width="1200" height="900" loading="lazy" decoding="async" alt="Юрий Елыгин с камерой и монитором на стадионе" /><figcaption>СЪЁМОЧНАЯ РАБОТА</figcaption></figure>
</section><section className="v3-about-teaching v3-shell"><h2>Преподавание и телевидение</h2><p>Преподавал видеопроизводство на Медиафоруме молодых журналистов во Всероссийском детском центре «Смена» — в 2023 году как педагог направления, в 2025-м участвовал в проведении программы.</p><p>Медиашкола «Пилот медиа»: программа «Видеопроизводство и монтаж», стажировка на ГТРК «Нижний Новгород», аттестационная работа — короткометражный фильм.</p></section><ContactSection /></main><SiteFooter /></>
  );
}

function ContactPage() {
  return <><SiteHeader /><main className="v3-editorial-page v3-contact-page"><ContactSection pageHeading /></main><SiteFooter /></>;
}

function RedirectToPortfolio() {
  useEffect(() => window.location.replace("/portfolio"), []);
  return <main className="v3-redirect"><p>Переходим к работам…</p><a href="/portfolio">ОТКРЫТЬ ПОРТФОЛИО</a></main>;
}

function updateSeo(title: string, description: string, canonicalPath: string) {
  document.title = title;
  const upsert = (selector: string, tag: "meta" | "link", attrs: Record<string, string>) => {
    let node = document.querySelector<HTMLElement>(selector);
    if (!node) { node = document.createElement(tag); document.head.appendChild(node); }
    Object.entries(attrs).forEach(([key, value]) => node!.setAttribute(key, value));
  };
  upsert('meta[name="description"]', "meta", { name: "description", content: description });
  upsert('link[rel="canonical"]', "link", { rel: "canonical", href: `https://yelyginn.ru${canonicalPath}` });
  upsert('meta[property="og:title"]', "meta", { property: "og:title", content: title });
  upsert('meta[property="og:description"]', "meta", { property: "og:description", content: description });
  upsert('meta[property="og:url"]', "meta", { property: "og:url", content: `https://yelyginn.ru${canonicalPath}` });
}

export default function V3App({ initialPath, initialSearch }: { initialPath?: string; initialSearch?: string } = {}) {
  const browserPath = typeof window === "undefined" ? "/" : window.location.pathname;
  const browserSearch = typeof window === "undefined" ? "" : window.location.search;
  const route = resolveV3Route(initialPath ?? browserPath, initialSearch ?? browserSearch);
  useEffect(() => updateSeo(route.seo.title, route.seo.description, route.seo.canonical), [route.seo]);

  let page;
  if (route.kind === "service") page = <ServiceLandingPage path={route.path} />;
  else if (route.kind === "portfolio") page = <PortfolioPage />;
  else if (route.kind === "blog") page = <BlogPage />;
  else if (route.kind === "about") page = <AboutPage />;
  else if (route.kind === "contact") page = <ContactPage />;
  else if (route.kind === "redirect") page = <RedirectToPortfolio />;
  else if (route.kind === "category") page = <PortfolioPage category={route.category} />;
  else if (route.kind === "project" && route.project) page = <ProjectPage project={route.project} />;
  else page = <HomePage />;

  return <RoutePathContext.Provider value={route.path}>{page}</RoutePathContext.Provider>;
}
