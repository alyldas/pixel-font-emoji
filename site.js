"use strict";

const viewer = document.querySelector(".viewer");
const preview = document.querySelector("#large");
const unicode = document.querySelector("#unicode");
const next = document.querySelector("#next");
const tiles = document.querySelector("#tiles");
const slider = document.querySelector("#size");
const output = document.querySelector("output");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let selected = glyphs.indexOf(preview.textContent);

function codePoints(emoji) {
  return Array.from(emoji, (char) => "U+" + char.codePointAt(0).toString(16).toUpperCase()).join(
    " ",
  );
}

function createTile(emoji, index) {
  const button = document.createElement("button");
  const icon = document.createElement("span");
  icon.textContent = emoji;
  button.append(icon);
  button.title = codePoints(emoji);
  button.setAttribute("aria-pressed", index === selected);
  button.addEventListener("click", () => {
    select(index);
    viewer.scrollIntoView({
      block: "center",
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
    next.focus({ preventScroll: true });
  });
  return button;
}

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

function updateSize() {
  const size = slider.valueAsNumber;
  const progress = (size - slider.min) / (slider.max - slider.min);
  slider.style.setProperty("--progress", progress * 100 + "%");
  tiles.style.setProperty("--size", size + "px");
  output.value = size + " px";
}

// Искры разлетаются от центра рисунка и удаляются после вспышки.
function scatterPixels(duration) {
  const colors = ["#ffcc39", "#a28bff", "#fff", "#63edce"];
  const radius = preview.offsetWidth / 2;
  const count = 16;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.background = colors[i % colors.length];
    preview.parentElement.append(spark);
    const angle = (i * 360) / count + Math.random() * 12;
    const distance = radius * (1.25 + Math.random() * 0.45);
    const burst = spark.animate(
      [
        { transform: `rotate(${angle}deg) translateX(${radius * 0.6}px) scale(1.4)` },
        { transform: `rotate(${angle}deg) translateX(${distance}px) scale(0)` },
      ],
      { duration, easing: "ease-out" },
    );
    burst.onfinish = () => spark.remove();
  }
}

function showPreview(direction = 0) {
  viewer.classList.remove("waiting");
  if (reducedMotion.matches) {
    return;
  }
  // При быстром перелистывании сразу переходим к последнему выбранному эмодзи.
  preview.getAnimations().forEach((animation) => animation.cancel());
  const start = direction
    ? `translateX(${direction * 36}%) scale(.55) rotate(${direction * 16}deg)`
    : "scale(.35) rotate(-14deg)";
  preview.animate(
    [
      { transform: start, opacity: 0.35 },
      { transform: "scale(1.06)", opacity: 1, offset: 0.56 },
      { transform: "scale(.96)", offset: 0.79 },
      { transform: "scale(1)" },
    ],
    { duration: direction ? 380 : 320, easing: "ease-out" },
  );
  scatterPixels(direction ? 460 : 380);
}

// Наблюдатель перестаёт следить за каждым элементом после первого появления.
function onVisible(elements, show) {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
      if (!visible.length) {
        return;
      }
      for (const element of visible) {
        observer.unobserve(element);
      }
      show(visible);
    },
    { threshold: 0.12 },
  );

  for (const element of elements) {
    element.classList.add("waiting");
    observer.observe(element);
  }
}

function reveal(element, delay) {
  element.style.animationDelay = delay + "ms";
  element.classList.replace("waiting", "reveal");
}

function startAnimations(fontReady) {
  const started = performance.now();
  const stagger = 60;
  let galleryAt = 0;
  let historyAt = 0;

  // При прокрутке сразу к галерее не ждём завершения заставки.
  onVisible([viewer], async () => {
    await fontReady;
    setTimeout(
      () => {
        if (viewer.classList.contains("waiting")) {
          showPreview();
        }
      },
      Math.max(0, started + 300 - performance.now()),
    );
  });

  onVisible([document.querySelector(".bar")], ([bar]) => {
    const now = performance.now();
    const delay = window.scrollY < 40 ? Math.max(0, started + 540 - now) : 0;
    galleryAt = now + delay + stagger;
    reveal(bar, delay);
  });

  onVisible(tiles.children, async (icons) => {
    await fontReady;
    const delay = Math.max(0, galleryAt - performance.now());
    const step = Math.min(10, 240 / icons.length);
    icons.forEach((icon, index) => reveal(icon, delay + index * step));
  });

  // При быстрой прокрутке продолжаем очередь с последней видимой версии.
  onVisible(document.querySelectorAll("#history h2, #history li, footer"), (entries) => {
    const now = performance.now();
    historyAt = Math.max(now, historyAt);
    for (const entry of entries) {
      reveal(entry, historyAt - now);
      historyAt += stagger;
    }
  });
}

function init() {
  for (const count of document.querySelectorAll("[data-count]")) {
    count.textContent = glyphs.length;
  }
  document.querySelector("#version").textContent = document.querySelector("#history b").textContent;
  tiles.append(...glyphs.map(createTile));
  unicode.textContent = tiles.children[selected].title;
  updateSize();
  slider.addEventListener("input", updateSize);
  document.querySelector("#prev").addEventListener("click", () => select(selected - 1));
  next.addEventListener("click", () => select(selected + 1));
  preview.addEventListener("click", () => {
    // Ненулевое смещение исключает повтор текущего эмодзи.
    select(selected + 1 + Math.floor(Math.random() * (glyphs.length - 1)));
  });

  // При ошибке загрузки оставляем системный эмодзи.
  const fontReady = document.fonts
    .load("50px PixelPlaceEmoji", preview.textContent)
    .catch(() => []);
  if (reducedMotion.matches || !window.IntersectionObserver) {
    fontReady.then(() => viewer.classList.remove("waiting"));
    return;
  }
  startAnimations(fontReady);
}

init();
