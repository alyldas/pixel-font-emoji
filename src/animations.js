const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Искры разлетаются от центра рисунка и удаляются после вспышки.
function scatterPixels(preview, duration) {
  const stage = preview.parentElement;
  for (const spark of stage.querySelectorAll(".spark")) {
    spark.remove();
  }
  const colors = ["#ffcc39", "#a28bff", "#fff", "#63edce"];
  const radius = preview.offsetWidth / 2;
  const count = 16;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.background = colors[i % colors.length];
    stage.append(spark);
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

export function showPreview(preview, direction = 0) {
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
  scatterPixels(preview, direction ? 460 : 380);
}

// Наблюдатель перестаёт следить за каждым элементом после первого появления.
function onVisible(elements, show, options = { threshold: 0.12 }) {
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
    options,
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

// Заголовок должен успеть войти в экран до начала движения.
function revealRows(stagger) {
  const rows = document.querySelectorAll(
    "#usage > :not(.feedback), #history h2, #history li, #credits > *, footer",
  );
  let nextRevealAt = 0;
  onVisible(
    rows,
    (entries) => {
      const now = performance.now();
      nextRevealAt = Math.max(now, nextRevealAt);
      for (const entry of entries) {
        reveal(entry, nextRevealAt - now);
        nextRevealAt += stagger;
      }
    },
    { rootMargin: "0px 0px -40px" },
  );
}

export function startAnimations(viewer, preview, tiles, fontReady) {
  if (reducedMotion.matches || !window.IntersectionObserver) {
    return;
  }
  const started = performance.now();
  const stagger = 60;
  const galleryAt = window.scrollY < 40 ? started + 540 : started;

  // При прокрутке сразу к галерее не ждём завершения заставки.
  onVisible([viewer], async () => {
    await fontReady;
    setTimeout(() => {
      viewer.classList.remove("waiting");
      showPreview(preview);
    }, Math.max(0, started + 300 - performance.now()));
  });

  onVisible([document.querySelector(".bar")], ([bar]) => {
    reveal(bar, Math.max(0, galleryAt - performance.now()));
  });

  onVisible(tiles.children, async (icons) => {
    await fontReady;
    const delay = Math.max(0, galleryAt + stagger - performance.now());
    const step = Math.min(10, 240 / icons.length);
    icons.forEach((icon, index) => reveal(icon, delay + index * step));
  });

  revealRows(stagger);
}
