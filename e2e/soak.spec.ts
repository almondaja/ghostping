import { expect, test, type Page } from "@playwright/test";

async function waitForTick(page: Page, tick: number, timeout: number) {
  await page.waitForFunction((expected) => {
    const element = document.querySelector<HTMLElement>('[data-testid="simulation-tick"]');
    return Number(element?.dataset.tick ?? 0) >= expected;
  }, tick, { timeout });
}

test("ten simulated minutes keep replay and heap usage bounded", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await expect(page.getByTestId("simulation-tick")).toBeVisible();
  await page.getByRole("button", { name: "20×", exact: true }).click();
  await waitForTick(page, 360, 45_000);

  const client = await page.context().newCDPSession(page);
  await client.send("HeapProfiler.enable");
  const heapUsage = async () => {
    await client.send("HeapProfiler.collectGarbage");
    const { usedSize } = await client.send("Runtime.getHeapUsage");
    return usedSize;
  };
  const before = await heapUsage();
  await waitForTick(page, 600, 30_000);
  const after = await heapUsage();
  const replayMaximum = await page.locator("#incident-replay").getAttribute("max");

  console.log(`GhostPing soak heap: before=${before} bytes, after=${after} bytes, replayMax=${replayMaximum}`);
  expect(Number(replayMaximum)).toBeLessThanOrEqual(299);
  expect(after).toBeLessThan(before * 1.5 + 8_000_000);
});
