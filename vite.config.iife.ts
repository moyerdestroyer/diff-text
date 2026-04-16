import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
	build: {
		lib: {
			entry: resolve(__dirname, "src/index.ts"),
			name: "DiffText",
			formats: ["iife"],
			fileName: () => "diff-text.iife.js",
		},
		outDir: "dist",
		emptyOutDir: false,
		copyPublicDir: false,
	},
});
