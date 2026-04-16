import { diffWordsFull, type WordDiff } from "./diff";
import {
	type HighlightOptions,
	type HighlightResult,
	type HighlightSegment,
	highlightSource,
	highlightTarget,
} from "./highlight";
import { buildTextMapping, tokenize } from "./tokenize";

export type { HighlightOptions, HighlightResult, HighlightSegment };

/**
 * Result of comparing HTML source against plain text.
 *
 * Each field provides a different view of the same comparison:
 * - `highlightedSource` and `highlightedTarget` produce HTML strings with
 *   `<mark>` tags (or custom tags) wrapping matched, unmatched, and added
 *   regions, suitable for rendering in a browser.
 * - `extractedText` and `targetText` are the plain-text inputs that were
 *   actually diffed after stripping HTML tags from the source.
 * - `segments` is a machine-readable list of matched/unmatched regions in the
 *   source HTML, useful for building custom visualisations or analytics.
 */
export interface DiffTextResult {
	/** Source HTML with highlight tags wrapped around matched and unmatched text. */
	highlightedSource: string;
	/** Target plain text with highlight tags wrapped around matched and added text. */
	highlightedTarget: string;
	/** The plain text extracted from `sourceHtml` by stripping all tags. */
	extractedText: string;
	/** The `targetText` argument, included for convenience. */
	targetText: string;
	/** Structured segments describing each highlighted region in the source. */
	segments: HighlightSegment[];
}

/**
 * Compare HTML source against plain text and highlight the differences.
 *
 * Strips tags from `sourceHtml` to extract the visible text, performs a
 * word-level diff against `targetText`, and returns highlighted HTML for both
 * sides along with structured segment data.
 *
 * @param sourceHtml - HTML string whose visible text is compared.
 * @param targetText - Plain text to compare against.
 * @param options - Optional configuration for highlight tags and CSS classes.
 * @returns A {@link DiffTextResult} with highlighted HTML, extracted text, and segments.
 *
 * @example
 * ```ts
 * import { diffText } from "text-visual-diff";
 *
 * const result = diffText(
 *   "<p>Hello <b>world</b></p>",
 *   "Hello earth",
 * );
 *
 * // result.highlightedSource – source HTML with <mark> tags
 * // result.highlightedTarget – target text with <mark> tags
 * // result.extractedText     – "Hello world"
 * // result.segments           – structured diff info
 * ```
 */
export function diffText(
	sourceHtml: string,
	targetText: string,
	options?: HighlightOptions,
): DiffTextResult {
	const tokens = tokenize(sourceHtml);
	const mapping = buildTextMapping(tokens);

	const extractedText = mapping.extractedText;

	const wordDiffs: WordDiff[] = diffWordsFull(extractedText, targetText);

	const { highlightedSource, segments } = highlightSource(
		sourceHtml,
		tokens,
		mapping,
		wordDiffs,
		options,
	);

	const highlightedTargetHtml = highlightTarget(
		targetText,
		targetText,
		wordDiffs,
		options,
	);

	return {
		highlightedSource,
		highlightedTarget: highlightedTargetHtml,
		extractedText,
		targetText,
		segments,
	};
}
