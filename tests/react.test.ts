import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDiffText } from "../src/react";

describe("useDiffText", () => {
	it("returns a DiffTextResult for matching content", () => {
		const { result } = renderHook(() =>
			useDiffText("<p>Hello world</p>", "Hello world"),
		);
		expect(result.current.highlightedSource).toContain("diff-matched");
		expect(result.current.extractedText).toBe("Hello world");
		expect(result.current.targetText).toBe("Hello world");
		expect(result.current.segments.length).toBeGreaterThan(0);
	});

	it("returns a DiffTextResult for differing content", () => {
		const { result } = renderHook(() =>
			useDiffText("<p>keep remove</p>", "keep"),
		);
		expect(result.current.highlightedSource).toContain("diff-matched");
		expect(result.current.highlightedSource).toContain("diff-unmatched");
		expect(result.current.segments.some((s) => s.type === "unmatched")).toBe(
			true,
		);
	});

	it("highlights target with added class", () => {
		const { result } = renderHook(() =>
			useDiffText("<p>keep</p>", "keep\nnew"),
		);
		expect(result.current.highlightedTarget).toContain("diff-added");
		expect(result.current.highlightedTarget).toContain("diff-matched");
	});

	it("returns the same reference when deps do not change", () => {
		const { result, rerender } = renderHook(() =>
			useDiffText("<p>Hello</p>", "Hello"),
		);
		const first = result.current;
		rerender();
		expect(result.current).toBe(first);
	});

	it("recomputes when sourceHtml changes", () => {
		const { result, rerender } = renderHook(
			({ html }) => useDiffText(html, "Hello"),
			{ initialProps: { html: "<p>Hello</p>" } },
		);
		const first = result.current;
		rerender({ html: "<p>World</p>" });
		expect(result.current).not.toBe(first);
		expect(result.current.extractedText).toBe("World");
	});

	it("recomputes when targetText changes", () => {
		const { result, rerender } = renderHook(
			({ text }) => useDiffText("<p>Hello</p>", text),
			{ initialProps: { text: "Hello" } },
		);
		const first = result.current;
		rerender({ text: "World" });
		expect(result.current).not.toBe(first);
		expect(result.current.targetText).toBe("World");
	});

	it("recomputes when options change", () => {
		const { result, rerender } = renderHook(
			({ opts }) => useDiffText("<p>Hello</p>", "Hello", opts),
			{
				initialProps: {
					opts: { matchedTag: "span" } as const,
				},
			},
		);
		const first = result.current;
		rerender({ opts: { matchedTag: "div" } });
		expect(result.current).not.toBe(first);
		expect(result.current.highlightedSource).toContain('<div class="diff-matched">');
	});

	it("respects custom highlight options", () => {
		const { result } = renderHook(() =>
			useDiffText("<p>Hello</p>", "Hello", {
				matchedTag: "strong",
				matchedClass: "green",
				unmatchedTag: "em",
				unmatchedClass: "red",
			}),
		);
		expect(result.current.highlightedSource).toContain(
			'<strong class="green">',
		);
	});
});
