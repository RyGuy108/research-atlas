import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ExtractionPanel } from "@/components/extraction-panel";

function renderPanel(resultCount: number, isBusy = false): string {
  return renderToStaticMarkup(
    <ExtractionPanel
      buttonLabel="Extract evidence"
      extractionLimit={5}
      isBusy={isBusy}
      onExtract={() => {}}
      onLimitChange={() => {}}
      resultCount={resultCount}
    />,
  );
}

function extractButton(html: string): string {
  const match = html.match(/<button[^>]*>Extract evidence<\/button>/);
  expect(match).not.toBeNull();
  return match![0];
}

describe("ExtractionPanel", () => {
  it("stays visible but cannot start extraction when the search returned no papers", () => {
    const html = renderPanel(0);

    expect(html).toContain("Read the shortlist with an LLM");
    expect(extractButton(html)).toContain("disabled");
  });

  it("lets the user start extraction when papers were found", () => {
    expect(extractButton(renderPanel(3))).not.toContain("disabled");
  });

  it("blocks extraction while another stage is running", () => {
    expect(extractButton(renderPanel(3, true))).toContain("disabled");
  });
});
