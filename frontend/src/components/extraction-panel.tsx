type ExtractionPanelProps = {
  resultCount: number;
  extractionLimit: number;
  onLimitChange: (limit: number) => void;
  onExtract: () => void;
  isBusy: boolean;
  buttonLabel: string;
};

export function ExtractionPanel({
  resultCount,
  extractionLimit,
  onLimitChange,
  onExtract,
  isBusy,
  buttonLabel,
}: ExtractionPanelProps) {
  return (
    <section className="actionPanel" aria-labelledby="extract-heading">
      <div>
        <p className="eyebrow">Stage three</p>
        <h2 id="extract-heading">Read the shortlist with an LLM</h2>
        <p>
          Extract problems, methods, results, contributions, and limitations. Every claim must
          include an exact quote from the title or abstract.
        </p>
      </div>
      <div className="actionControls">
        <label>
          Papers to read
          <select
            value={extractionLimit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
          >
            {[2, 3, 5, 8].map((limit) => (
              <option disabled={limit > resultCount} key={limit} value={limit}>
                Top {limit}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondaryButton"
          disabled={isBusy || resultCount === 0}
          onClick={onExtract}
          type="button"
        >
          {buttonLabel}
        </button>
        <small>Uses the configured OpenAI model and records token usage.</small>
      </div>
    </section>
  );
}
