/**
 * Pauses a section's canvas and notifications when the section goes offscreen
 * or becomes inert after another section covers it.
 */
export function watchCovered(el: HTMLElement, onChange: (covered: boolean) => void) {
  const root = el.closest("#site-root") as HTMLElement | null;
  const section = el.closest("section") as HTMLElement | null;
  const target: HTMLElement | Window = root ?? window;
  let last: boolean | null = null;
  const check = () => {
    const r = (section ?? el).getBoundingClientRect();
    const covered = Boolean(section?.inert) || r.bottom <= 1 || r.top >= window.innerHeight - 1;
    if (covered !== last) {
      last = covered;
      onChange(covered);
    }
  };
  target.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check);
  const observer = new MutationObserver(check);
  if (section) observer.observe(section, { attributes: true, attributeFilter: ["inert"] });
  check();
  return () => {
    target.removeEventListener("scroll", check);
    window.removeEventListener("resize", check);
    observer.disconnect();
  };
}
