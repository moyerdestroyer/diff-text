import { useMemo } from "react";
import type { DiffTextResult, HighlightOptions } from "./index";
import { diffText } from "./index";

/**
 * React hook that computes a diff between HTML source and plain text.
 *
 * The result is memoised and only recomputes when `sourceHtml`, `targetText`,
 * or `options` change. See {@link diffText} for details on the return value.
 *
 * @param sourceHtml - HTML string whose visible text is compared.
 * @param targetText - Plain text to compare against.
 * @param options - Optional highlight configuration.
 * @returns A {@link DiffTextResult} with highlighted HTML, extracted text, and segments.
 *
 * @example
 * ```tsx
 * import { useDiffText } from "text-visual-diff/react";
 *
 * function DiffView({ html, text }) {
 *   const result = useDiffText(html, text);
 *   return <div dangerouslySetInnerHTML={{ __html: result.highlightedSource }} />;
 * }
 * ```
 */
export function useDiffText(
	sourceHtml: string,
	targetText: string,
	options?: HighlightOptions,
): DiffTextResult {
	return useMemo(
		() => diffText(sourceHtml, targetText, options),
		[sourceHtml, targetText, options],
	);
}
