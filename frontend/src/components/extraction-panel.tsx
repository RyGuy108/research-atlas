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
        <h2 id="extract-heading">Read the shortlist with an LLM</h2>
        <p>
          Pull out each paper&apos;s problem, method, results, contributions and limitations.
          Every claim carries an exact quote from the title or abstract.
        </p>
      </div>
      <div className="actionControls">
        <label className="formField">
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
          <span className="formLabel">Papers to read</span>
        </label>
        <button
          className="inkButton"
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
