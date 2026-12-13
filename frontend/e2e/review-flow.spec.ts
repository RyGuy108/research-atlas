import { expect, test } from "@playwright/test";

const topic = "How do researchers evaluate deception in multi-agent systems?";
const reviewUrl = /\/reviews\/[0-9a-f-]+(#\w+)?$/;

test("the queued pipeline saves a deduplicated review that reopens after refresh", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Research topic" }).fill(topic);
  await page.getByRole("checkbox", { name: "Run all stages" }).check();
  await page.getByRole("button", { name: "Build atlas" }).click();

  await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]+$/);
  await expect(page.getByRole("heading", { name: "3 papers worth a closer look" })).toBeVisible();
  await expect(page.locator(".diagnostics > div").filter({ hasText: "Retrieved" }).locator("dd"))
    .toHaveText("4");
  await expect(page.locator(".diagnostics > div").filter({ hasText: "Deduplicated" }).locator("dd"))
    .toHaveText("3");
  await expect(page).toHaveURL(reviewUrl);
  await page.getByRole("tab", { name: "Map" }).click();
  await expect(page.getByRole("heading", { name: "A field, organized by evidence." }))
    .toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "A field, organized by evidence." }))
    .toBeVisible();
  await expect(page.locator(".mapNode")).toHaveCount(3);
  await page.getByRole("tab", { name: /Papers/ }).click();
  await expect(page.getByRole("heading", { name: "3 papers worth a closer look" })).toBeVisible();
  await expect(page.locator(".paperCard")).toHaveCount(3);
  await page.getByRole("tab", { name: /Notes/ }).click();
  await expect(page.getByRole("heading", { name: "Structured notes with source quotes" }))
    .toBeVisible();
  await expect(page.locator(".extractionCard")).toHaveCount(3);

  await page.getByRole("link", { name: "All reviews" }).click();
  const saved = page.locator(".reviewList a").filter({ hasText: topic }).first();
  await expect(saved).toContainText("Mapped");
  await saved.click();
  await expect(page).toHaveURL(reviewUrl);
  await expect(page.getByRole("heading", { level: 1, name: topic })).toBeVisible();
});

test("a provider error leaves partial results and a new search recovers", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Research topic" })
    .fill(`${topic} [provider-error]`);
  await page.getByRole("button", { name: "Find papers" }).click();

  await expect(page).toHaveURL(reviewUrl);
  await expect(page.getByRole("status").filter({ hasText: "offline OpenAlex fixture returned an error" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "2 papers worth a closer look" })).toBeVisible();

  await page.getByRole("link", { name: "New search" }).click();
  await page.getByRole("searchbox", { name: "Research topic" }).fill(topic);
  await page.getByRole("button", { name: "Find papers" }).click();
  await expect(page.getByRole("heading", { name: "3 papers worth a closer look" })).toBeVisible();
  await expect(page.getByText("offline OpenAlex fixture returned an error")).toHaveCount(0);
});

test("refresh reconnects to a queued or running pipeline job", async ({ page }) => {
  const jobEvents = "**/api/v1/pipeline-jobs/*/events";
  await page.route(jobEvents, (route) => route.abort());

  await page.goto("/");
  await page.getByRole("searchbox", { name: "Research topic" }).fill(topic);
  await page.getByRole("checkbox", { name: "Run all stages" }).check();
  await page.getByRole("button", { name: "Build atlas" }).click();
  await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]+$/);

  await page.unroute(jobEvents);
  await page.route("**/api/v1/pipeline-jobs/*", async (route) => {
    const response = await route.fetch();
    const snapshot = await response.json();
    await route.fulfill({
      response,
      json: {
        ...snapshot,
        status: "running",
        stage: "map",
        message: "Mapping the field",
        artifacts: { search: null, extractions: null, landscape: null },
      },
    });
  }, { times: 1 });

  const reconnect = page.waitForRequest((request) => request.url().endsWith("/events"));
  await page.reload();
  await reconnect;
  await expect(page).toHaveURL(reviewUrl);
  await page.getByRole("tab", { name: "Map" }).click();
  await expect(page.getByRole("heading", { name: "A field, organized by evidence." }))
    .toBeVisible();
});

test("old home page links open the saved review", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Research topic" }).fill(topic);
  await page.getByRole("button", { name: "Find papers" }).click();
  await expect(page).toHaveURL(reviewUrl);
  const searchId = new URL(page.url()).pathname.split("/").pop();

  await page.goto(`/?search=${searchId}`);
  await expect(page).toHaveURL(new RegExp(`/reviews/${searchId}$`));
  await expect(page.getByRole("heading", { name: "3 papers worth a closer look" })).toBeVisible();
});
