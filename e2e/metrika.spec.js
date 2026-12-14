import { expect, test } from "@playwright/test";

const id = process.env.YANDEX_METRIKA_ID;
const origin = "https://pixelfont.ru";

// Подменяем сайт локальной сборкой. Запросы к Яндексу не покидают браузер.
async function intercept(page) {
  const external = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) {
      const response = await page.request.get(url.pathname + url.search);
      return route.fulfill({ response });
    }
    if (url.hostname === "127.0.0.1") {
      return route.continue();
    }
    external.push(url.href);
    return route.abort();
  });
  return external;
}

test("Локальная версия не отправляет просмотры", async ({ page }) => {
  const external = await intercept(page);
  await page.goto("/");
  expect(external).toEqual([]);
  expect(await page.evaluate(() => typeof window.ym)).toBe("undefined");
});

for (const path of ["/", "/en/"]) {
  test(`Метрика на ${path} не мешает галерее и скачиванию при блокировке`, async ({ page }) => {
    const external = await intercept(page);
    await page.goto(origin + path);
    await page.locator("#tiles button").first().click();
    await page.locator("#following").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.locator("#close").click();
    await expect(page.getByRole("dialog")).toBeHidden();
    const download = page.waitForEvent("download");
    await page.locator('.formats a[href="/font.woff2"]').click();
    expect((await download).suggestedFilename()).toBe("font.woff2");
    expect(external).toEqual(id ? [`https://mc.yandex.ru/metrika/tag.js?id=${id}`] : []);
    const calls = await page.evaluate(() => window.ym?.a.map((args) => [...args]) ?? []);
    if (!id) {
      expect(calls).toEqual([]);
      return;
    }
    expect(calls).toEqual([
      [Number(id), "init", expect.objectContaining({ url: origin + path, trackHash: false })],
      [Number(id), "addFileExtension", ["woff2", "woff", "otf", "ttf"]],
    ]);
  });
}

test.describe("Без JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("Для просмотра используется только пиксель", async ({ page }) => {
    const external = await intercept(page);
    await page.goto(origin + "/");
    expect(external).toEqual(id ? [`https://mc.yandex.ru/watch/${id}`] : []);
  });
});
