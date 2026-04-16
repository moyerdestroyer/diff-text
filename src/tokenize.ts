export type TokenType = "tag" | "text" | "comment";

export interface Token {
	type: TokenType;
	raw: string;
	offset: number;
	textContent?: string;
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
				tokens.push({ type: "text", raw, offset: i, textContent });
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
			tokens.push({ type: "text", raw, offset: i, textContent: raw });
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
