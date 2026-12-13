import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SavedReviews } from "@/components/saved-reviews";
import type { SearchSummary } from "@/lib/api";

const reviews: SearchSummary[] = [
  {
    search_id: "search-2",
    topic: "deception in multi-agent systems",
    ranking_strategy: "cross_encoder",
    created_at: "2026-12-12T18:00:00Z",
    paper_count: 12,
    extraction_count: 5,
    has_landscape: true,
  },
  {
    search_id: "search-1",
    topic: "adaptive retrieval",
    ranking_strategy: "keyword",
    created_at: "2026-12-01T18:00:00Z",
    paper_count: 8,
    extraction_count: 0,
    has_landscape: false,
  },
];

describe("SavedReviews", () => {
  it("links each saved review with its progress", () => {
    const html = renderToStaticMarkup(<SavedReviews reviews={reviews} total={5} error={null} />);

    expect(html).toContain('href="/reviews/search-2"');
    expect(html).toContain("deception in multi-agent systems");
    expect(html).toContain("Mapped");
    expect(html).toContain("Papers only");
    expect(html).toContain("12 papers");
    expect(html).toContain("2 of 5");
  });

  it("explains how a first review gets saved", () => {
    const html = renderToStaticMarkup(<SavedReviews reviews={[]} total={0} error={null} />);
    expect(html).toContain("No reviews yet");
  });
});
