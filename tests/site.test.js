import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { renderRelease } from "../src/history.js";

const html = readFileSync("dist/index.html", "utf8");
const { emoji, sizes } = JSON.parse(readFileSync("src/data/emoji.json"));
const history = JSON.parse(readFileSync("src/data/changelog.json"));
const origin = "https://pixelfont.ru/";

test("Галерея и история доступны без JavaScript", () => {
  assert.ok(emoji.length > 0);
  assert.equal(new Set(emoji).size, emoji.length);
  assert.ok(html.includes(`<sup aria-live="polite">${emoji.length}</sup>`));
  assert.ok(html.includes(`id="version">v${history[0].version}<`));
  const buttons = [...html.matchAll(/data-code="[^"]+"[^>]*><span>(.*?)<\/span>/g)];
  assert.deepEqual(
    buttons.map((match) => match[1]),
    emoji,
  );
  assert.deepEqual(
    [...html.matchAll(/<b>v(.*?)<\/b>/g)].map((match) => match[1]),
    history.map((entry) => entry.version),
  );
  assert.doesNotMatch(html, /{{\w+}}/);
});

test("Примечания к релизу вставлены как текст", () => {
  const release = renderRelease({ ...history[0], notes: ["<script>&"] });
  assert.match(release, /&lt;script&gt;&amp;/);
});

test("Большая кнопка обозначена как переход к следующему эмодзи", () => {
  const preview = html.match(/<button id="large"[^>]*>/)[0];
  assert.ok(preview.includes('title="Следующий эмодзи"'));
  assert.ok(preview.includes('aria-label="Следующий эмодзи"'));
});

test("Благодарности обоим игрокам видны между историей и подвалом без JavaScript", () => {
  const credits = html.match(/<section id="credits">([\s\S]*?)<\/section>/);
  assert.ok(credits.index > html.indexOf('<section id="history">'));
  assert.ok(credits.index < html.indexOf("<footer>"));
  const names = [...credits[1].matchAll(/<strong[^>]*>(.*?)<\/strong>/g)];
  assert.deepEqual(
    names.map((match) => match[1]),
    ["•🫪-🙂‍↕️Emo🫫Pixel-🫪•", "🐱"],
  );
});

test("Ссылки и метаданные соответствуют последнему релизу", () => {
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1],
  );
  assert.equal(schema.url, origin);
  assert.equal(schema.version, history[0].version);
  assert.equal(schema.dateModified, history[0].date);
  assert.ok(html.includes(`rel="canonical" href="${origin}"`));
  assert.equal(readFileSync("dist/CNAME", "utf8").trim(), new URL(origin).hostname);
  assert.ok(readFileSync("dist/sitemap.xml", "utf8").includes(`<loc>${origin}</loc>`));
  assert.ok(readFileSync("dist/robots.txt", "utf8").includes(origin + "sitemap.xml"));
  const signatures = { woff2: "wOF2", woff: "wOFF", otf: "OTTO", ttf: "\x00\x01\x00\x00" };
  for (const [format, signature] of Object.entries(signatures)) {
    const file = "font." + format;
    const bytes = readFileSync("dist/" + file);
    assert.equal(bytes.length, sizes[format]);
    assert.equal(bytes.toString("ascii", 0, 4), signature);
    assert.ok(html.includes(`href="/${file}" download`));
    const item = schema.encoding.find((item) => item.contentUrl === origin + file);
    assert.equal(item.contentSize, bytes.length + " B");
  }
});

test("Превью, иконки и манифест попали в сборку", () => {
  const manifest = JSON.parse(readFileSync("dist/site.webmanifest"));
  for (const icon of [
    ...manifest.icons,
    { src: "/apple-touch-icon.png", sizes: "180x180" },
    { src: "/share.png", sizes: "1200x630" },
  ]) {
    const bytes = readFileSync("dist" + icon.src);
    assert.equal(bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20), icon.sizes);
  }
  const ico = readFileSync("dist/favicon.ico");
  assert.deepEqual([ico[6], ico[22], ico[38]], [16, 32, 48]);
  assert.match(readFileSync("dist/logo.svg", "utf8"), /viewBox="0 0 16 16"/);
});

test("Языковые версии ссылаются друг на друга и содержат один и тот же релиз", () => {
  const sitemap = readFileSync("dist/sitemap.xml", "utf8");
  const english = readFileSync("dist/en/index.html", "utf8");
  for (const [lang, page, url] of [
    ["ru", html, origin],
    ["en", english, origin + "en/"],
  ]) {
    assert.ok(page.includes(`<html lang="${lang}">`));
    assert.ok(page.includes(`rel="canonical" href="${url}"`));
    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
    assert.ok(page.includes(`hreflang="ru" href="${origin}"`));
    assert.ok(page.includes(`hreflang="en" href="${origin}en/"`));
    assert.ok(page.includes(`href="/font.woff2?v=${history[0].version}"`));
    assert.ok(page.includes(`/font.woff?v=${history[0].version}`));
    assert.equal(page.match(/data-code="/g).length, emoji.length);
    assert.ok(page.includes('href="/OFL.txt"'));
    assert.doesNotMatch(page, /{{\w+}}/);
  }
  assert.ok(english.includes("Release history"));
  assert.ok(english.includes("The new expressions came from the 1k canvas."));
  assert.match(
    readFileSync("dist/OFL.txt", "utf8"),
    /Copyright 2026 The Pixel Font Emoji Project Contributors/,
  );
});

test("Будущие примечания без перевода сохраняют язык оригинала", () => {
  const row = renderRelease({ ...history[0], notes: ["Новый <текст>"] }, "en");
  assert.ok(row.includes('<div lang="ru">Новый &lt;текст&gt;</div>'));
});
