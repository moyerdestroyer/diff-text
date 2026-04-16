export type EditType = "equal" | "insert" | "delete";

export interface DiffLine {
	type: EditType;
	line: string;
	sourceLineIndex?: number;
	targetLineIndex?: number;
}

export interface WordEdit {
	type: EditType;
	text: string;
}

export interface WordDiff extends WordEdit {
	sourceStart: number;
	sourceEnd: number;
	targetStart: number;
	targetEnd: number;
}

interface WordPos {
	text: string;
	start: number;
	end: number;
}

export function diffLines(
	sourceLines: string[],
	targetLines: string[],
): DiffLine[] {
	const trace = myersDiff(sourceLines, targetLines);
	const edits = backtrack(trace, sourceLines, targetLines);

	const result: DiffLine[] = [];
	let si = 0;
	let ti = 0;

	for (const edit of edits) {
		if (edit === "equal") {
			result.push({
				type: "equal",
				line: sourceLines[si],
				sourceLineIndex: si,
				targetLineIndex: ti,
			});
			si++;
			ti++;
		} else if (edit === "delete") {
			result.push({
				type: "delete",
				line: sourceLines[si],
				sourceLineIndex: si,
			});
			si++;
		} else {
			result.push({
				type: "insert",
				line: targetLines[ti],
				targetLineIndex: ti,
			});
			ti++;
		}
	}

	return result;
}

export function diffWords(sourceLine: string, targetLine: string): WordEdit[] {
	const sourceWords = splitWords(sourceLine);
	const targetWords = splitWords(targetLine);

	if (sourceWords.length === 0 && targetWords.length === 0) return [];
	if (sourceWords.length === 0)
		return targetWords.map((w) => ({ type: "insert" as EditType, text: w }));
	if (targetWords.length === 0)
		return sourceWords.map((w) => ({ type: "delete" as EditType, text: w }));

	const trace = myersDiff(sourceWords, targetWords);
	const edits = backtrack(trace, sourceWords, targetWords);

	const result: WordEdit[] = [];
	let si = 0;
	let ti = 0;

	for (const edit of edits) {
		if (edit === "equal") {
			result.push({ type: "equal", text: sourceWords[si] });
			si++;
			ti++;
		} else if (edit === "delete") {
			result.push({ type: "delete", text: sourceWords[si] });
			si++;
		} else {
			result.push({ type: "insert", text: targetWords[ti] });
			ti++;
		}
	}

	return result;
}

export function diffWordsFull(
	sourceText: string,
	targetText: string,
): WordDiff[] {
	const sourceWords = splitWordsWithPositions(sourceText);
	const targetWords = splitWordsWithPositions(targetText);

	if (sourceWords.length === 0 && targetWords.length === 0) return [];

	const sourceTexts = sourceWords.map((w) => w.text);
	const targetTexts = targetWords.map((w) => w.text);

	const trace = myersDiff(sourceTexts, targetTexts);
	const edits = backtrack(trace, sourceTexts, targetTexts);

	const result: WordDiff[] = [];
	let si = 0;
	let ti = 0;

	for (const edit of edits) {
		if (edit === "equal") {
			result.push({
				type: "equal",
				text: sourceWords[si].text,
				sourceStart: sourceWords[si].start,
				sourceEnd: sourceWords[si].end,
				targetStart: targetWords[ti].start,
				targetEnd: targetWords[ti].end,
			});
			si++;
			ti++;
		} else if (edit === "delete") {
			result.push({
				type: "delete",
				text: sourceWords[si].text,
				sourceStart: sourceWords[si].start,
				sourceEnd: sourceWords[si].end,
				targetStart: -1,
				targetEnd: -1,
			});
			si++;
		} else {
			result.push({
				type: "insert",
				text: targetWords[ti].text,
				sourceStart: -1,
				sourceEnd: -1,
				targetStart: targetWords[ti].start,
				targetEnd: targetWords[ti].end,
			});
			ti++;
		}
	}

	return result;
}

function splitWordsWithPositions(text: string): WordPos[] {
	const words: WordPos[] = [];
	let i = 0;
	while (i < text.length) {
		let j = i;
		if (/\s/.test(text[i])) {
			while (j < text.length && /\s/.test(text[j])) j++;
		} else if (/\p{P}/u.test(text[i])) {
			j = i + 1;
		} else {
			while (
				j < text.length &&
				!/\s/.test(text[j]) &&
				!/\p{P}/u.test(text[j])
			) {
				j++;
			}
		}
		words.push({ text: text.slice(i, j), start: i, end: j });
		i = j;
	}
	return words;
}

function splitWords(text: string): string[] {
	const words: string[] = [];
	let current = "";
	for (const ch of text) {
		if (/\s/.test(ch)) {
			if (current) words.push(current);
			words.push(ch);
			current = "";
		} else if (/\p{P}/u.test(ch)) {
			if (current) words.push(current);
			words.push(ch);
			current = "";
		} else {
			current += ch;
		}
	}
	if (current) words.push(current);
	return words;
}

function myersDiff(a: string[], b: string[]): number[][] {
	const n = a.length;
	const m = b.length;
	const max = n + m;
	const v = new Map<number, number>();
	const trace: number[][] = [];

	v.set(1, 0);

	for (let d = 0; d <= max; d++) {
		const currentV: number[] = [];
		for (let k = -d; k <= d; k += 2) {
			let x: number;
			if (k === -d || (k !== d && (v.get(k - 1) ?? 0) < (v.get(k + 1) ?? 0))) {
				x = v.get(k + 1) ?? 0;
			} else {
				x = (v.get(k - 1) ?? 0) + 1;
			}

			let y = x - k;

			while (x < n && y < m && a[x] === b[y]) {
				x++;
				y++;
			}

			v.set(k, x);

			if (x >= n && y >= m) {
				currentV.length = 0;
				for (const [key, val] of v) {
					currentV[key + max] = val;
				}
				trace.push(currentV);
				return trace;
			}
		}

		const snapshot: number[] = [];
		for (const [key, val] of v) {
			snapshot[key + max] = val;
		}
		trace.push(snapshot);
	}

	return trace;
}

type Edit = "equal" | "insert" | "delete";

function backtrack(trace: number[][], a: string[], b: string[]): Edit[] {
	const n = a.length;
	const m = b.length;
	const max = n + m;
	const edits: Edit[] = [];

	let x = n;
	let y = m;

	for (let d = trace.length - 1; d > 0; d--) {
		const prevV = trace[d - 1];
		const k = x - y;

		let prevK: number;
		if (
			k === -d ||
			(k !== d && getVal(prevV, k - 1, max) < getVal(prevV, k + 1, max))
		) {
			prevK = k + 1;
		} else {
			prevK = k - 1;
		}

		const prevX = getVal(prevV, prevK, max);
		const prevY = prevX - prevK;

		while (x > prevX && y > prevY) {
			edits.push("equal");
			x--;
			y--;
		}

		if (d > 0) {
			if (x === prevX) {
				edits.push("insert");
				y--;
			} else {
				edits.push("delete");
				x--;
			}
		}
	}

	while (x > 0 && y > 0) {
		edits.push("equal");
		x--;
		y--;
	}
	while (x > 0) {
		edits.push("delete");
		x--;
	}
	while (y > 0) {
		edits.push("insert");
		y--;
	}

	edits.reverse();
	return edits;
}

function getVal(arr: number[], k: number, offset: number): number {
	return arr[k + offset] ?? 0;
}
