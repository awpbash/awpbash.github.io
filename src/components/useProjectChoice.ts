import { useEffect, useState } from "react";

// The collection and the case study read the same choice from their own URL.
export function useProjectChoice<T extends string>(key: string, choices: readonly T[], remember: boolean) {
  const [value, setValue] = useState<T>(choices[0]);
  useEffect(() => {
    if (!remember) return;
    const restore = () => {
      const stored = new URLSearchParams(location.search).get(key);
      setValue(choices.find(choice=>choice===stored) ?? choices[0]);
    };
    restore();
    document.addEventListener("portfolio:evidence",restore);
    document.addEventListener("astro:page-load",restore);
    window.addEventListener("popstate",restore);
    return () => {
      document.removeEventListener("portfolio:evidence",restore);
      document.removeEventListener("astro:page-load",restore);
      window.removeEventListener("popstate",restore);
    };
  },[key,choices,remember]);
  function choose(next:T) {
    setValue(next);
    if (!remember) return;
    const url=new URL(location.href);
    if(next===choices[0]) url.searchParams.delete(key);
    else url.searchParams.set(key,next);
    history.replaceState(history.state,"",url);
    document.dispatchEvent(new Event("portfolio:evidence"));
  }
  return [value,choose] as const;
}
