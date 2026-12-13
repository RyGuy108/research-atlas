// Small printed marks drawn as SVG strokes. They follow currentColor.

export function AtlasMark() {
  return (
    <svg aria-hidden="true" className="atlasMark" viewBox="0 0 20 20">
      <rect x="1.5" y="1.5" width="17" height="17" />
      <path d="M1.5 10.5h17M10.5 1.5v17" />
      <circle cx="10.5" cy="10.5" r="4" />
    </svg>
  );
}

export function ExternalMark() {
  return (
    <svg aria-hidden="true" className="externalMark" viewBox="0 0 12 12">
      <path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4" />
    </svg>
  );
}

export function BackMark() {
  return (
    <svg aria-hidden="true" className="backMark" viewBox="0 0 14 12">
      <path d="M13 6H1.5M6 1.5 1.5 6 6 10.5" />
    </svg>
  );
}

export type SurveyStatus = "papers" | "notes" | "mapped";

// Legend symbols for how far a review has been surveyed: an open ring for a
// reading list, a half-filled ring once notes exist, and a solid dot once mapped.
export function StatusMark({ status }: { status: SurveyStatus }) {
  return (
    <svg aria-hidden="true" className={`statusMark statusMark--${status}`} viewBox="0 0 12 12">
      <circle cx="6" cy="6" r="4.25" />
      {status === "notes" && <path d="M6 1.75a4.25 4.25 0 0 1 0 8.5z" />}
    </svg>
  );
}
