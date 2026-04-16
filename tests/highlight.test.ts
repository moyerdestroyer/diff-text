import { describe, expect, it } from "vitest";
import { highlightSource } from "../src/highlight";
import { buildTextMapping, tokenize } from "../src/tokenize";
import { diffWordsFull, type WordDiff } from "../src/diff";

describe("highlightSource", () => {
	function setup(html: string, targetText: string) {
		const tokens = tokenize(html);
		const mapping = buildTextMapping(tokens);
		const wordDiffs = diffWordsFull(mapping.extractedText, targetText);
		return { tokens, mapping, wordDiffs };
	}

	it("wraps matched text in matched tags", () => {
		const html = "<p>Hello</p>";
		const { tokens, mapping, wordDiffs } = setup(html, "Hello");
		const result = highlightSource(html, tokens, mapping, wordDiffs);
		expect(result.highlightedSource).toContain('<mark class="diff-matched">');
		expect(result.highlightedSource).toContain("</mark>");
		expect(result.highlightedSource).toContain("Hello");
	});

	it("wraps unmatched text in unmatched tags", () => {
		const html = "<p>Hello world</p>";
		const { tokens, mapping, wordDiffs } = setup(html, "different");
		const result = highlightSource(html, tokens, mapping, wordDiffs);
		expect(result.highlightedSource).toContain(
			'<mark class="diff-unmatched">',
		);
	});

	it("preserves HTML tags as escaped text in output", () => {
		const html = "<p>Hello <b>world</b></p>";
		const { tokens, mapping, wordDiffs } = setup(html, "Hello world");
		const result = highlightSource(html, tokens, mapping, wordDiffs);
		expect(result.highlightedSource).toContain("&lt;p&gt;");
		expect(result.highlightedSource).toContain("&lt;b&gt;");
		expect(result.highlightedSource).toContain("&lt;/b&gt;");
		expect(result.highlightedSource).toContain("&lt;/p&gt;");
	});

	it("handles mixed matched and unmatched content", () => {
		const html = "<p>keep\ndelete</p>";
		const { tokens, mapping, wordDiffs } = setup(html, "keep");
		const result = highlightSource(html, tokens, mapping, wordDiffs);
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("diff-unmatched");
	});

	it("uses custom tags and classes", () => {
		const html = "<p>Hello</p>";
		const { tokens, mapping, wordDiffs } = setup(html, "Hello");
		const result = highlightSource(html, tokens, mapping, wordDiffs, {
			matchedTag: "span",
			matchedClass: "green",
		});
		expect(result.highlightedSource).toContain('<span class="green">');
		expect(result.highlightedSource).toContain("</span>");
	});

	it("leaves unclassified text unhighlighted", () => {
		const html = "<p>Hello</p>";
		const { tokens, mapping } = (() => {
			const tokens = tokenize(html);
			const mapping = buildTextMapping(tokens);
			return { tokens, mapping };
		})();
		const result = highlightSource(html, tokens, mapping, []);
		expect(result.highlightedSource).toBe("&lt;p&gt;Hello&lt;/p&gt;");
	});

	it("closes and reopens highlights across structural tags", () => {
		const html = "<p>Hello <b>world</b></p>";
		const { tokens, mapping, wordDiffs } = setup(html, "Hello world");
		const result = highlightSource(html, tokens, mapping, wordDiffs);
		expect(result.highlightedSource).not.toMatch(
			/<mark[^>]*>[^<]*&lt;b&gt;[^<]*<\/mark>/,
		);
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("Hello");
		expect(result.highlightedSource).toContain("world");
		expect(result.highlightedSource).toContain("&lt;b&gt;");
		expect(result.highlightedSource).toContain("&lt;/b&gt;");
	});
});
