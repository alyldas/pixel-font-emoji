import { startAnimations } from "./animations.js";
import { initGallery } from "./gallery.js";

const viewer = document.querySelector(".viewer");
const tiles = document.getElementById("tiles");
const preview = document.getElementById("large");

async function loadFont() {
  const warning = document.getElementById("font-warning");
  const modalWarning = document.createElement("p");
  modalWarning.textContent = warning.textContent;
  modalWarning.hidden = true;
  document.querySelector("dialog").append(modalWarning);

  // При долгом ответе сервера не держим всю галерею скрытой.
  const loading = document.fonts
    .load("50px PixelPlaceEmoji", preview.textContent)
    .then((faces) => faces.length > 0)
    .catch(() => false);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), 3500));
  if (!(await Promise.race([loading, timeout]))) {
    warning.hidden = modalWarning.hidden = false;
    loading.then((ready) => {
      warning.hidden = modalWarning.hidden = ready;
    });
  }
}

initGallery(tiles, preview);
startAnimations(viewer, preview, tiles, loadFont());
document.documentElement.classList.add("ready");

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) {
    return;
  }
  const feedback = button.closest("#usage, dialog").querySelector(".feedback");
  const source = button.dataset.copy;
  let value = source;
  if (source.startsWith("#")) {
    value = document.querySelector(source).textContent;
  } else if (source === "link") {
    value = location.href;
  }
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = button.closest(".links")
      ? button.textContent + " · " + document.body.dataset.success
      : document.body.dataset.success;
  } catch {
    feedback.textContent = document.body.dataset.error + " " + value;
  }
});
