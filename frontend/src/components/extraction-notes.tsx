import type { CompletedExtraction, EvidenceClaim, ExtractionBatch } from "@/lib/api";

function Claim({ label, claim }: { label: string; claim: EvidenceClaim }) {
  const evidence = claim.evidence[0];
  return (
    <div className="claim">
      <h4 className="formLabel">{label}</h4>
      <p>{claim.summary}</p>
      {evidence && (
        <blockquote>
          <p>“{evidence.quote}”</p>
          <cite>From the {evidence.section}</cite>
        </blockquote>
      )}
    </div>
  );
}

function ExtractionCard({ item }: { item: CompletedExtraction }) {
  const extraction = item.run.extraction;

  return (
    <details className="extractionCard">
      <summary>
        <span className="rank">{String(item.rank).padStart(2, "0")}</span>
        <span className="extractionTitle">
          <strong>{item.title}</strong>
          <small>{extraction.keywords.slice(0, 4).join(" · ")}</small>
        </span>
        <span className="foldLabel">
          <svg aria-hidden="true" className="foldMark" viewBox="0 0 14 14">
            <path d="M3 7h8" />
            <path className="foldMark__upright" d="M7 3v8" />
          </svg>
          Evidence
        </span>
      </summary>
      <div className="extractionBody">
        <Claim label="Problem" claim={extraction.problem} />
        <Claim label="Method" claim={extraction.method} />
        {extraction.results[0] && <Claim label="Result" claim={extraction.results[0]} />}
        {extraction.contributions[0] && (
          <Claim label="Contribution" claim={extraction.contributions[0]} />
        )}
        {extraction.limitations[0] && (
          <Claim label="Limitation" claim={extraction.limitations[0]} />
        )}
      </div>
    </details>
  );
}

export function ExtractionNotes({ batch }: { batch: ExtractionBatch }) {
  return (
    <section className="resultsSection" aria-labelledby="notes-heading">
      <div className="sectionHeading">
        <h2 id="notes-heading">Structured notes with source quotes</h2>
        <dl className="diagnostics" aria-label="Extraction usage">
          <div><dt>Papers</dt><dd>{batch.completed.length}</dd></div>
          <div><dt>Model tokens</dt><dd>{batch.usage.total_tokens.toLocaleString()}</dd></div>
        </dl>
      </div>

      {batch.failures.length > 0 && (
        <div className="notice notice--warning" role="status">
          {batch.failures.length} extraction{batch.failures.length === 1 ? "" : "s"} failed. The
          papers below still have notes and can be mapped.
        </div>
      )}

      <div className="extractionList">
        {batch.completed.map((item) => (
          <ExtractionCard item={item} key={item.paper_id} />
        ))}
      </div>
    </section>
  );
}
