import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
	build: {
		lib: {
			entry: resolve(__dirname, "src/index.ts"),
			name: "TextVisualDiff",
			formats: ["iife"],
			fileName: () => "text-visual-diff.iife.js",
		},
		outDir: "dist",
		emptyOutDir: false,
		copyPublicDir: false,
	},
});
