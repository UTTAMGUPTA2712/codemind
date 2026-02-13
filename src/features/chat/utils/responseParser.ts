export interface StructuredResponse {
    thinking?: string;
    plan?: string;
    explanation?: string;
    response?: string;
    raw?: string;
}

export function parseClaudeResponse(content: string): StructuredResponse {
    const result: StructuredResponse = { raw: content };

    const firstTagMatch = content.match(/<(thinking|plan|explanation|response)>/i);
    const firstTagIndex = firstTagMatch ? firstTagMatch.index! : -1;

    // If there's text before the first tag, assume it's part of thinking
    if (firstTagIndex > 0) {
        result.thinking = content.substring(0, firstTagIndex).trim();
    }

    const extract = (tag: string) => {
        const startTag = `<${tag}>`;
        const endTag = `</${tag}>`;
        const startIndex = content.indexOf(startTag);

        if (startIndex === -1) return undefined;

        const contentStart = startIndex + startTag.length;
        const endIndex = content.indexOf(endTag, contentStart);

        // If end tag is missing (streaming), take everything until the end
        if (endIndex === -1) {
            return content.substring(contentStart).trim();
        }

        return content.substring(contentStart, endIndex).trim();
    };

    const thinking = extract('thinking');
    if (thinking) result.thinking = (result.thinking ? result.thinking + '\n' : '') + thinking;

    result.plan = extract('plan');
    result.explanation = extract('explanation');
    result.response = extract('response');

    // If no tags found at all, treat the whole thing as response
    if (!result.thinking && !result.plan && !result.explanation && !result.response) {
        result.response = content;
    }

    return result;
}

