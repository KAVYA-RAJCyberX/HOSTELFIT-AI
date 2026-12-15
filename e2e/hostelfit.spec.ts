import { test, expect } from "@playwright/test";

test.describe("HostelFit AI End-to-End", () => {
  test("Demo Mode flow: landing -> dashboard -> AI assistant -> meals -> planner", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Healthy routines"
    );

    await page.getByRole("button", { name: /Try Interactive Demo/i }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByText(/Today's Routine Timeline/i)).toBeVisible();

    // Navigate to AI Assistant and test general question
    await page.goto("/assistant");
    const textarea = page.getByPlaceholder(/Ask anything/i);
    await textarea.fill("Explain Java OOP concepts.");
    await textarea.press("Enter");
    await expect(page.getByText("Explain Java OOP concepts.").first()).toBeVisible();

    // Verify Meals & Planner routes load cleanly
    await page.goto("/meals");
    await expect(page.getByText(/AI Meal Planner/i)).toBeVisible();

    await page.goto("/planner");
    await expect(page.getByText(/AI Schedule Generator/i)).toBeVisible();
  });

  test("Mobile bottom navigation renders 5 sections on small viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /Try Interactive Demo/i }).click();
    await page.waitForURL("**/dashboard");

    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByText("Home")).toBeVisible();
    await expect(mobileNav.getByText("Meals")).toBeVisible();
    await expect(mobileNav.getByText("Fitness")).toBeVisible();
    await expect(mobileNav.getByText("Planner")).toBeVisible();
    await expect(mobileNav.getByText("Profile")).toBeVisible();
  });
});
