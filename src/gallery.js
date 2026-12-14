import { showPreview } from "./animations.js";

function normalize(value) {
  return value.toLowerCase().replaceAll("ё", "е").replaceAll("\uFE0F", "").trim();
}

function fragment(tile) {
  return "#emoji-" + tile.dataset.code.toLowerCase().replaceAll("u+", "").replaceAll(" ", "-");
}

export function initGallery(tiles, preview) {
  const byId = (id) => document.getElementById(id);
  const buttons = Array.from(tiles.children);
  const dialog = document.querySelector("dialog");
  const glyph = byId("glyph");
  const search = byId("search");
  const slider = byId("size");
  const previous = byId("previous");
  const following = byId("following");
  const keywords = buttons.map((tile) =>
    normalize(
      [
        tile.textContent,
        tile.ariaLabel,
        tile.dataset.keywords,
        tile.dataset.code,
        fragment(tile),
      ].join(" "),
    ),
  );
  let matches = buttons;
  let selected = tiles.querySelector('[aria-pressed="true"]');

  function select(tile, direction = 0) {
    selected.setAttribute("aria-pressed", "false");
    selected = tile;
    selected.setAttribute("aria-pressed", "true");
    preview.textContent = tile.textContent;
    byId("unicode").textContent = tile.dataset.code;
    if (dialog.open) {
      glyph.textContent = tile.textContent;
      byId("emoji-name").textContent = tile.ariaLabel;
      byId("code").textContent = tile.dataset.code;
      dialog.querySelector(".feedback").textContent = "";
      showPreview(glyph, direction);
    } else if (direction) {
      showPreview(preview, direction);
    }
  }

  function step(direction) {
    const list = dialog.open ? matches : buttons;
    if (list.length < 2) {
      return;
    }
    const index = (list.indexOf(selected) + direction + list.length) % list.length;
    select(list[index], direction);
    if (dialog.open) {
      history.replaceState(history.state, "", fragment(selected));
    }
  }

  function filter() {
    const words = normalize(search.value).split(/\s+/);
    matches = buttons.filter((tile, index) => {
      tile.hidden = !words.every((word) => keywords[index].includes(word));
      return !tile.hidden;
    });
    document.querySelector("#gallery sup").textContent = matches.length;
    byId("empty").hidden = matches.length !== 0;
    const disableArrows = matches.length < 2;
    previous.disabled = disableArrows;
    following.disabled = disableArrows;
  }

  function updateSize() {
    const size = slider.valueAsNumber;
    const progress = (size - slider.min) / (slider.max - slider.min);
    slider.style.setProperty("--progress", progress * 100 + "%");
    tiles.style.setProperty("--size", size + "px");
    document.querySelector("output").value = size + " px";
  }

  // Одна запись в истории на весь просмотр. Назад возвращает к исходной плитке.
  function syncDialog() {
    const tile = buttons.find((button) => fragment(button) === location.hash.toLowerCase());
    if (!tile) {
      dialog.close();
      return;
    }
    if (tile.hidden) {
      search.value = "";
      filter();
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    select(tile);
  }

  function close() {
    if (history.state?.gallery) {
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      dialog.close();
    }
  }

  select(selected);
  updateSize();
  filter();
  syncDialog();
  search.addEventListener("input", filter);
  slider.addEventListener("input", updateSize);
  tiles.addEventListener("click", (event) => {
    const tile = event.target.closest("button");
    if (tile) {
      history.pushState({ gallery: true }, "", fragment(tile));
      syncDialog();
    }
  });
  window.addEventListener("hashchange", syncDialog);
  byId("close").addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      close();
    }
  });
  for (const button of [preview, byId("next"), following]) {
    button.addEventListener("click", () => step(1));
  }
  for (const button of [byId("prev"), previous]) {
    button.addEventListener("click", () => step(-1));
  }
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  let start;
  const stage = dialog.querySelector(".stage");
  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) {
      return;
    }
    start = event.clientX;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointerup", (event) => {
    if (!stage.hasPointerCapture(event.pointerId)) {
      return;
    }
    const distance = event.clientX - start;
    if (Math.abs(distance) > 40) {
      step(distance < 0 ? 1 : -1);
    }
  });
}
