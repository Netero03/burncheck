export async function recordBurnCheckDemo(page, outputPath) {
  await page.goto("http://localhost:3000/");
  await page.getByRole("button", { name: "Enter details manually" }).waitFor({
    state: "visible",
  });

  const viewport = await page.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
  }));
  const even = (value) => Math.max(2, Math.floor(value / 2) * 2);
  const scale = Math.min(1, 1280 / viewport.width);
  let started = false;

  try {
    await page.screencast.start({
      path: outputPath,
      size: {
        width: even(viewport.width * scale),
        height: even(viewport.height * scale),
      },
    });
    started = true;
    await page.screencast.showActions();
    await page.screencast.showChapter("Review a workload");
    await page.getByRole("button", { name: "Enter details manually" }).click();
    await page.getByRole("spinbutton", { name: "Requests / Month" }).fill("40000");
    await page.waitForTimeout(700);

    await page.screencast.showChapter("Calculate estimated savings");
    await page.getByRole("button", { name: "Calculate monthly costs" }).click();
    await page.getByRole("heading", { name: "3. Cost breakdown" }).waitFor({
      state: "visible",
      timeout: 10000,
    });
    await page.waitForTimeout(1200);

    await page.screencast.showChapter("Review savings and model options");
    const comparison = page.getByRole("table", {
      name: /Top 3 model options/,
    });
    await comparison.scrollIntoViewIfNeeded();
    if ((await comparison.count()) !== 1) {
      throw new Error("Expected one model comparison table.");
    }
    await page.waitForTimeout(1500);
  } finally {
    if (started) await page.screencast.stop();
  }
}
