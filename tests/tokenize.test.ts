import { describe, expect, it } from "vitest";
import {
	buildTextMapping,
	extractTextFromTokens,
	tokenize,
} from "../src/tokenize";

describe("tokenize", () => {
	it("tokenizes plain text", () => {
		const tokens = tokenize("Hello world");
		expect(tokens).toHaveLength(1);
		expect(tokens[0]).toEqual({
			type: "text",
			raw: "Hello world",
			offset: 0,
			textContent: "Hello world",
		});
	});

	it("tokenizes a simple tag", () => {
		const tokens = tokenize("<p>Hello</p>");
		expect(tokens).toHaveLength(3);
		expect(tokens[0]).toEqual({ type: "tag", raw: "<p>", offset: 0 });
		expect(tokens[1]).toEqual({
			type: "text",
			raw: "Hello",
			offset: 3,
			textContent: "Hello",
		});
		expect(tokens[2]).toEqual({ type: "tag", raw: "</p>", offset: 8 });
	});

	it("tokenizes nested tags", () => {
		const tokens = tokenize("<p>Hello <b>world</b></p>");
		expect(tokens.map((t) => t.type)).toEqual([
			"tag",
			"text",
			"tag",
			"text",
			"tag",
			"tag",
		]);
	});

	it("tokenizes comments", () => {
		const tokens = tokenize("before<!-- comment -->after");
		expect(tokens).toHaveLength(3);
		expect(tokens[0].type).toBe("text");
		expect(tokens[1]).toEqual({
			type: "comment",
			raw: "<!-- comment -->",
			offset: 6,
		});
		expect(tokens[2].type).toBe("text");
	});

	it("handles tags with attributes", () => {
		const tokens = tokenize('<div class="foo" id="bar">text</div>');
		expect(tokens[0].raw).toBe('<div class="foo" id="bar">');
		expect(tokens[0].type).toBe("tag");
	});

	it("handles tags with single-quoted attributes", () => {
		const tokens = tokenize("<div class='foo'>text</div>");
		expect(tokens[0].raw).toBe("<div class='foo'>");
	});

	it("handles tags with > inside quoted attributes", () => {
		const tokens = tokenize('<span title="a > b">text</span>');
		expect(tokens[0].raw).toBe('<span title="a > b">');
		expect(tokens[1].raw).toBe("text");
	});

	it("handles self-closing tags", () => {
		const tokens = tokenize("before<br/>after");
		expect(tokens[1].raw).toBe("<br/>");
		expect(tokens[1].type).toBe("tag");
	});

	it("handles empty input", () => {
		expect(tokenize("")).toEqual([]);
	});

	it("tracks offsets correctly across complex HTML", () => {
		const html = "<div><p>abc</p><p>def</p></div>";
		const tokens = tokenize(html);
		let reconstructed = "";
		for (const t of tokens) {
			expect(t.offset).toBe(html.indexOf(t.raw, reconstructed.length));
			reconstructed += t.raw;
		}
		expect(reconstructed).toBe(html);
	});

	it("tokenizes CDATA sections as text", () => {
		const tokens = tokenize("<root><![CDATA[some text]]></root>");
		expect(tokens).toHaveLength(3);
		expect(tokens[0]).toEqual({ type: "tag", raw: "<root>", offset: 0 });
		expect(tokens[1]).toEqual({
			type: "text",
			raw: "<![CDATA[some text]]>",
			offset: 6,
			textContent: "some text",
		});
		expect(tokens[2]).toEqual({
			type: "tag",
			raw: "</root>",
			offset: 27,
		});
	});

	it("extracts text from CDATA", () => {
		const tokens = tokenize("<root><![CDATA[hello world]]></root>");
		expect(extractTextFromTokens(tokens)).toBe("hello world");
	});

	it("handles CDATA with angle brackets inside", () => {
		const tokens = tokenize("<root><![CDATA[a < b > c]]></root>");
		expect(tokens).toHaveLength(3);
		expect(tokens[1].textContent).toBe("a < b > c");
	});
});

describe("extractTextFromTokens", () => {
	it("extracts text from mixed tokens", () => {
		const tokens = tokenize("<p>Hello <b>world</b></p>");
		expect(extractTextFromTokens(tokens)).toBe("Hello world");
	});

	it("returns empty for tags-only input", () => {
		const tokens = tokenize("<div><p></p></div>");
		expect(extractTextFromTokens(tokens)).toBe("");
	});

	it("preserves whitespace in text nodes", () => {
		const tokens = tokenize("<p>  spaced  </p>");
		expect(extractTextFromTokens(tokens)).toBe("  spaced  ");
	});
});

describe("buildTextMapping", () => {
	it("maps text positions to extracted text", () => {
		const tokens = tokenize("<p>Hello <b>world</b></p>");
		const mapping = buildTextMapping(tokens);
		expect(mapping.extractedText).toBe("Hello world");
		expect(mapping.mappings).toHaveLength(2);
		expect(mapping.mappings[0]).toEqual({
			tokenIndex: 1,
			charStart: 0,
			charEnd: 6,
		});
		expect(mapping.mappings[1]).toEqual({
			tokenIndex: 3,
			charStart: 6,
			charEnd: 11,
		});
	});

	it("returns empty mapping for tags-only input", () => {
		const tokens = tokenize("<div></div>");
		const mapping = buildTextMapping(tokens);
		expect(mapping.extractedText).toBe("");
		expect(mapping.mappings).toHaveLength(0);
	});
});
