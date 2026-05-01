import type { WordDiff } from "./diff";
import type { TextMapping, Token } from "./tokenize";

/**
 * Options for customising the HTML tags and CSS classes used for highlighting.
 *
 * Every option is optional — omitting it falls back to a `<mark>` element with
 * the default class name.
 */
export interface HighlightOptions {
	/** HTML tag name for matched regions. Defaults to `"mark"`. */
	matchedTag?: string;
	/** CSS class name for matched regions. Defaults to `"diff-matched"`. */
	matchedClass?: string;
	/** HTML tag name for unmatched (removed) regions. Defaults to `"mark"`. */
	unmatchedTag?: string;
	/** CSS class name for unmatched (removed) regions. Defaults to `"diff-unmatched"`. */
	unmatchedClass?: string;
	/** HTML tag name for added regions (target-side). Defaults to `"mark"`. */
	addedTag?: string;
	/** CSS class name for added regions (target-side). Defaults to `"diff-added"`. */
	addedClass?: string;
	/**
	 * When `true`, whitespace-only deletions and insertions are highlighted.
	 * When `false` (default), whitespace-only diffs are silently ignored.
	 */
	showWhitespaceDiffs?: boolean;
}

/**
 * A single highlighted region inside the source HTML.
 *
 * Each segment corresponds to a contiguous run of characters that share the
 * same highlight type (matched or unmatched). Structural HTML tags split
 * segments — for example, `<p>Hello <b>world</b></p>` produces two matched
 * segments: `"Hello "` (before the `<b>`) and `"world"` (inside it).
 */
export interface HighlightSegment {
	/** Whether this region matched the target, was unmatched, or was added. */
	type: "matched" | "unmatched" | "added";
	/** The visible text content inside this region. */
	text: string;
	/** Start offset (inclusive) of this region within the original `sourceHtml`. */
	sourceStart: number;
	/** End offset (exclusive) of this region within the original `sourceHtml`. */
	sourceEnd: number;
}

/**
 * The highlighted source HTML together with its structured segments.
 */
export interface HighlightResult {
	/** Source HTML with highlight tags wrapped around matched and unmatched text. */
	highlightedSource: string;
	/** Structured segments describing each highlighted region. */
	segments: HighlightSegment[];
}

export function highlightSource(
	tokens: Token[],
	mapping: TextMapping,
	wordDiffs: WordDiff[],
	options: HighlightOptions = {},
): HighlightResult {
	const matchedTag = options.matchedTag ?? "mark";
	const matchedClass = options.matchedClass ?? "diff-matched";
	const unmatchedTag = options.unmatchedTag ?? "mark";
	const unmatchedClass = options.unmatchedClass ?? "diff-unmatched";

	const matchedOpen = `<${matchedTag} class="${matchedClass}">`;
	const matchedClose = `</${matchedTag}>`;
	const unmatchedOpen = `<${unmatchedTag} class="${unmatchedClass}">`;
	const unmatchedClose = `</${unmatchedTag}>`;

	const charRanges = buildSourceCharRanges(
		wordDiffs,
		options.showWhitespaceDiffs,
	);

	return highlightChars(
		tokens,
		mapping,
		charRanges,
		matchedOpen,
		matchedClose,
		unmatchedOpen,
		unmatchedClose,
	);
}

export function highlightTarget(
	targetText: string,
	wordDiffs: WordDiff[],
	options: HighlightOptions = {},
): string {
	const matchedTag = options.matchedTag ?? "mark";
	const matchedClass = options.matchedClass ?? "diff-matched";
	const addedTag = options.addedTag ?? "mark";
	const addedClass = options.addedClass ?? "diff-added";

	const matchedOpen = `<${matchedTag} class="${matchedClass}">`;
	const matchedClose = `</${matchedTag}>`;
	const addedOpen = `<${addedTag} class="${addedClass}">`;
	const addedClose = `</${addedTag}>`;

	const ranges = buildTargetCharRanges(wordDiffs, options.showWhitespaceDiffs);
	return highlightPlainText(
		targetText,
		ranges,
		matchedOpen,
		matchedClose,
		addedOpen,
		addedClose,
	);
}

function buildSourceCharRanges(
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

function buildTargetCharRanges(
	wordDiffs: WordDiff[],
	showWhitespaceDiffs?: boolean,
): Array<{ start: number; end: number; type: "matched" | "added" }> {
	const ranges: Array<{
		start: number;
		end: number;
		type: "matched" | "added";
	}> = [];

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

export function highlightPlainText(
	text: string,
	ranges: Array<{ start: number; end: number; type: string }>,
	matchedOpen: string,
	matchedClose: string,
	otherOpen: string,
	otherClose: string,
): string {
	if (ranges.length === 0) return escapeHtml(text);

	const sorted = [...ranges].sort((a, b) => a.start - b.start);
	const parts: string[] = [];
	let pos = 0;

	for (const range of sorted) {
		if (range.start > pos) {
			parts.push(escapeHtml(text.slice(pos, range.start)));
		}
		const open = range.type === "matched" ? matchedOpen : otherOpen;
		const close = range.type === "matched" ? matchedClose : otherClose;
		parts.push(open + escapeHtml(text.slice(range.start, range.end)) + close);
		pos = range.end;
	}
	if (pos < text.length) {
		parts.push(escapeHtml(text.slice(pos)));
	}

	return parts.join("");
}

export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function highlightChars(
	tokens: Token[],
	mapping: TextMapping,
	charRanges: Map<number, "matched" | "unmatched">,
	matchedOpen: string,
	matchedClose: string,
	unmatchedOpen: string,
	unmatchedClose: string,
): HighlightResult {
	const segments: HighlightSegment[] = [];
	let result = "";
	let inHighlight = false;
	let currentType: "matched" | "unmatched" | null = null;
	let segStart = 0;
	let segText = "";
	let segEnd = 0;

	function pushSegment() {
		if (currentType !== null && segText.length > 0) {
			segments.push({
				type: currentType,
				text: segText,
				sourceStart: segStart,
				sourceEnd: segEnd,
			});
			segText = "";
			segStart = -1;
		}
	}

	function closeHighlight() {
		if (inHighlight && currentType !== null) {
			result += currentType === "matched" ? matchedClose : unmatchedClose;
			pushSegment();
			inHighlight = false;
			currentType = null;
		}
	}

	function openHighlight(type: "matched" | "unmatched") {
		result += type === "matched" ? matchedOpen : unmatchedOpen;
		inHighlight = true;
		currentType = type;
		segStart = -1;
		segText = "";
		segEnd = 0;
	}

	function emitTagBreak() {
		if (inHighlight && currentType !== null) {
			pushSegment();
			result += currentType === "matched" ? matchedClose : unmatchedClose;
		}
	}

	function emitTagResume() {
		if (inHighlight && currentType !== null) {
			result += currentType === "matched" ? matchedOpen : unmatchedOpen;
		}
	}

	const textTokenSet = new Set(mapping.mappings.map((m) => m.tokenIndex));

	for (let idx = 0; idx < tokens.length; idx++) {
		const token = tokens[idx];

		if (token.type !== "text" || !textTokenSet.has(idx)) {
			emitTagBreak();
			result += escapeHtml(token.raw);
			emitTagResume();
			continue;
		}

		const mapEntry = mapping.mappings.find((m) => m.tokenIndex === idx);
		if (!mapEntry) {
			emitTagBreak();
			result += escapeHtml(token.raw);
			emitTagResume();
			continue;
		}

		const raw = token.raw;
		const tc = token.textContent ?? raw;

		if (raw !== tc) {
			const prefixLen = raw.indexOf(tc);
			const suffixStart = prefixLen + tc.length;

			emitTagBreak();
			result += escapeHtml(raw.slice(0, prefixLen));
			emitTagResume();

			for (let ci = 0; ci < tc.length; ci++) {
				const extractedCharIdx = mapEntry.charStart + ci;
				const charType = charRanges.get(extractedCharIdx);

				if (charType !== undefined && !inHighlight) {
					closeHighlight();
					openHighlight(charType);
					segStart = token.offset + prefixLen + ci;
				} else if (
					charType !== undefined &&
					inHighlight &&
					charType !== currentType
				) {
					closeHighlight();
					openHighlight(charType);
					segStart = token.offset + prefixLen + ci;
				} else if (charType === undefined && inHighlight) {
					closeHighlight();
				}

				if (charType !== undefined && inHighlight) {
					if (segStart === -1) segStart = token.offset + prefixLen + ci;
					segText += tc[ci];
					segEnd = token.offset + prefixLen + ci + 1;
				}
				result += tc[ci];
			}

			emitTagBreak();
			result += escapeHtml(raw.slice(suffixStart));
			emitTagResume();
			continue;
		}

		for (let ci = 0; ci < raw.length; ci++) {
			const extractedCharIdx = mapEntry.charStart + ci;
			const charType = charRanges.get(extractedCharIdx);

			if (charType !== undefined && !inHighlight) {
				closeHighlight();
				openHighlight(charType);
				segStart = token.offset + ci;
			} else if (
				charType !== undefined &&
				inHighlight &&
				charType !== currentType
			) {
				closeHighlight();
				openHighlight(charType);
				segStart = token.offset + ci;
			} else if (charType === undefined && inHighlight) {
				closeHighlight();
			}

			if (charType !== undefined && inHighlight) {
				if (segStart === -1) segStart = token.offset + ci;
				segText += raw[ci];
				segEnd = token.offset + ci + 1;
			}
			result += raw[ci];
		}
	}

	closeHighlight();

	return { highlightedSource: result, segments };
}
