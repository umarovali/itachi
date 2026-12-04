import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function netlifyRedirects(apiOrigin: string, tgRelayPath: string, onNetlify: boolean): Plugin {
  return {
    name: "netlify-redirects",
    apply: "build",
    generateBundle() {
      if (!apiOrigin) {
        if (onNetlify) this.error("Не задана переменная API_ORIGIN (например https://api.example.kg)");
        return;
      }
      if (tgRelayPath && !/^[A-Za-z0-9_-]{16,}$/.test(tgRelayPath)) {
        this.error("TG_RELAY_PATH: только латиница, цифры, _ и -, не короче 16 символов");
      }
      const origin = apiOrigin.replace(/\/$/, "");
      const rules = [`/api/*  ${origin}/api/:splat  200`];
      if (tgRelayPath) rules.push(`/${tgRelayPath}/*  https://api.telegram.org/:splat  200`);
      rules.push("/*  /index.html  200");
      this.emitFile({ type: "asset", fileName: "_redirects", source: rules.join("\n") + "\n" });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), netlifyRedirects(env.API_ORIGIN ?? "", env.TG_RELAY_PATH ?? "", env.NETLIFY === "true")],
    server: { port: 5174, proxy: { "/api": `http://localhost:${env.PORT || 3000}` } },
    css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
  };
});
