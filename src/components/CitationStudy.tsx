import { useProjectChoice } from "./useProjectChoice";
import "../styles/citation.css";
import { GlassTabs, type GlassTabOption } from "./liquid-glass/glass-tabs";

type View = "answer" | "source";

const sides = ["answer", "source"] as const;
const views: readonly GlassTabOption<View>[] = [
  { value: "answer", label: "Answer" },
  { value: "source", label: "Source" },
];

export default function CitationStudy({ remember = false }: { remember?: boolean }) {
  const [view, choose] = useProjectChoice("side", sides, remember);
  return (
    <div className="citation-study" data-project-choice={remember ? "side" : undefined} data-choices={sides.join(" ")}>
      <GlassTabs
        aria-label="Citation preview"
        options={views}
        value={view}
        onValueChange={choose}
        className="liquid-segments"
        highlightClassName="liquid-selection"
        size="lg"
      />
      <div className="citation-preview" aria-live="polite">
        {view === "answer" ? (
          <div className="citation-answer-preview">
            <p>Which law governs the agreement?</p>
            <strong>California law</strong>
            <span>Source on page 27</span>
          </div>
        ) : (
          <div className="citation-source-preview">
            <img
              src="/projects/diva/cited-page.webp"
              alt="Page 27 of the agreement with the governing-law clause highlighted"
              loading="lazy"
            />
            <blockquote>“This Agreement shall be construed in accordance with the laws of the State of California…”</blockquote>
          </div>
        )}
      </div>
    </div>
  );
}
