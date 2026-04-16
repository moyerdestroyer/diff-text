import { build } from "vite";
import dts from "vite-plugin-dts";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cpSync, readdirSync, rmSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dist = resolve(root, "dist");
const external = ["react", "@hotwired/stimulus"];
const globals = { react: "React", "@hotwired/stimulus": "Stimulus" };

const entries = [
	{ name: "text-visual-diff", path: resolve(root, "src/index.ts") },
	{ name: "react", path: resolve(root, "src/react.ts") },
	{ name: "stimulus", path: resolve(root, "src/stimulus.ts") },
];

async function main() {
	// Step 1: Generate type declarations (also produces chunked JS, overwritten in step 2)
	await build({
		root,
		configFile: false,
		logLevel: "info",
		plugins: [dts({ rollupTypes: true })],
		build: {
			lib: {
				entry: Object.fromEntries(entries.map((e) => [e.name, e.path])),
				name: "TextVisualDiff",
				fileName: (format, entryName) =>
					`${entryName}.${format === "es" ? "js" : "cjs"}`,
			},
			rollupOptions: { external, output: { globals } },
			emptyOutDir: true,
			copyPublicDir: false,
		},
	});

	// Step 2: Build self-contained bundles for each entry (overwrites chunked JS/CJS)
	for (const entry of entries) {
		await build({
			root,
			configFile: false,
			logLevel: "warn",
			build: {
				lib: {
					entry: entry.path,
					name:
						entry.name === "text-visual-diff" ? "TextVisualDiff" : entry.name,
					fileName: (format) =>
						`${entry.name}.${format === "es" ? "js" : "cjs"}`,
					formats: ["es", "cjs"],
				},
				rollupOptions: { external, output: { globals } },
				emptyOutDir: false,
				copyPublicDir: false,
			},
		});
	}

	// Step 3: Build IIFE bundle
	await build({
		root,
		logLevel: "warn",
		configFile: resolve(root, "vite.config.iife.ts"),
	});

	// Step 4: Remove leftover code-split chunks
	for (const file of readdirSync(dist)) {
		if (/^src-[A-Za-z0-9_-]+\.(js|cjs)$/.test(file)) {
			rmSync(resolve(dist, file));
		}
	}

	// Step 5: Copy theme CSS
	cpSync(resolve(root, "src/themes"), resolve(dist, "theme"), {
		recursive: true,
	});

	console.log("Build complete!");
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
