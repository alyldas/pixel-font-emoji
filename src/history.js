const dates = new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC" });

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

export function renderRelease(release) {
  const { version, date, added, updated, removed, notes } = release;
  const changes = [
    change(added.length === 1 ? "Добавлен" : "Добавлены", added),
    change(updated.length === 1 ? "Обновлён" : "Обновлены", updated),
    change(removed.length === 1 ? "Удалён" : "Удалены", removed),
    ...notes.map((note) => `<div>${escapeHtml(note)}</div>`),
  ].join("");

  return `<li>
    <b>v${escapeHtml(version)}</b>
    <time datetime="${escapeHtml(date)}">${dates.format(new Date(date))}</time>
    <div>${changes || "Обновлён шрифт."}</div>
  </li>`;
}
