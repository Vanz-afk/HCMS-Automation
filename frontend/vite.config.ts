import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server:{
    proxy: { //Silently forwards API requests to the backend server (5173 -> 3001), avoiding CORS issues during development.
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      }
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
