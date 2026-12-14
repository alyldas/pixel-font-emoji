import { reducedMotion, showPreview } from "./animations.js";

const viewer = document.querySelector(".viewer");
const preview = document.querySelector("#large");
const unicode = document.querySelector("#unicode");
const next = document.querySelector("#next");
const tiles = document.querySelector("#tiles");
const slider = document.querySelector("#size");
const output = document.querySelector("output");
const glyphs = Array.from(tiles.children, (tile) => tile.textContent);
let selected = glyphs.indexOf(preview.textContent);

function select(position) {
  const direction = Math.sign(position - selected);
  tiles.children[selected].setAttribute("aria-pressed", false);
  selected = (position + glyphs.length) % glyphs.length;
  const tile = tiles.children[selected];
  tile.setAttribute("aria-pressed", true);
  preview.textContent = glyphs[selected];
  unicode.textContent = tile.title;
  showPreview(direction);
}

function selectNext() {
  select(selected + 1);
}

function updateSize() {
  const size = slider.valueAsNumber;
  const progress = (size - slider.min) / (slider.max - slider.min);
  slider.style.setProperty("--progress", progress * 100 + "%");
  tiles.style.setProperty("--size", size + "px");
  output.value = size + " px";
}

export function initGallery() {
  unicode.textContent = tiles.children[selected].title;
  tiles.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) {
      return;
    }
    select(Number(button.dataset.index));
    viewer.scrollIntoView({
      block: "center",
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
    next.focus({ preventScroll: true });
  });
  updateSize();
  slider.addEventListener("input", updateSize);
  document.querySelector("#prev").addEventListener("click", () => select(selected - 1));
  next.addEventListener("click", selectNext);
  preview.addEventListener("click", selectNext);
}
