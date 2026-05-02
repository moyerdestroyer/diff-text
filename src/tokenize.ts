export type TokenType = "tag" | "text" | "comment";

export interface Token {
	type: TokenType;
	raw: string;
	offset: number;
	textContent?: string;
	charRanges?: Array<{ rawStart: number; rawEnd: number }>;
}

const NAMED_ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: "\u00A0",
	copy: "\u00A9",
	reg: "\u00AE",
	trade: "\u2122",
	hellip: "\u2026",
	mdash: "\u2014",
	ndash: "\u2013",
	lsquo: "\u2018",
	rsquo: "\u2019",
	ldquo: "\u201C",
	rdquo: "\u201D",
	bull: "\u2022",
	deg: "\u00B0",
	plusmn: "\u00B1",
	times: "\u00D7",
	divide: "\u00F7",
	euro: "\u20AC",
	pound: "\u00A3",
	yen: "\u00A5",
	cent: "\u00A2",
};

function decodeHtmlEntity(entity: string): string | undefined {
	if (entity.startsWith("&#x") || entity.startsWith("&#X")) {
		const code = parseInt(entity.slice(3, -1), 16);
		if (!Number.isNaN(code)) {
			try {
				return String.fromCodePoint(code);
			} catch {
				return undefined;
			}
		}
	} else if (entity.startsWith("&#")) {
		const code = parseInt(entity.slice(2, -1), 10);
		if (!Number.isNaN(code)) {
			try {
				return String.fromCodePoint(code);
			} catch {
				return undefined;
			}
		}
	} else if (entity.startsWith("&") && entity.endsWith(";")) {
		const name = entity.slice(1, -1);
		return NAMED_ENTITIES[name];
	}
	return undefined;
}

export function decodeHtmlEntities(raw: string): {
	text: string;
	charRanges: Array<{ rawStart: number; rawEnd: number }>;
} {
	const charRanges: Array<{ rawStart: number; rawEnd: number }> = [];
	let text = "";
	let i = 0;

	while (i < raw.length) {
		if (raw[i] === "&") {
			const end = raw.indexOf(";", i + 1);
			if (end !== -1) {
				const entity = raw.slice(i, end + 1);
				const decoded = decodeHtmlEntity(entity);
				if (decoded !== undefined) {
					for (let j = 0; j < decoded.length; j++) {
						charRanges.push({ rawStart: i, rawEnd: end + 1 });
					}
					text += decoded;
					i = end + 1;
					continue;
				}
			}
		}
		charRanges.push({ rawStart: i, rawEnd: i + 1 });
		text += raw[i];
		i++;
	}

	return { text, charRanges };
}

export function tokenize(html: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;

	while (i < html.length) {
		if (html[i] === "<") {
			if (html.startsWith("<!--", i)) {
				const end = html.indexOf("-->", i + 4);
				const close = end === -1 ? html.length : end + 3;
				tokens.push({ type: "comment", raw: html.slice(i, close), offset: i });
				i = close;
			} else if (html.startsWith("<![CDATA[", i)) {
				const end = html.indexOf("]]>", i + 9);
				const close = end === -1 ? html.length : end + 3;
				const raw = html.slice(i, close);
				const textContent = html.slice(i + 9, end === -1 ? html.length : end);
				const charRanges: Array<{ rawStart: number; rawEnd: number }> = [];
				for (let j = 0; j < textContent.length; j++) {
					charRanges.push({ rawStart: j + 9, rawEnd: j + 10 });
				}
				tokens.push({ type: "text", raw, offset: i, textContent, charRanges });
				i = close;
			} else {
				const end = findTagEnd(html, i);
				tokens.push({ type: "tag", raw: html.slice(i, end), offset: i });
				i = end;
			}
		} else {
			let end = i;
			while (end < html.length && html[end] !== "<") {
				end++;
			}
			const raw = html.slice(i, end);
			const { text, charRanges } = decodeHtmlEntities(raw);
			tokens.push({
				type: "text",
				raw,
				offset: i,
				textContent: text,
				charRanges,
			});
			i = end;
		}
	}

	return tokens;
}

function findTagEnd(html: string, start: number): number {
	let i = start + 1;
	while (i < html.length) {
		if (html[i] === '"') {
			i++;
			while (i < html.length && html[i] !== '"') i++;
			i++;
		} else if (html[i] === "'") {
			i++;
			while (i < html.length && html[i] !== "'") i++;
			i++;
		} else if (html[i] === ">") {
			return i + 1;
		} else {
			i++;
		}
	}
	return html.length;
}

export function extractTextFromTokens(tokens: Token[]): string {
	return tokens
		.filter((t) => t.type === "text")
		.map((t) => t.textContent ?? "")
		.join("");
}

export interface TextMapping {
	extractedText: string;
	mappings: {
		tokenIndex: number;
		charStart: number;
		charEnd: number;
	}[];
}

export function buildTextMapping(tokens: Token[]): TextMapping {
	let extractedText = "";
	const mappings: TextMapping["mappings"] = [];
	let charPos = 0;

	for (let idx = 0; idx < tokens.length; idx++) {
		const token = tokens[idx];
		if (token.type === "text" && token.textContent) {
			const len = token.textContent.length;
			mappings.push({
				tokenIndex: idx,
				charStart: charPos,
				charEnd: charPos + len,
			});
			extractedText += token.textContent;
			charPos += len;
		}
	}

	return { extractedText, mappings };
}
