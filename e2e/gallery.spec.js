import { test, expect } from "@playwright/test";

test("Просмотр с клавиатуры не сбивает позицию галереи", async ({ page }) => {
  await page.goto("/");
  const tile = page.locator("#tiles button").last();
  await tile.scrollIntoViewIfNeeded();
  const top = await page.evaluate(() => scrollY);
  await tile.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const selected = await tile.textContent();
  await expect(page.locator("#glyph")).toHaveText(selected);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#glyph")).not.toHaveText(selected);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(tile).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(top);
});

test("Поиск и постоянная ссылка работают в обеих версиях", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.locator("#search").fill("кот");
  await page.locator("#tiles button:visible").filter({ hasText: "😻" }).click();
  await expect(page).toHaveURL(/#emoji-1f63b$/);
  await page.locator('[data-copy="#glyph"]').click();
  await expect(page.locator("dialog .feedback")).toHaveText("Скопировано!");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("😻");
  await page.locator('[data-copy="link"]').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  await page.locator("#close").click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.locator("#search").fill("неттакогосимвола");
  await expect(page.locator("#empty")).toBeVisible();
  await page.goto("/en/#emoji-1f63b");
  await expect(page.getByRole("dialog")).toHaveAccessibleName(/cat/i);
  await page.locator("#close").click();
  await page.locator("#search").fill("U+1F60E");
  await expect(page.locator("#tiles button:visible")).toHaveText("😎");
});

for (const [path, query, glyph] of [
  ["/", "Армения", "🇦🇲"],
  ["/en/", "Armenia", "🇦🇲"],
  ["/", "клавиши 10", "🔟"],
  ["/en/", "keycap 10", "🔟"],
]) {
  test(`Поиск по названию «${query}» на странице ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator("#search").fill(query);
    await expect(page.locator("#tiles button:visible")).toHaveText(glyph);
  });
}

test("При сбое JS видны карточка, галерея и ссылки на файлы", async ({ page }) => {
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".viewer")).toHaveCSS("opacity", "1");
  await expect(page.locator("#large")).toBeVisible();
  await expect(page.locator(".formats a")).toHaveCount(4);
  await expect(page.locator("#search")).toBeHidden();
  await expect(page.locator("#tiles button").first()).toBeVisible();
});

test("Если WOFF2 недоступен, подключается WOFF", async ({ page }) => {
  await page.route("**/font.woff2*", (route) => route.abort());
  const fallback = page.waitForResponse((response) => response.url().includes("/font.woff?"));
  await page.goto("/");
  expect((await fallback).ok()).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#font-warning")).toBeHidden();
  expect(await page.evaluate(() => document.fonts.check("50px PixelPlaceEmoji", "😎"))).toBe(true);
});

test("При ошибке обоих форматов показано предупреждение", async ({ page }) => {
  await page.route("**/font.woff*", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("#font-warning")).toBeVisible();
  await expect(page.locator("#large")).toBeVisible();
});

test("На узком экране помещаются обе локализации и диалог", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/en/"]) {
    await page.goto(path);
    await page.locator("#size").press("End");
    await page.locator("summary").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.locator("#tiles button").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(
      await page.locator("dialog").evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
  }
});

test("Свайп меняет ссылку, а Назад закрывает всю серию", async ({ page }) => {
  await page.goto("/#gallery");
  await page.locator("#tiles button").first().click();
  const first = page.url();
  await expect(page.getByRole("dialog")).toBeVisible();
  const stage = page.locator("dialog .stage");
  const box = await stage.boundingBox();
  const session = await page.context().newCDPSession(page);
  const touch = (type, x) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: box.y + box.height / 2 }] : [],
    });
  await touch("touchStart", 245);
  await touch("touchMove", 165);
  await touch("touchEnd");
  await expect(page).not.toHaveURL(first);
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/#gallery$/);
});

test("CSS и ссылки на файлы копируются без привязки к версии", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/");
  await page.locator("summary").click();
  await page.locator('[data-copy="#snippet"]').click();
  await expect(page.locator("#usage .feedback")).toHaveText("Copied!");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("@font-face");
  await page.locator(".links button").first().click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("https://pixelfont.ru/font.woff2");
});

test("Инструкция, история и благодарности появляются при прокрутке", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const heading = page.locator("#usage h2");
  const edge = await heading.evaluate(
    (node) => node.getBoundingClientRect().top + scrollY - innerHeight,
  );
  // Первые пиксели заголовка ещё не читаются.
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), edge + 12);
  await expect(page.locator("#tiles button").last()).toHaveCSS("opacity", "1");
  await expect(heading).toHaveCSS("opacity", "0");
  await heading.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(heading).toHaveCSS("animation-name", "rise");
  const duration = await heading.evaluate((el) => getComputedStyle(el).animationDuration);
  for (const selector of ["#usage > p", "#history li", "#credits .credit", "footer"]) {
    const row = page.locator(selector).first();
    await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(row).toHaveCSS("animation-name", "rise");
    await expect(row).toHaveCSS("animation-duration", duration);
  }
});

test("Якоря учитывают настройку уменьшения движения", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  await page.locator('a[href="#usage"]').click();
  await expect(page.locator("#usage h2")).toBeInViewport();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await page.locator("footer a").last().click();
  await expect(page.locator("header")).toBeInViewport();
});

test("Единственный результат поиска не перелистывается сам в себя", async ({ page }) => {
  await page.goto("/");
  await page.locator("#search").fill("😎");
  await page.locator("#tiles button:visible").click();
  await expect(page.locator("#previous")).toBeDisabled();
  await expect(page.locator("#following")).toBeDisabled();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#glyph")).toHaveText("😎");
  await page.locator("#close").click();
  await page.locator("#search").clear();
  await page.locator("#tiles button").first().click();
  await expect(page.locator("#following")).toBeEnabled();
});

test("Частые касания переключают эмодзи без увеличения страницы", async ({ page }) => {
  await page.goto("/");
  await page.locator("#tiles button").first().tap();
  const next = page.locator("#following");
  await expect(next).toHaveCSS("touch-action", "manipulation");
  await expect(page.locator("dialog")).toHaveCSS("opacity", "1");
  const box = await next.boundingBox();
  const scale = await page.evaluate(() => visualViewport.scale);
  for (let i = 0; i < 3; i++) {
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  }
  const fourth = await page.locator("#tiles button").nth(3).textContent();
  await expect(page.locator("#glyph")).toHaveText(fourth);
  expect(await page.evaluate(() => visualViewport.scale)).toBe(scale);
});
