import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { GlassLens } from "../liquid-glass/glass-lens";

interface Props {
  className: string;
  role: "group" | "tablist";
  label: string;
  value: string;
  children: ReactNode;
}

export default function GlassSwitch({ className, role, label, value, children }: Props) {
  const group = useRef<HTMLDivElement>(null);
  const [showLens, setShowLens] = useState(false);
  useEffect(() => {
    const update = () => setShowLens(role === "tablist" && document.documentElement.dataset.view === "playground");
    update();
    document.addEventListener("portfolio:viewchange", update);
    return () => document.removeEventListener("portfolio:viewchange", update);
  }, [role]);
  useEffect(() => {
    const bar = group.current;
    const selected = bar?.querySelector<HTMLButtonElement>('[aria-pressed="true"],[aria-selected="true"]');
    if (!bar || !selected) return;
    const position = () => {
      if (document.documentElement.dataset.view === "editorial" || !selected.offsetWidth) {
        delete bar.dataset.glass;
        return;
      }
      bar.style.setProperty("--thumb-x", selected.offsetLeft + "px");
      bar.style.setProperty("--thumb-y", selected.offsetTop + "px");
      bar.style.setProperty("--thumb-w", selected.offsetWidth + "px");
      bar.style.setProperty("--thumb-h", selected.offsetHeight + "px");
      bar.dataset.glass = "ready";
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(bar);
    for (const button of bar.querySelectorAll("button")) observer.observe(button);
    document.addEventListener("portfolio:viewchange", position);
    return () => {
      observer.disconnect();
      document.removeEventListener("portfolio:viewchange", position);
    };
  }, [value]);

  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (role !== "tablist" || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:enabled'));
    const current = tabs.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 :
      (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  };

  return (
    <div ref={group} className={className + " glass-switch"} role={role} aria-label={label}
      data-refraction={showLens ? "" : undefined} onKeyDown={handleKeys}>
      {showLens && <GlassLens value={value} />}
      {children}
    </div>
  );
}
