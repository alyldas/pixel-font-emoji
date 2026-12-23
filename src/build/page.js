import { readFileSync, statSync } from "node:fs";

import { escapeHtml, renderRelease } from "../history.js";
import { ru, en } from "./copy.js";
import { renderMetrika } from "./metrika.js";

const read = (path) => readFileSync(path, "utf8");
const origin = "https://" + read("public/CNAME").trim() + "/";
const formats = ["woff2", "woff", "otf", "ttf"];

function fontFiles(sizes, version) {
  return formats.map((format) => {
    const path = "/font." + format;
    const bytes = statSync("public" + path).size;
    if (sizes[format] !== bytes) {
      throw new Error(`Размер ${path} не совпадает с emoji.json`);
    }
    return {
      format,
      web: format.startsWith("woff"),
      path,
      name: format.toUpperCase(),
      url: new URL(path, origin).href,
      preview: path + "?v=" + encodeURIComponent(version),
      bytes,
    };
  });
}

function download(file, text) {
  const size = Math.round(file.bytes / 1024) + " " + text.kb;
  const purpose = file.web ? text.forWeb : text.forDesktop;
  return `<a href="${file.path}" download aria-label="${text.download} ${file.name} ${purpose}, ${size}">
    <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 1v13m-5-5 5 5 5-5M3 14v5h16v-5"/></svg>
    <span>${file.name}<small>${size}</small></span>
  </a>`;
}

function gallery(emoji, lang, preview) {
  const source = import.meta.resolve(`cldr-annotations-full/annotations/${lang}/annotations.json`);
  const { annotations } = JSON.parse(read(new URL(source))).annotations;
  // В CLDR названия флагов и клавиши 10 хранятся отдельно от основных аннотаций.
  const derivedSource = import.meta.resolve(
    `cldr-annotations-derived-full/annotationsDerived/${lang}/annotations.json`,
  );
  const derived = JSON.parse(read(new URL(derivedSource))).annotationsDerived.annotations;
  return emoji
    .map((glyph) => {
      const code = Array.from(
        glyph,
        (c) => "U+" + c.codePointAt(0).toString(16).toUpperCase(),
      ).join(" ");
      const key = glyph.replaceAll("\uFE0F", "");
      const entry = annotations[key] ?? derived[key];
      const name = escapeHtml(entry?.tts?.[0] ?? code);
      const keywords = escapeHtml(entry?.default?.join(" ") ?? "");
      return `<button data-code="${code}" data-keywords="${keywords}" aria-label="${name}" title="${name} · ${code}" aria-haspopup="dialog" aria-pressed="${glyph === preview}"><span>${escapeHtml(glyph)}</span></button>`;
    })
    .join("");
}

function metadata(files, url, lang, description, release) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: "Pixel Font Emoji",
    url,
    image: origin + "share.png",
    license: origin + "OFL.txt",
    description,
    version: release.version,
    dateModified: release.date,
    inLanguage: lang,
    encoding: files.map((file) => ({
      "@type": "MediaObject",
      contentUrl: file.url,
      encodingFormat: "font/" + file.format,
      contentSize: file.bytes + " B",
    })),
  };
  return JSON.stringify(schema).replaceAll("<", "\\u003c");
}

export function renderPage(html, context) {
  const english = context.path.startsWith("/en/");
  const lang = english ? "en" : "ru";
  const text = english ? en : ru;
  const template = english ? read("index.html") : html;
  const url = english ? origin + "en/" : origin;
  const { emoji, sizes } = JSON.parse(read("src/data/emoji.json"));
  const history = JSON.parse(read("src/data/changelog.json"));
  const { version } = history[0];
  const files = fontFiles(sizes, version);
  const preview = emoji.includes("😎") ? "😎" : emoji[0];
  const description = text.description(emoji.length);

  const values = {
    ...text,
    origin,
    lang,
    url,
    description,
    otherLang: english ? "ru" : "en",
    language: english ? "RU" : "EN",
    alternate: english ? "/" : "/en/",
    locale: english ? "en_US" : "ru_RU",
    story: text.story(emoji.length),
    schema: metadata(files, url, lang, description, history[0]),
    metrika: renderMetrika(process.env.YANDEX_METRIKA_ID, origin, formats),
    count: emoji.length,
    version: escapeHtml(version),
    preview: escapeHtml(preview),
    preload: files[0].preview,
    fontSources: files
      .filter((file) => file.web)
      .map((file) => `url("${file.preview}") format("${file.format}")`)
      .join(", "),
    downloads: files.map((file) => download(file, text)).join(""),
    links: files
      .map(
        (file) =>
          `<button data-copy="${file.url}" aria-label="${text.copyLink} ${file.name}">${file.name}</button>`,
      )
      .join(""),
    snippet: `@font-face {
  font-family: PixelPlaceEmoji;
  src: url("/fonts/font.woff2") format("woff2");
  font-display: swap;
}

.emoji {
  font-family: PixelPlaceEmoji, sans-serif;
}`,
    tiles: gallery(emoji, lang, preview),
    history: history.map((release) => renderRelease(release, lang)).join(""),
  };
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) {
      throw new Error("Нет данных для " + key);
    }
    return values[key];
  });
}
