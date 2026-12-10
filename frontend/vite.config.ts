import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["blog-refresh-smudge.ngrok-free.dev"],
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        bypass: (request) => {
          delete request.headers.origin;
        },
      },
      "/uploads": "http://localhost:8080",
    },
  },
  test: { environment: "node" },
});
