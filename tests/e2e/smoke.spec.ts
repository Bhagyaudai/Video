import { test, expect } from "@playwright/test";

test("landing page renders brand hero", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AI Music Video Studio" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Start creating|Create your first video/i })).toBeVisible();
});

test("login page is reachable", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText(/Sign in to continue creating|Create your studio/i)).toBeVisible();
});

test("health endpoint responds", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.status).toMatch(/healthy|degraded/);
});
