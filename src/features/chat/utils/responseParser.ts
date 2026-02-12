export interface StructuredResponse {
    thinking?: string;
    plan?: string;
    explanation?: string;
    response?: string;
    raw?: string;
}

export function parseClaudeResponse(content: string): StructuredResponse {
    const result: StructuredResponse = { raw: content };

    const extract = (tag: string) => {
        const startTag = `<${tag}>`;
        const endTag = `</${tag}>`;
        const startIndex = content.indexOf(startTag);

        if (startIndex === -1) return undefined;

        const endIndex = content.indexOf(endTag, startIndex + startTag.length);

        // If end tag is missing (streaming), take everything until the end
        if (endIndex === -1) {
            return content.substring(startIndex + startTag.length).trim();
        }

        return content.substring(startIndex + startTag.length, endIndex).trim();
    };

    result.thinking = extract('thinking');
    result.plan = extract('plan');
    result.explanation = extract('explanation');
    result.response = extract('response');

    // If no tags found, treat the whole thing as response for backward compatibility
    if (!result.thinking && !result.plan && !result.explanation && !result.response) {
        result.response = content;
    }

    return result;
}
