import { ExternalMark } from "@/components/marks";
import type { SearchOutcome } from "@/lib/api";

function formatAuthors(names: string[]): string {
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} +${names.length - 3}`;
}

const providerNames: Record<string, string> = { arxiv: "arXiv", openalex: "OpenAlex" };
const rankerNames: Record<string, string> = {
  keyword: "TF-IDF",
  cross_encoder: "Semantic",
  embedding: "Embedding",
  citation_expansion: "Citations",
};

// Relevance drawn like a map's scale bar: five segments, filled in proportion
// to this paper's score against the top score in the list.
function ScaleBar({ ratio }: { ratio: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(ratio * 5)));
  return (
    <svg aria-hidden="true" className="scaleBar" viewBox="0 0 61 7">
      {[0, 1, 2, 3, 4].map((segment) => (
        <rect
          className={segment < filled ? "scaleBar--filled" : undefined}
          height="6"
          key={segment}
          width="12"
          x={0.5 + segment * 12}
          y="0.5"
        />
      ))}
    </svg>
  );
}

export function PaperResults({ outcome }: { outcome: SearchOutcome }) {
  const providerTotal = Object.values(outcome.diagnostics.provider_candidates).reduce(
    (total, count) => total + count,
    0,
  );
  const topScore = Math.max(0, ...outcome.results.map((result) => result.score));

  return (
    <section className="resultsSection" aria-labelledby="papers-heading">
      <div className="sectionHeading">
        <h2 id="papers-heading">
          {outcome.results.length === 0
            ? "No papers matched this search"
            : `${outcome.results.length} papers worth a closer look`}
        </h2>
        <dl className="diagnostics" aria-label="Search diagnostics">
          <div><dt>Retrieved</dt><dd>{providerTotal}</dd></div>
          <div><dt>Deduplicated</dt><dd>{outcome.diagnostics.deduplicated_count}</dd></div>
          <div><dt>Ranker</dt><dd>{rankerNames[outcome.ranking_strategy] ?? outcome.ranking_strategy}</dd></div>
          <div><dt>Time</dt><dd>{Math.round(outcome.diagnostics.elapsed_ms)} ms</dd></div>
        </dl>
      </div>

      {outcome.diagnostics.warnings.length > 0 && (
        <div className="notice notice--warning" role="status">
          {outcome.diagnostics.warnings.join(" ")}
        </div>
      )}

      {outcome.results.length === 0 && (
        <div className="emptyResults">
          <p>
            None of the providers returned a paper for <strong>{outcome.topic}</strong> with the
            current filters.
          </p>
          <ul>
            <li>Broaden the query: use fewer or more general keywords.</li>
            <li>Widen the year range: set an earlier year in Since.</li>
          </ul>
        </div>
      )}

      {outcome.results.length > 0 && (
        <ol className="paperList">
          {outcome.results.map(({ paper, rank, score }) => (
            <li className="paperCard" key={`${rank}-${paper.landing_page_url}`}>
              <span className="rank" aria-label={`Rank ${rank}`}>
                {String(rank).padStart(2, "0")}
              </span>
              <div className="paperBody">
                <h3>
                  <a href={paper.landing_page_url} target="_blank" rel="noreferrer">
                    {paper.title}
                    <ExternalMark />
                    <span className="visuallyHidden"> (opens in a new tab)</span>
                  </a>
                </h3>
                <p className="paperMeta">
                  <span>{formatAuthors(paper.authors.map((author) => author.name))}</span>
                  <span>{paper.published_on.slice(0, 4)}</span>
                  <span>
                    {paper.venue ??
                      providerNames[paper.sources[0].provider] ??
                      paper.sources[0].provider}
                  </span>
                  <span>{paper.citation_count.toLocaleString()} citations</span>
                </p>
                <p className="abstract">{paper.abstract}</p>
              </div>
              <div className="relevance">
                <ScaleBar ratio={topScore > 0 ? score / topScore : 0} />
                <span>
                  <span className="formLabel">Score</span> {score.toFixed(3)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
