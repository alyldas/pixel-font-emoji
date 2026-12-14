import { defineConfig } from "vite";

import { renderPage } from "./src/build/page.js";

export default defineConfig({
  build: { rolldownOptions: { input: ["index.html", "en/index.html"] } },
  plugins: [
    {
      name: "pixel-font-page",
      transformIndexHtml: { order: "pre", handler: renderPage },
    },
  ],
});
