import { Controller } from "@hotwired/stimulus";
import type { HighlightOptions } from "./index";
import { diffText } from "./index";

/**
 * Stimulus controller that renders a highlighted diff inside the element.
 *
 * Connect a `<div>` to this controller and provide `source-html` and
 * `target-text` values. On connect (or when either value changes) the
 * controller runs {@link diffText} and sets the element's `innerHTML` to the
 * highlighted source HTML.
 *
 * @example
 * ```html
 * <div data-controller="text-visual-diff"
 *      data-text-visual-diff-source-html-value="&lt;p&gt;Hello&lt;/p&gt;"
 *      data-text-visual-diff-target-text-value="Hello">
 * </div>
 * ```
 *
 * Optionally specify an `output` target to render into a nested element
 * instead of the controller element itself.
 */
export class DiffTextController extends Controller<HTMLElement> {
	static values = {
		/** HTML string whose visible text is compared. */
		sourceHtml: String,
		/** Plain text to compare against. */
		targetText: String,
		/** HTML tag for matched regions. Defaults to `"mark"`. */
		matchedTag: { type: String, default: "mark" },
		/** CSS class for matched regions. Defaults to `"diff-matched"`. */
		matchedClass: { type: String, default: "diff-matched" },
		/** HTML tag for unmatched regions. Defaults to `"mark"`. */
		unmatchedTag: { type: String, default: "mark" },
		/** CSS class for unmatched regions. Defaults to `"diff-unmatched"`. */
		unmatchedClass: { type: String, default: "diff-unmatched" },
	};

	declare sourceHtmlValue: string;
	declare targetTextValue: string;
	declare matchedTagValue: string;
	declare matchedClassValue: string;
	declare unmatchedTagValue: string;
	declare unmatchedClassValue: string;

	static targets = ["output"];

	declare hasOutputTarget: boolean;
	declare outputTarget: HTMLElement;

	connect() {
		this.render();
	}

	sourceHtmlValueChanged() {
		this.render();
	}

	targetTextValueChanged() {
		this.render();
	}

	render() {
		const options: HighlightOptions = {
			matchedTag: this.matchedTagValue,
			matchedClass: this.matchedClassValue,
			unmatchedTag: this.unmatchedTagValue,
			unmatchedClass: this.unmatchedClassValue,
		};

		const result = diffText(
			this.sourceHtmlValue,
			this.targetTextValue,
			options,
		);
		const target = this.hasOutputTarget ? this.outputTarget : this.element;
		target.innerHTML = result.highlightedSource;
	}
}
