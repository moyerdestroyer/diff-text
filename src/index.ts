import { diffWordsFull, type WordDiff } from "./diff";
import {
	type HighlightOptions,
	type HighlightResult,
	type HighlightSegment,
	highlightPlainText,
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
 * - `similarity` is a 0–1 ratio indicating how similar the two inputs are.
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
	/**
	 * Dice coefficient indicating similarity between 0 (completely different)
	 * and 1 (identical). Computed as `2 * matchedChars / (sourceChars + targetChars)`.
	 */
	similarity: number;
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
 * @returns A {@link DiffTextResult} with highlighted HTML, extracted text, segments, and similarity.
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
 * // result.similarity         – 0.55 (6/11 chars match)
 * ```
 */
export function diffText(
	sourceHtml: string,
	targetText: string,
	options?: HighlightOptions,
): DiffTextResult {
	if (typeof sourceHtml !== "string") {
		throw new TypeError("sourceHtml must be a string");
	}
	if (typeof targetText !== "string") {
		throw new TypeError("targetText must be a string");
	}

	const tokens = tokenize(sourceHtml);
	const mapping = buildTextMapping(tokens);

	const extractedText = mapping.extractedText;

	const wordDiffs: WordDiff[] = diffWordsFull(extractedText, targetText);

	const { highlightedSource, segments } = highlightSource(
		tokens,
		mapping,
		wordDiffs,
		options,
	);

	const highlightedTargetHtml = highlightTarget(targetText, wordDiffs, options);

	const similarity = computeSimilarity(
		wordDiffs,
		extractedText.length,
		targetText.length,
	);

	return {
		highlightedSource,
		highlightedTarget: highlightedTargetHtml,
		extractedText,
		targetText,
		segments,
		similarity,
	};
}

/**
 * Compare two plain-text strings and highlight the differences.
 *
 * Performs a word-level diff between `sourceText` and `targetText`, returning
 * highlighted HTML for both sides along with structured segment data. Unlike
 * {@link diffText}, no HTML tags are stripped — both inputs are treated as
 * plain text.
 *
 * @param sourceText - Plain text to treat as the source (unmatched words are highlighted).
 * @param targetText - Plain text to treat as the target (added words are highlighted).
 * @param options - Optional configuration for highlight tags and CSS classes.
 * @returns A {@link DiffTextResult} with highlighted HTML, segments, and similarity.
 *
 * @example
 * ```ts
 * import { diffPlainText } from "text-visual-diff";
 *
 * const result = diffPlainText(
 *   "The quick brown fox",
 *   "The quick red fox",
 * );
 *
 * // result.highlightedSource – "The quick <mark class="diff-unmatched">brown</mark> fox"
 * // result.highlightedTarget – "The quick <mark class="diff-added">red</mark> fox"
 * // result.similarity         – 0.78 (14/18 chars match)
 * ```
 */
export function diffPlainText(
	sourceText: string,
	targetText: string,
	options?: HighlightOptions,
): DiffTextResult {
	if (typeof sourceText !== "string") {
		throw new TypeError("sourceText must be a string");
	}
	if (typeof targetText !== "string") {
		throw new TypeError("targetText must be a string");
	}

	const wordDiffs: WordDiff[] = diffWordsFull(sourceText, targetText);

	const matchedTag = options?.matchedTag ?? "mark";
	const matchedClass = options?.matchedClass ?? "diff-matched";
	const unmatchedTag = options?.unmatchedTag ?? "mark";
	const unmatchedClass = options?.unmatchedClass ?? "diff-unmatched";
	const addedTag = options?.addedTag ?? "mark";
	const addedClass = options?.addedClass ?? "diff-added";

	const matchedOpen = `<${matchedTag} class="${matchedClass}">`;
	const matchedClose = `</${matchedTag}>`;
	const unmatchedOpen = `<${unmatchedTag} class="${unmatchedClass}">`;
	const unmatchedClose = `</${unmatchedTag}>`;
	const addedOpen = `<${addedTag} class="${addedClass}">`;
	const addedClose = `</${addedTag}>`;

	const showWs = options?.showWhitespaceDiffs;

	const sourceCharMap = buildSourceCharMap(wordDiffs, showWs);
	const targetRanges = buildTargetRanges(wordDiffs, showWs);

	const highlightedSource = highlightPlainText(
		sourceText,
		charMapToRanges(sourceCharMap, sourceText.length),
		matchedOpen,
		matchedClose,
		unmatchedOpen,
		unmatchedClose,
	);

	const highlightedTarget = highlightPlainText(
		targetText,
		targetRanges,
		matchedOpen,
		matchedClose,
		addedOpen,
		addedClose,
	);

	const segments = buildPlainTextSegments(sourceText, sourceCharMap);
	const similarity = computeSimilarity(
		wordDiffs,
		sourceText.length,
		targetText.length,
	);

	return {
		highlightedSource,
		highlightedTarget,
		extractedText: sourceText,
		targetText,
		segments,
		similarity,
	};
}

function computeSimilarity(
	wordDiffs: WordDiff[],
	sourceLength: number,
	targetLength: number,
): number {
	let matchedChars = 0;

	for (const wd of wordDiffs) {
		if (wd.type === "equal" && wd.sourceStart >= 0) {
			matchedChars += wd.sourceEnd - wd.sourceStart;
		}
	}

	const total = sourceLength + targetLength;
	if (total === 0) return 1;
	return (2 * matchedChars) / total;
}

function buildSourceCharMap(
	wordDiffs: WordDiff[],
	showWhitespaceDiffs?: boolean,
): Map<number, "matched" | "unmatched"> {
	const ranges = new Map<number, "matched" | "unmatched">();

	for (const wd of wordDiffs) {
		if (wd.sourceStart < 0 || wd.sourceEnd <= wd.sourceStart) continue;
		if (!showWhitespaceDiffs && /^\s+$/.test(wd.text) && wd.type === "delete")
			continue;

		const type = wd.type === "equal" ? "matched" : "unmatched";
		for (let c = wd.sourceStart; c < wd.sourceEnd; c++) {
			ranges.set(c, type);
		}
	}

	return ranges;
}

function buildTargetRanges(
	wordDiffs: WordDiff[],
	showWhitespaceDiffs?: boolean,
): Array<{ start: number; end: number; type: string }> {
	const ranges: Array<{ start: number; end: number; type: string }> = [];

	for (const wd of wordDiffs) {
		if (wd.targetStart < 0 || wd.targetEnd <= wd.targetStart) continue;
		if (!showWhitespaceDiffs && /^\s+$/.test(wd.text) && wd.type === "insert")
			continue;

		ranges.push({
			start: wd.targetStart,
			end: wd.targetEnd,
			type: wd.type === "equal" ? "matched" : "added",
		});
	}

	return ranges;
}

function charMapToRanges(
	charMap: Map<number, string>,
	length: number,
): Array<{ start: number; end: number; type: string }> {
	const ranges: Array<{ start: number; end: number; type: string }> = [];
	let i = 0;

	while (i < length) {
		const type = charMap.get(i);
		if (type === undefined) {
			i++;
			continue;
		}
		const start = i;
		while (i < length && charMap.get(i) === type) i++;
		ranges.push({ start, end: i, type });
	}

	return ranges;
}

function buildPlainTextSegments(
	text: string,
	charMap: Map<number, "matched" | "unmatched">,
): HighlightSegment[] {
	const segments: HighlightSegment[] = [];
	let i = 0;

	while (i < text.length) {
		const type = charMap.get(i);
		if (type === undefined) {
			i++;
			continue;
		}
		const start = i;
		while (i < text.length && charMap.get(i) === type) i++;
		segments.push({
			type,
			text: text.slice(start, i),
			sourceStart: start,
			sourceEnd: i,
		});
	}

	return segments;
}
