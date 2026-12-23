export function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function change(label, emoji) {
  if (!emoji.length) {
    return "";
  }
  return `<div>${label} <span>${emoji.map(escapeHtml).join(" ")}</span></div>`;
}

// Привязка к исходному тексту исключает показ устаревшего перевода при правке заметки.
const notesEn = new Map([
  [
    "🤪 — добавлены зубы и исправлен рисунок языка.",
    "🤪 — Added teeth and fixed the tongue.",
  ],
  [
    "😉 — исправлен контур лица.",
    "😉 — Fixed the outline of the face.",
  ],
  [
    "👀 — исправлено положение зрачков по вертикали.",
    "👀 — Fixed the vertical position of the pupils.",
  ],
  [
    "😈 — изменены цвет и выражение лица.",
    "😈 — Updated the color and facial expression.",
  ],
  [
    "😭 — изменена форма рта.",
    "😭 — Changed the shape of the mouth.",
  ],
  [
    "🤩 — изменены звёзды и улыбка, добавлен язык.",
    "🤩 — Updated the stars and smile, and added a tongue.",
  ],
  [
    "😥 — брови опущены на один пиксель.",
    "😥 — Lowered the eyebrows by one pixel.",
  ],
  [
    "🤡 — возвращён румянец на обеих щеках.",
    "🤡 — Restored the blush on both cheeks.",
  ],
  [
    "😥 — изменены брови, глаза и форма рта. Выражение лица стало грустнее.",
    "😥 — Updated the eyebrows and eyes and reshaped the mouth for a sadder expression.",
  ],
  [
    "🤡 — добавлен красный нос, изменены очки и улыбка, убран румянец.",
    "🤡 — Added a red nose, updated the glasses and smile, and removed the blush.",
  ],
  [
    "Рисунок уточнён по замечанию автора.",
    "The artwork was revised based on the artist’s feedback.",
  ],
  [
    "Для нового рисунка сохранён прозрачный фон.",
    "The new artwork retains its transparent background.",
  ],
  ["Рисунки сверены с холстом 1k.", "The artwork was checked against the 1k canvas."],
  [
    "Убраны полосы между оттенками, контуры стали чётче.",
    "Removed seams between shades and sharpened outlines.",
  ],
  ["Новые выражения собраны с холста 1k.", "The new expressions came from the 1k canvas."],
  ["Для каждого эмодзи оставлен один вариант.", "Kept one design per emoji."],
  ["Исправлены соответствия рисунков символам Unicode.", "Corrected the Unicode mappings."],
]);

function renderNote(note, english) {
  if (english && !notesEn.has(note)) {
    return `<div lang="ru">${escapeHtml(note)}</div>`;
  }
  return `<div>${escapeHtml(english ? notesEn.get(note) : note)}</div>`;
}

export function renderRelease(release, lang = "ru") {
  const { version, date, added, updated, removed, notes } = release;
  const english = lang === "en";
  const changes = [
    change(english ? "Added" : added.length === 1 ? "Добавлен" : "Добавлены", added),
    change(english ? "Updated" : updated.length === 1 ? "Обновлён" : "Обновлены", updated),
    change(english ? "Removed" : removed.length === 1 ? "Удалён" : "Удалены", removed),
    ...notes.map((note) => renderNote(note, english)),
  ].join("");
  const dateText = new Date(date).toLocaleDateString(english ? "en-GB" : "ru-RU", {
    timeZone: "UTC",
  });
  return `<li>
    <b>v${escapeHtml(version)}</b>
    <time datetime="${escapeHtml(date)}">${dateText}</time>
    <div>${changes || (english ? "Font updated." : "Обновлён шрифт.")}</div>
  </li>`;
}
