import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The playground imports the package's own source (../src) and the samples (../data), one folder above its root.
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [".."] } },
});
