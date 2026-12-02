"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { journeyStages } from "@/components/site/journey-stages";
import { clamp } from "@/components/site/story/progress";
import { VigilWorkspacePreview } from "@/components/site/VigilWorkspacePreview";
import styles from "./home-process.module.css";

function distanceToStop(root: HTMLElement, stop: HTMLElement) {
  const inset = parseFloat(getComputedStyle(root).paddingTop) || 0;
  return stop.getBoundingClientRect().top - root.getBoundingClientRect().top - inset;
}

export function HowItWorksSection({ hero }: { hero: ReactNode }) {
  const openingRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [storyVisible, setStoryVisible] = useState(false);

  const startOrigin = useRef<{ hash: string; search: string; top: number } | null>(null);

  function goToStop(hash: string, animate = false) {
    const root = document.getElementById("site-root");
    const stop = document.getElementById(hash.slice(1));
    if (!root || !stop) return;
    if (window.location.hash !== hash) {
      startOrigin.current = animate
        ? { hash: window.location.hash, search: window.location.search, top: root.scrollTop }
        : null;
      window.history.pushState(null, "", hash);
    }
    if (animate) stop.focus({ preventScroll: true });
    const smooth = animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.scrollTo({
      top: root.scrollTop + distanceToStop(root, stop),
      behavior: smooth ? "smooth" : "instant",
    });
  }

  function jumpToStop(event: MouseEvent<HTMLAnchorElement>, animate = false) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goToStop(event.currentTarget.hash, animate);
  }

  function selectChapter(index: number) {
    setActive(index);
    goToStop(`#${journeyStages[index].id}`);
  }

  useEffect(() => {
    const root = document.getElementById("site-root");
    const opening = openingRef.current;
    const origin = originRef.current;
    const heroPanel = heroRef.current;
    if (!root || !opening || !origin || !heroPanel) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let historyFrame = 0;
    let lastHandoffProgress: number | undefined;
    const initialHash = window.location.hash;
    const initialStop = journeyStages.some(({ id }) => initialHash === `#${id}`)
      ? document.getElementById(initialHash.slice(1))
      : null;
    if (initialStop) {
      historyFrame = requestAnimationFrame(() => {
        if (window.location.hash === initialHash) {
          root.scrollTo({ top: root.scrollTop + distanceToStop(root, initialStop), behavior: "instant" });
        }
      });
    }
    let restoringInitialStop = Boolean(initialStop);
    const restoreStartHistory = () => {
      const previous = startOrigin.current;
      const { pathname, search, hash } = window.location;
      if (!previous || pathname !== "/" || search !== previous.search) return;
      if (hash !== previous.hash && hash !== "#start") return;

      // A fast Back can interrupt native smooth scrolling before the browser restores its position.
      cancelAnimationFrame(historyFrame);
      historyFrame = requestAnimationFrame(() => {
        const start = document.getElementById("start");
        const top = hash === "#start" && start ? root.scrollTop + distanceToStop(root, start) : previous.top;
        root.scrollTo({ top, behavior: "instant" });
      });
    };
    const update = () => {
      frame = 0;
      const height = origin.offsetHeight;
      if (!height) return;
      const distance = -distanceToStop(root, origin);
      const handoffEnd = Math.max(1, height - 2);
      const handoffProgress = motion.matches ? 0 : clamp(distance / handoffEnd, 0, 1);
      if (handoffProgress !== lastHandoffProgress) {
        const swiping = handoffProgress > 0 && handoffProgress < 1;
        // Use the same scroll position that raises the sticky dashboard.
        if (swiping) {
          const direction = handoffProgress >= (lastHandoffProgress ?? 0) ? "forward" : "reverse";
          if (opening.dataset.heroHandoff !== direction) opening.dataset.heroHandoff = direction;
          opening.style.setProperty("--hero-handoff-progress", String(handoffProgress));
        } else {
          if (handoffProgress === 1 && lastHandoffProgress !== undefined && !restoringInitialStop && distance < height * 1.1) {
            opening.dataset.heroHandoff = "arrived";
          } else {
            opening.removeAttribute("data-hero-handoff");
          }
          opening.style.removeProperty("--hero-handoff-progress");
        }
        lastHandoffProgress = handoffProgress;
      }
      if (distance >= handoffEnd) restoringInitialStop = false;
      heroPanel.toggleAttribute("inert", distance >= handoffEnd);

      const position = clamp(distance / height - 1, 0, journeyStages.length - 1);
      setActive(Math.round(position));
      // Let the last slide keep playing until pricing has pushed it out of view.
      setStoryVisible(distance >= height * .9 && distance < height * journeyStages.length + handoffEnd);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const settle = () => {
      // Touch momentum or a focus jump can leave the browser a few pixels past a stop.
      const height = origin.offsetHeight;
      const position = -distanceToStop(root, origin) / height;
      if (position <= 0 || position >= journeyStages.length) return;
      const correction = (Math.round(position) - position) * height;
      if (Math.abs(correction) > 2) root.scrollTo({ top: root.scrollTop + correction, behavior: "instant" });
    };

    let wheelTime = -Infinity;
    let wheelDistance = 0;
    let movedThisGesture = false;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || !event.cancelable || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const height = origin.offsetHeight;
      const position = -distanceToStop(root, origin) / height;
      const last = journeyStages.length;
      const atPackages = Math.abs(position - last - 1) * height <= 2;
      if (position < 0 || (position > last + 2 / height && !(atPackages && event.deltaY < 0))) return;
      if (position <= 2 / height && event.deltaY < 0) return;

      // A mouse notch is much smaller than a chapter. Advance once per wheel
      // gesture so short notches work without a trackpad fling skipping chapters.
      event.preventDefault();
      const now = performance.now();
      if (now - wheelTime > 160) {
        wheelDistance = 0;
        movedThisGesture = false;
      }
      wheelTime = now;
      if (movedThisGesture) return;

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      wheelDistance += event.deltaY * unit;
      if (Math.abs(wheelDistance) < 20) return;
      movedThisGesture = true;
      const next = Math.round(position) + Math.sign(wheelDistance);
      root.scrollTo({
        top: root.scrollTop + (next - position) * height,
        behavior: motion.matches ? "instant" : "smooth",
      });
    };

    root.addEventListener("scroll", schedule, { passive: true });
    root.addEventListener("scrollend", settle);
    root.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", schedule);
    window.addEventListener("popstate", restoreStartHistory);
    motion.addEventListener("change", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(historyFrame);
      root.removeEventListener("scroll", schedule);
      root.removeEventListener("scrollend", settle);
      root.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("popstate", restoreStartHistory);
      motion.removeEventListener("change", schedule);
      opening.removeAttribute("data-hero-handoff");
      opening.style.removeProperty("--hero-handoff-progress");
    };
  }, []);

  return (
    <div ref={openingRef} className={styles.opening}>
      <div className={styles.heroLead}>
        <div ref={originRef} className={`${styles.stop} ${styles.heroStop}`} data-home-snap aria-hidden="true" />
        <section ref={heroRef} className={styles.hero}>
          <div className="hero-grid absolute inset-0" aria-hidden="true" />
          {hero}
        </section>
      </div>
      <div className={styles.stage}>
        <div className={styles.viewport} data-story-viewport role="region" aria-labelledby="home-process-title">
          <h2 id="home-process-title" className="sr-only">How Vigil grows from your website into your business platform</h2>
          <div className={styles.scene}>
            <div className={styles.visual}>
              <VigilWorkspacePreview variant="story" chapter={active} playing={storyVisible} onSelectChapter={selectChapter} />
            </div>
            <div className={styles.copyStack}>
              {journeyStages.map(({ id, name, title, accent, href, link }, index) => (
                <section key={id} className={styles.copy} data-chapter={name} data-active={active === index} inert={active !== index} aria-labelledby={`${id}-title`}>
                  <h3 id={`${id}-title`}>{title} <span>{accent}</span></h3>
                  <Link href={href} prefetch={false} className={styles.detailLink}>{link} <ArrowUpRight size={15} aria-hidden /></Link>
                </section>
              ))}
            </div>
          </div>
        </div>

        <div className={`section-accent ${styles.controlsBand}`}>
          <div className={styles.controls}>
            <p className={styles.railIntro}>A website to begin.<br /><span>A platform to grow.</span></p>
            <nav aria-label="Vigil process stages" className={styles.rail}>
              <ol>
                {journeyStages.map(({ id, name }, index) => (
                  <li key={id}>
                    <a href={`#${id}`} onClick={jumpToStop} aria-current={active === index ? "step" : undefined} data-completed={index < active}>
                      <span className={styles.marker}>0{index + 1}</span>
                      <span>{name}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <a href="#start" onClick={(event) => jumpToStop(event, true)} className={styles.skip}>Find your starting point <ArrowDown size={15} aria-hidden /></a>
          </div>
        </div>
      </div>
      {journeyStages.map(({ id }) => (
        <div className={styles.stop} key={id} id={id} data-home-snap aria-hidden="true" />
      ))}
    </div>
  );
}
