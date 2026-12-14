const viewer = document.querySelector(".viewer");
const preview = document.querySelector("#large");
const tiles = document.querySelector("#tiles");
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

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

export function showPreview(direction = 0) {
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

export function startAnimations(fontReady) {
  const started = performance.now();
  const stagger = 60;
  let galleryAt = 0;
  let nextRevealAt = 0;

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

  // При быстрой прокрутке продолжаем очередь с последней видимой строки.
  const rows = document.querySelectorAll("#history h2, #history li, #credits h2, .credit, footer");
  onVisible(rows, (entries) => {
    const now = performance.now();
    nextRevealAt = Math.max(now, nextRevealAt);
    for (const entry of entries) {
      reveal(entry, nextRevealAt - now);
      nextRevealAt += stagger;
    }
  });
}
