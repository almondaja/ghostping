import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const screenshots = join(process.cwd(), "screenshots");
mkdirSync(screenshots, { recursive: true });

function watchConsole(page: import("@playwright/test").Page, errors: string[]) {
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
}

test("main flow injects a fault and pauses", async ({ page }) => {
  const errors: string[] = [];
  watchConsole(page, errors);
  await page.goto("/");
  await expect(page.getByText("Simulation: no real servers are monitored")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Topology map" })).toBeVisible();
  await page.getByLabel("Fault type").selectOption("downtime");
  await page.locator("#fault-target").selectOption("db");
  await page.getByLabel("Duration (seconds)").fill("10");
  await page.getByRole("button", { name: "Inject fault" }).click();
  await page.getByRole("button", { name: "20×", exact: true }).click();
  await expect(page.getByText("Database is down", { exact: false }).first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Domino Database mission runs to a scored completion", async ({ page }) => {
  const errors: string[] = [];
  watchConsole(page, errors);
  await page.goto("/");
  await page.getByRole("button", { name: /Domino Database/ }).click();
  await page.getByRole("button", { name: "20×", exact: true }).click();
  await expect(page.getByTestId("mission-status")).toContainText("complete", { timeout: 15_000 });
  await expect(page.getByText(/Score \d+/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("captures responsive screenshots", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Topology map" })).toBeVisible();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 1000 });
    if (width === 768) await page.getByRole("button", { name: "metrics", exact: true }).click();

    await page.screenshot({ path: join(screenshots, `ghostping-${width}.png`), fullPage: true });
  }
});


