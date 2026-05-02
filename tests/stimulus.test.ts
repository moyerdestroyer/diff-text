import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { Application } from "@hotwired/stimulus";
import { DiffTextController } from "../src/stimulus";

function nextTick() {
	return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

describe("DiffTextController", () => {
	let app: Application;

	beforeEach(() => {
		app = Application.start();
		app.register("text-visual-diff", DiffTextController);
	});

	afterEach(() => {
		app.stop();
	});

	function createElement(attrs: Record<string, string> = {}) {
		const el = document.createElement("div");
		el.setAttribute("data-controller", "text-visual-diff");
		el.setAttribute(
			"data-text-visual-diff-source-html-value",
			attrs.sourceHtml ?? "<p>Hello</p>",
		);
		el.setAttribute(
			"data-text-visual-diff-target-text-value",
			attrs.targetText ?? "Hello",
		);
		for (const [key, value] of Object.entries(attrs)) {
			if (key !== "sourceHtml" && key !== "targetText") {
				el.setAttribute(key, value);
			}
		}
		return el;
	}

	it("renders highlighted source on connect", async () => {
		const el = createElement();
		document.body.appendChild(el);
		await nextTick();
		expect(el.innerHTML).toContain("diff-matched");
		expect(el.innerHTML).toContain("Hello");
		document.body.removeChild(el);
	});

	it("renders unmatched content correctly", async () => {
		const el = createElement({
			sourceHtml: "<p>remove</p>",
			targetText: "keep",
		});
		document.body.appendChild(el);
		await nextTick();
		expect(el.innerHTML).toContain("diff-unmatched");
		expect(el.innerHTML).toContain("remove");
		document.body.removeChild(el);
	});

	it("renders into output target when present", async () => {
		const output = document.createElement("span");
		output.setAttribute("data-text-visual-diff-target", "output");

		const el = document.createElement("div");
		el.setAttribute("data-controller", "text-visual-diff");
		el.setAttribute(
			"data-text-visual-diff-source-html-value",
			"<p>Hello</p>",
		);
		el.setAttribute(
			"data-text-visual-diff-target-text-value",
			"Hello",
		);
		el.appendChild(output);
		document.body.appendChild(el);
		await nextTick();

		expect(output.innerHTML).toContain("diff-matched");
		document.body.removeChild(el);
	});

	it("uses custom highlight tags from values", async () => {
		const el = createElement({
			"data-text-visual-diff-matched-tag-value": "span",
			"data-text-visual-diff-matched-class-value": "green",
		});
		document.body.appendChild(el);
		await nextTick();
		expect(el.innerHTML).toContain('<span class="green">');
		document.body.removeChild(el);
	});

	it("re-renders when sourceHtmlValue changes", async () => {
		const el = createElement();
		document.body.appendChild(el);
		await nextTick();
		const first = el.innerHTML;

		el.setAttribute(
			"data-text-visual-diff-source-html-value",
			"<p>World</p>",
		);
		await nextTick();
		expect(el.innerHTML).not.toBe(first);
		expect(el.innerHTML).toContain("World");
		document.body.removeChild(el);
	});

	it("re-renders when targetTextValue changes", async () => {
		const el = createElement();
		document.body.appendChild(el);
		await nextTick();
		const first = el.innerHTML;

		el.setAttribute(
			"data-text-visual-diff-target-text-value",
			"Different",
		);
		await nextTick();
		expect(el.innerHTML).not.toBe(first);
		document.body.removeChild(el);
	});

	it("preserves HTML tags in rendered output", async () => {
		const el = createElement({
			sourceHtml: "<p>Hello <b>world</b></p>",
			targetText: "Hello world",
		});
		document.body.appendChild(el);
		await nextTick();
		expect(el.innerHTML).toContain("&lt;b&gt;");
		expect(el.innerHTML).toContain("&lt;/b&gt;");
		document.body.removeChild(el);
	});

	it("handles empty source html gracefully", async () => {
		const el = createElement({
			sourceHtml: "<p></p>",
			targetText: "Hello",
		});
		document.body.appendChild(el);
		await nextTick();
		expect(el.innerHTML).toContain("&lt;p&gt;&lt;/p&gt;");
		document.body.removeChild(el);
	});
});
