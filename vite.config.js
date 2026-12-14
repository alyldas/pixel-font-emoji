import { readFileSync, statSync } from "node:fs";
import { defineConfig } from "vite";

import { escapeHtml, renderRelease } from "./src/history.js";

const formats = ["woff2", "woff", "otf", "ttf"];

function download(format, bytes) {
  const url = `/font.${format}`;
  if (statSync("public" + url).size !== bytes) {
    throw new Error(`Размер ${url} не совпадает с emoji.json`);
  }
  const name = format.toUpperCase();
  const size = Math.round(bytes / 1024) + " КБ";
  const purpose = format.startsWith("woff") ? "для сайта" : "для установки";
  return `<a href="${url}" download aria-label="Скачать ${name} ${purpose}, ${size}">
    <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 1v13m-5-5 5 5 5-5M3 14v5h16v-5"/></svg>
    <span>${name}<small>${size}</small></span>
  </a>`;
}

function tile(emoji, index, preview) {
  const code = Array.from(
    emoji,
    (char) => "U+" + char.codePointAt(0).toString(16).toUpperCase(),
  ).join(" ");
  return `<button data-index="${index}" aria-pressed="${emoji === preview}" title="${code}"><span>${escapeHtml(emoji)}</span></button>`;
}

// Содержимое страницы доступно поисковикам и без клиентского JavaScript.
function renderPage(html) {
  const { emoji, sizes } = JSON.parse(readFileSync("src/data/emoji.json", "utf8"));
  const history = JSON.parse(readFileSync("src/data/changelog.json", "utf8"));
  const { version, date } = history[0];
  const preview = emoji.includes("😎") ? "😎" : emoji[0];
  const description = `Скачайте Pixel Font Emoji в WOFF2, WOFF, OTF или TTF. В галерее — ${emoji.length} пиксельных эмодзи с холстов PixelPlace. Посмотрите смайлики в разных размерах и историю версий.`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: "Pixel Font Emoji",
    url: "https://pixelfont.ru/",
    image: "https://pixelfont.ru/share.png",
    description,
    version,
    dateModified: date,
    inLanguage: "ru",
    encoding: formats.map((format) => ({
      "@type": "MediaObject",
      contentUrl: `https://pixelfont.ru/font.${format}`,
      encodingFormat: "font/" + format,
      contentSize: sizes[format] + " B",
    })),
  };

  const values = {
    description,
    schema: JSON.stringify(schema).replaceAll("<", "\\u003c"),
    count: emoji.length,
    version: escapeHtml(version),
    preview: escapeHtml(preview),
    downloads: formats.map((format) => download(format, sizes[format])).join(""),
    tiles: emoji.map((glyph, index) => tile(glyph, index, preview)).join(""),
    history: history.map(renderRelease).join(""),
  };
  return html.replace(/{{(\w+)}}/g, (_, key) => values[key]);
}

export default defineConfig({
  plugins: [
    {
      name: "pixel-font-page",
      transformIndexHtml: { order: "pre", handler: renderPage },
    },
  ],
});
