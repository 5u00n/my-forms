import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: ["@hello-pangea/dnd", "@radix-ui/react-dialog", "@radix-ui/react-collapsible"],
  },
  server: {
    port: 4040,
    host: true,
  },
  preview: {
    port: 4040,
    host: true,
  },
});
