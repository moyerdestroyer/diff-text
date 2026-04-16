import { describe, expect, it } from "vitest";
import { diffLines, diffWords } from "../src/diff";

describe("diffLines", () => {
	it("returns equal for identical lines", () => {
		const result = diffLines(["a", "b", "c"], ["a", "b", "c"]);
		expect(result).toHaveLength(3);
		for (const line of result) {
			expect(line.type).toBe("equal");
		}
	});

	it("detects deleted lines", () => {
		const result = diffLines(["a", "b", "c"], ["a", "c"]);
		expect(result).toEqual([
			{ type: "equal", line: "a", sourceLineIndex: 0, targetLineIndex: 0 },
			{ type: "delete", line: "b", sourceLineIndex: 1 },
			{ type: "equal", line: "c", sourceLineIndex: 2, targetLineIndex: 1 },
		]);
	});

	it("detects inserted lines", () => {
		const result = diffLines(["a", "c"], ["a", "b", "c"]);
		expect(result).toEqual([
			{ type: "equal", line: "a", sourceLineIndex: 0, targetLineIndex: 0 },
			{ type: "insert", line: "b", targetLineIndex: 1 },
			{ type: "equal", line: "c", sourceLineIndex: 1, targetLineIndex: 2 },
		]);
	});

	it("handles empty source", () => {
		const result = diffLines([], ["a", "b"]);
		expect(result).toEqual([
			{ type: "insert", line: "a", targetLineIndex: 0 },
			{ type: "insert", line: "b", targetLineIndex: 1 },
		]);
	});

	it("handles empty target", () => {
		const result = diffLines(["a", "b"], []);
		expect(result).toEqual([
			{ type: "delete", line: "a", sourceLineIndex: 0 },
			{ type: "delete", line: "b", sourceLineIndex: 1 },
		]);
	});

	it("handles both empty", () => {
		const result = diffLines([], []);
		expect(result).toEqual([]);
	});

	it("handles completely different content", () => {
		const result = diffLines(["x", "y"], ["a", "b"]);
		expect(result.map((r) => r.type)).toContain("delete");
		expect(result.map((r) => r.type)).toContain("insert");
	});

	it("handles repeated lines correctly", () => {
		const result = diffLines(
			["the", "the", "the"],
			["the", "the", "the"],
		);
		expect(result).toHaveLength(3);
		for (const line of result) {
			expect(line.type).toBe("equal");
		}
	});

	it("handles multi-line diff with mixed edits", () => {
		const result = diffLines(
			["line1", "line2", "line3", "line4"],
			["line1", "line2-mod", "line3", "line5"],
		);
		const types = result.map((r) => r.type);
		expect(types).toContain("equal");
		expect(types).toContain("delete");
		expect(types).toContain("insert");
	});
});

describe("diffWords", () => {
	it("returns equal for identical text", () => {
		const result = diffWords("hello world", "hello world");
		expect(result.every((w) => w.type === "equal")).toBe(true);
	});

	it("detects word changes", () => {
		const result = diffWords("This is the text.", "This is the text!");
		const types = result.map((w) => w.type);
		expect(types).toContain("equal");
		expect(types).toContain("delete");
		expect(types).toContain("insert");
		expect(result.filter((w) => w.type === "equal").map((w) => w.text).join("")).toContain("This is the text");
	});

	it("handles single word change", () => {
		const result = diffWords("hello world", "hello earth");
		const matched = result.filter((w) => w.type === "equal").map((w) => w.text);
		expect(matched).toContain("hello");
		expect(result.find((w) => w.type === "delete")?.text).toBe("world");
		expect(result.find((w) => w.type === "insert")?.text).toBe("earth");
	});

	it("handles completely different text", () => {
		const result = diffWords("aaa", "bbb");
		expect(result).toEqual([
			{ type: "delete", text: "aaa" },
			{ type: "insert", text: "bbb" },
		]);
	});

	it("handles empty source", () => {
		const result = diffWords("", "hello");
		expect(result).toEqual([{ type: "insert", text: "hello" }]);
	});

	it("handles empty target", () => {
		const result = diffWords("hello", "");
		expect(result).toEqual([{ type: "delete", text: "hello" }]);
	});

	it("handles both empty", () => {
		const result = diffWords("", "");
		expect(result).toEqual([]);
	});

	it("splits on whitespace and punctuation", () => {
		const result = diffWords("a, b", "a; b");
		const types = result.map((w) => w.type);
		expect(types).toContain("equal");
		expect(types).toContain("delete");
		expect(types).toContain("insert");
	});
});
