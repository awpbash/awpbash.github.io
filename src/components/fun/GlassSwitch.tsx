import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  className: string;
  role: "group" | "tablist";
  label: string;
  value: string;
  children: ReactNode;
}

export default function GlassSwitch({ className, role, label, value, children }: Props) {
  const group = useRef<HTMLDivElement>(null);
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

  return <div ref={group} className={className + " glass-switch"} role={role} aria-label={label}>{children}</div>;
}
