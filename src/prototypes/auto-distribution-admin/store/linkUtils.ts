export function parseLinks(text: string): string[] {
    const links = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => /^https?:\/\//i.test(line));
    return Array.from(new Set(links));
}

export function isDhgateLink(link: string): boolean {
    try {
        const url = new URL(link);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
        return /(^|\.)dhgate\.com$/i.test(url.hostname);
    } catch {
        return false;
    }
}

export function parseDhgateLinks(text: string): string[] {
    return parseLinks(text).filter(isDhgateLink);
}
