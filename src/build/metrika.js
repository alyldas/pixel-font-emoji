// В обычной локальной сборке нет ни загрузчика, ни пикселя для браузеров без JS.
export function renderMetrika(id, origin, formats) {
  if (!id) {
    return "";
  }
  if (!/^[1-9]\d*$/.test(id)) {
    throw new Error("Некорректный номер счётчика Яндекс Метрики");
  }

  return `<script>
    (() => {
      if (location.origin !== ${JSON.stringify(new URL(origin).origin)}) {
        return;
      }

      const src = "https://mc.yandex.ru/metrika/tag.js?id=${id}";
      if (document.querySelector('script[src="' + src + '"]')) {
        return;
      }
      const ym = window.ym ||= function () {
        (ym.a ||= []).push(arguments);
      };
      ym.l = Date.now();
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      document.head.append(script);

      ym(${id}, "init", {
        ssr: true,
        webvisor: true,
        clickmap: true,
        ecommerce: "dataLayer",
        referrer: document.referrer,
        url: location.href,
        accurateTrackBounce: true,
        trackLinks: true,
        trackHash: false,
      });
      ym(${id}, "addFileExtension", ${JSON.stringify(formats)});
    })();
  </script>
  <noscript><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute;left:-9999px" alt="" /></noscript>`;
}
