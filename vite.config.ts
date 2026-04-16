import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import { resolve } from "node:path";

export default defineConfig({
	plugins: [dts({ rollupTypes: true })],
	build: {
		lib: {
			entry: {
				"text-visual-diff": resolve(__dirname, "src/index.ts"),
				react: resolve(__dirname, "src/react.ts"),
				stimulus: resolve(__dirname, "src/stimulus.ts"),
			},
			name: "TextVisualDiff",
			fileName: (format, entryName) => {
				if (format === "es") return `${entryName}.js`;
				return `${entryName}.cjs`;
			},
		},
		rollupOptions: {
			external: ["react", "@hotwired/stimulus"],
			output: {
				globals: {
					react: "React",
					"@hotwired/stimulus": "Stimulus",
				},
			},
		},
		copyPublicDir: false,
	},
});
