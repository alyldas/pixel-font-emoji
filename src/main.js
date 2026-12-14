import { reducedMotion, startAnimations } from "./animations.js";
import { initGallery } from "./gallery.js";

initGallery();

// При ошибке загрузки оставляем системный эмодзи.
const preview = document.querySelector("#large");
const fontReady = document.fonts.load("50px PixelPlaceEmoji", preview.textContent).catch(() => []);
if (reducedMotion.matches || !window.IntersectionObserver) {
  fontReady.then(() => document.querySelector(".viewer").classList.remove("waiting"));
} else {
  startAnimations(fontReady);
}
document.documentElement.classList.add("ready");
