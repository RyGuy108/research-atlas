import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PaperResults } from "@/components/paper-results";
import type { SearchOutcome } from "@/lib/api";

const zeroResultOutcome: SearchOutcome = {
  search_id: "search-1",
  topic: "quantum origami for tardigrades",
  ranking_strategy: "keyword",
  results: [],
  diagnostics: {
    provider_candidates: { arxiv: 3, openalex: 2 },
    candidate_count: 5,
    deduplicated_count: 4,
    returned_count: 0,
    elapsed_ms: 812.4,
    warnings: ["OpenAlex timed out; results may be incomplete."],
  },
};

describe("PaperResults", () => {
  it("shows a broadening hint alongside diagnostics and warnings when nothing matched", () => {
    const html = renderToStaticMarkup(<PaperResults outcome={zeroResultOutcome} />);

    expect(html).toContain("No papers matched this search");
    expect(html).toContain("Broaden the query");
    expect(html).toContain("Widen the year range");
    expect(html).toContain("quantum origami for tardigrades");

    expect(html).toContain('aria-label="Search diagnostics"');
    expect(html).toContain("<dt>Retrieved</dt><dd>5</dd>");
    expect(html).toContain("<dt>Deduplicated</dt><dd>4</dd>");
    expect(html).toContain("812 ms");
    expect(html).toContain("OpenAlex timed out; results may be incomplete.");
  });
});
