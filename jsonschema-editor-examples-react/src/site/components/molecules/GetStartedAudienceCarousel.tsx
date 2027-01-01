import { useEffect, useMemo, useRef, useState } from "react";
import type {
  GetStartedAudience,
  GetStartedAudienceSlide,
} from "../../../../../jsonschema-editor-examples/src/site/i18n/get-started-audiences.js";
import { getStartedSlideImages } from "../../../../../jsonschema-editor-examples/src/site/get-started-media.js";

interface GetStartedAudienceCarouselProps {
  label: string;
  prevLabel: string;
  nextLabel: string;
  pauseLabel: string;
  playLabel: string;
  audiences: GetStartedAudience[];
  slides: GetStartedAudienceSlide[];
}

export function GetStartedAudienceCarousel({
  label,
  prevLabel,
  nextLabel,
  pauseLabel,
  playLabel,
  audiences,
  slides,
}: GetStartedAudienceCarouselProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const hoveringRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const [paused, setPaused] = useState(false);

  const audienceById = useMemo(
    () => new Map(audiences.map((audience) => [audience.id, audience])),
    [audiences],
  );
  const loopSlides = useMemo(() => [...slides, ...slides], [slides]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      reducedMotionRef.current = media.matches;
      if (media.matches) setPaused(true);
    };
    syncMotion();
    media.addEventListener("change", syncMotion);
    return () => media.removeEventListener("change", syncMotion);
  }, []);

  useEffect(() => {
    let frame = 0;
    let lastTime = 0;

    const applyOffset = () => {
      const track = viewportRef.current?.querySelector<HTMLElement>(".get-started__carousel-track");
      if (!track) return;
      const half = track.scrollWidth / 2;
      if (half > 0) {
        offsetRef.current = ((offsetRef.current % half) + half) % half;
      }
      track.style.transform = `translateX(${-offsetRef.current}px)`;
    };

    const tick = (time: number) => {
      if (!lastTime) lastTime = time;
      const delta = Math.min(48, time - lastTime);
      lastTime = time;
      if (!pausedRef.current && !hoveringRef.current && !reducedMotionRef.current) {
        offsetRef.current += delta * 0.045;
        applyOffset();
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function cardStep(): number {
    const card = viewportRef.current?.querySelector<HTMLElement>(".get-started__slide");
    if (!card) return 320;
    const styles = window.getComputedStyle(card.parentElement ?? card);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "16") || 16;
    return card.getBoundingClientRect().width + gap;
  }

  function scrollByCard(direction: -1 | 1) {
    const track = viewportRef.current?.querySelector<HTMLElement>(".get-started__carousel-track");
    if (!track) return;
    offsetRef.current += direction * cardStep();
    const half = track.scrollWidth / 2;
    if (half > 0) {
      offsetRef.current = ((offsetRef.current % half) + half) % half;
    }
    track.style.transform = `translateX(${-offsetRef.current}px)`;
  }

  return (
    <div
      className="get-started__carousel"
      role="region"
      aria-label={label}
      tabIndex={0}
      onMouseEnter={() => {
        hoveringRef.current = true;
      }}
      onMouseLeave={() => {
        hoveringRef.current = false;
      }}
      onFocus={() => {
        hoveringRef.current = true;
      }}
      onBlur={() => {
        hoveringRef.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          scrollByCard(-1);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          scrollByCard(1);
        }
      }}
    >
      <div className="get-started__carousel-toolbar">
        <button
          type="button"
          className="get-started__carousel-btn"
          aria-label={paused ? playLabel : pauseLabel}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? playLabel : pauseLabel}
        </button>
        <div className="get-started__carousel-nav">
          <button
            type="button"
            className="get-started__carousel-btn"
            aria-label={prevLabel}
            onClick={() => scrollByCard(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="get-started__carousel-btn"
            aria-label={nextLabel}
            onClick={() => scrollByCard(1)}
          >
            ›
          </button>
        </div>
      </div>
      <div ref={viewportRef} className="get-started__carousel-viewport">
        <div className="get-started__carousel-track">
          {loopSlides.map((slide, index) => {
            const audience = audienceById.get(slide.audienceId);
            return (
              <article
                key={`${slide.id}-${index}`}
                className="get-started__slide"
                aria-hidden={index >= slides.length ? true : undefined}
              >
                <img
                  className="get-started__slide-image"
                  src={getStartedSlideImages[slide.id]}
                  alt={index >= slides.length ? "" : slide.alt}
                  width={1280}
                  height={720}
                  loading={index < 3 ? "eager" : "lazy"}
                  decoding="async"
                />
                <div className="get-started__slide-body">
                  <a
                    className="get-started__slide-kicker"
                    href={audience?.href}
                    tabIndex={index >= slides.length ? -1 : undefined}
                  >
                    {audience?.title}
                  </a>
                  <p className="get-started__slide-text">{audience?.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
