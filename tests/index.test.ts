import { describe, expect, it } from "vitest";
import { diffText } from "../src/index";

describe("diffText (integration)", () => {
	it("highlights all text when source matches target exactly", () => {
		const result = diffText(
			"<p>This is the <i>source</i> text</p>",
			"This is the source text",
		);
		expect(result.extractedText).toBe("This is the source text");
		expect(result.targetText).toBe("This is the source text");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("&lt;p&gt;");
		expect(result.highlightedSource).toContain("&lt;i&gt;");
		expect(result.highlightedSource).toContain("&lt;/i&gt;");
	});

	it("marks missing text as unmatched", () => {
		const result = diffText(
			"<p>Hello world\nremoved line\nkept line</p>",
			"Hello world\nkept line",
		);
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("diff-unmatched");
		expect(result.highlightedSource).toContain("removed");
	});

	it("handles identical content with no HTML", () => {
		const result = diffText("plain text", "plain text");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toBe(
			'<mark class="diff-matched">plain text</mark>',
		);
	});

	it("handles completely different content", () => {
		const result = diffText("<p>aaa</p>", "bbb");
		expect(result.highlightedSource).toContain("diff-unmatched");
		expect(result.highlightedSource).toContain("aaa");
	});

	it("handles empty source HTML", () => {
		const result = diffText("<p></p>", "text");
		expect(result.extractedText).toBe("");
		expect(result.highlightedSource).toBe("&lt;p&gt;&lt;/p&gt;");
	});

	it("handles empty target text", () => {
		const result = diffText("<p>text</p>", "");
		expect(result.highlightedSource).toContain("diff-unmatched");
	});

	it("handles multiline content", () => {
		const result = diffText(
			"<p>line1\nline2\nline3</p>",
			"line1\nline2\nline3",
		);
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.segments.length).toBeGreaterThan(0);
	});

	it("handles multiline with partial mismatch", () => {
		const result = diffText("<p>keep\nremove\nkeep2</p>", "keep\nkeep2");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("diff-unmatched");
		expect(result.highlightedSource).toContain("remove");
		expect(result.highlightedSource).toContain("keep");
	});

	it("handles complex nested HTML", () => {
		const html = "<div><ul><li>Item 1</li><li>Item 2</li></ul></div>";
		const result = diffText(html, "Item 1 Item 2");
		expect(result.extractedText).toBe("Item 1Item 2");
		expect(result.highlightedSource).toContain("&lt;div&gt;");
		expect(result.highlightedSource).toContain("&lt;li&gt;");
	});

	it("matches text from nested HTML with formatting whitespace", () => {
		const result = diffText("<div>\n   <p>Text.</p>\n</div>", "Text.");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("Text");
		expect(result.highlightedTarget).toContain("diff-matched");
	});

	it("returns segments with populated text and positions", () => {
		const result = diffText("<p>same</p>", "same");
		expect(result.segments.length).toBeGreaterThan(0);
		for (const seg of result.segments) {
			expect(seg.type).toMatch(/^(matched|unmatched|added)$/);
			expect(typeof seg.sourceStart).toBe("number");
			expect(typeof seg.sourceEnd).toBe("number");
			expect(seg.sourceEnd).toBeGreaterThanOrEqual(seg.sourceStart);
			expect(seg.text.length).toBeGreaterThan(0);
			expect(seg.text).toBe(
				"<p>same</p>".slice(seg.sourceStart, seg.sourceEnd),
			);
		}
	});

	it("splits segments at structural tags", () => {
		const result = diffText("<p>Hello <b>world</b></p>", "Hello world");
		const matched = result.segments.filter((s) => s.type === "matched");
		expect(matched.length).toBeGreaterThanOrEqual(2);
		expect(matched.some((s) => s.text === "Hello ")).toBe(true);
		expect(matched.some((s) => s.text === "world")).toBe(true);
		for (const seg of matched) {
			expect(seg.sourceEnd).toBeGreaterThan(seg.sourceStart);
		}
	});

	it("segments have non-empty text for unmatched content", () => {
		const result = diffText("<p>keep remove</p>", "keep");
		const unmatched = result.segments.filter((s) => s.type === "unmatched");
		expect(unmatched.length).toBeGreaterThan(0);
		for (const seg of unmatched) {
			expect(seg.text.trim().length).toBeGreaterThan(0);
			expect(seg.sourceEnd).toBeGreaterThan(seg.sourceStart);
		}
	});

	it("respects custom highlight options", () => {
		const result = diffText("<p>Hello</p>", "Hello", {
			matchedTag: "span",
			matchedClass: "highlight",
			unmatchedTag: "em",
			unmatchedClass: "missing",
		});
		expect(result.highlightedSource).toContain('<span class="highlight">');
		expect(result.highlightedSource).toContain("</span>");
	});

	it("handles CDATA in XML", () => {
		const result = diffText(
			"<root><![CDATA[hello world]]></root>",
			"hello world",
		);
		expect(result.extractedText).toBe("hello world");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("hello world");
	});

	it("never wraps structural tags inside highlight tags", () => {
		const result = diffText("<p>text <b>bold</b> more</p>", "text bold more");
		expect(result.highlightedSource).not.toMatch(
			/<mark[^>]*>[^<]*&lt;b&gt;[^<]*<\/mark>/,
		);
		expect(result.highlightedSource).toContain("&lt;b&gt;");
		expect(result.highlightedSource).toContain("&lt;/b&gt;");
		expect(result.highlightedSource).toContain("diff-matched");
	});

	it("handles XML self-closing tags", () => {
		const result = diffText("<data><item/>text</data>", "text");
		expect(result.highlightedSource).toContain("&lt;item/&gt;");
		expect(result.highlightedSource).toContain("diff-matched");
	});

	it("handles XML processing instructions", () => {
		const result = diffText('<?xml version="1.0"?><root>text</root>', "text");
		expect(result.highlightedSource).toContain('&lt;?xml version="1.0"?&gt;');
		expect(result.highlightedSource).toContain("diff-matched");
	});

	it("highlights target with matched class for equal lines", () => {
		const result = diffText("<p>Hello</p>", "Hello");
		expect(result.highlightedTarget).toContain("diff-matched");
		expect(result.highlightedTarget).toContain("Hello");
	});

	it("highlights target with added class for new lines", () => {
		const result = diffText("<p>keep</p>", "keep\nnew line");
		expect(result.highlightedTarget).toContain("diff-matched");
		expect(result.highlightedTarget).toContain("diff-added");
		expect(result.highlightedTarget).toContain("new");
	});

	it("escapes HTML in target highlighting", () => {
		const result = diffText("<p>a</p>", "a <b>");
		expect(result.highlightedTarget).toContain("&lt;b&gt;");
		expect(result.highlightedTarget).not.toContain("<b>");
	});

	it("returns empty highlightedTarget for empty target", () => {
		const result = diffText("<p>text</p>", "");
		expect(result.highlightedTarget).toBe("");
	});

	it("does word-level diff for partially matching lines", () => {
		const result = diffText("<p>This is the text.</p>", "This is the text!");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("diff-unmatched");
		expect(result.highlightedSource).toContain("This is the text");
		expect(result.highlightedTarget).toContain("diff-matched");
		expect(result.highlightedTarget).toContain("diff-added");
	});

	it("marks only changed words in modified lines", () => {
		const result = diffText("<p>hello world</p>", "hello earth");
		expect(result.highlightedSource).toContain("diff-matched");
		expect(result.highlightedSource).toContain("diff-unmatched");
		expect(result.highlightedSource).toContain("hello");
		expect(result.highlightedSource).toContain("world");
		expect(result.highlightedTarget).toContain("diff-matched");
		expect(result.highlightedTarget).toContain("diff-added");
		expect(result.highlightedTarget).toContain("earth");
	});
});
