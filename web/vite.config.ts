import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function netlifyRedirects(apiOrigin: string, onNetlify: boolean): Plugin {
  return {
    name: "netlify-redirects",
    apply: "build",
    generateBundle() {
      if (!apiOrigin) {
        if (onNetlify) this.error("Не задана переменная API_ORIGIN (например https://api.example.kg)");
        return;
      }
      const origin = apiOrigin.replace(/\/$/, "");
      this.emitFile({
        type: "asset",
        fileName: "_redirects",
        source: `/api/*  ${origin}/api/:splat  200\n/*  /index.html  200\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), netlifyRedirects(env.API_ORIGIN ?? "", env.NETLIFY === "true")],
    server: { port: 5173, proxy: { "/api": `http://localhost:${env.PORT || 3000}` } },
    css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
  };
});
