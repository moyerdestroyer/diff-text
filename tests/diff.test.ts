import { describe, expect, it } from "vitest";
import { diffWordsFull } from "../src/diff";

describe("diffWordsFull", () => {
	it("returns equal for identical text", () => {
		const result = diffWordsFull("hello world", "hello world");
		expect(result.every((w) => w.type === "equal")).toBe(true);
		expect(result.length).toBeGreaterThan(0);
	});

	it("detects word changes", () => {
		const result = diffWordsFull("This is the text.", "This is the text!");
		const types = result.map((w) => w.type);
		expect(types).toContain("equal");
		expect(types).toContain("delete");
		expect(types).toContain("insert");
	});

	it("handles single word change", () => {
		const result = diffWordsFull("hello world", "hello earth");
		const equal = result.filter((w) => w.type === "equal");
		expect(equal.map((w) => w.text).join("")).toContain("hello");
		expect(result.find((w) => w.type === "delete")?.text).toBe("world");
		expect(result.find((w) => w.type === "insert")?.text).toBe("earth");
	});

	it("handles completely different text", () => {
		const result = diffWordsFull("aaa", "bbb");
		expect(result).toEqual([
			{ type: "delete", text: "aaa", sourceStart: 0, sourceEnd: 3, targetStart: -1, targetEnd: -1 },
			{ type: "insert", text: "bbb", sourceStart: -1, sourceEnd: -1, targetStart: 0, targetEnd: 3 },
		]);
	});

	it("handles empty source", () => {
		const result = diffWordsFull("", "hello");
		expect(result).toEqual([
			{ type: "insert", text: "hello", sourceStart: -1, sourceEnd: -1, targetStart: 0, targetEnd: 5 },
		]);
	});

	it("handles empty target", () => {
		const result = diffWordsFull("hello", "");
		expect(result).toEqual([
			{ type: "delete", text: "hello", sourceStart: 0, sourceEnd: 5, targetStart: -1, targetEnd: -1 },
		]);
	});

	it("handles both empty", () => {
		const result = diffWordsFull("", "");
		expect(result).toEqual([]);
	});

	it("splits on whitespace and punctuation", () => {
		const result = diffWordsFull("a, b", "a; b");
		const types = result.map((w) => w.type);
		expect(types).toContain("equal");
		expect(types).toContain("delete");
		expect(types).toContain("insert");
	});

	it("tracks source and target positions", () => {
		const result = diffWordsFull("hello world", "hello earth");
		const equal = result.filter((w) => w.type === "equal");
		expect(equal.length).toBeGreaterThan(0);
		for (const w of equal) {
			expect(w.sourceStart).toBeGreaterThanOrEqual(0);
			expect(w.sourceEnd).toBeGreaterThan(w.sourceStart);
			expect(w.targetStart).toBeGreaterThanOrEqual(0);
			expect(w.targetEnd).toBeGreaterThan(w.targetStart);
		}
	});

	it("handles repeated words correctly", () => {
		const result = diffWordsFull("the the the", "the the the");
		expect(result.every((w) => w.type === "equal")).toBe(true);
	});

	it("handles leading and trailing whitespace", () => {
		const result = diffWordsFull(" hello ", "hello");
		expect(result.some((w) => w.type === "delete")).toBe(true);
	});

	it("handles words separated by multiple whitespace chars", () => {
		const result = diffWordsFull("hello  world", "hello world");
		expect(result.some((w) => w.type === "delete")).toBe(true);
		expect(result.some((w) => w.type === "insert")).toBe(true);
	});
});
