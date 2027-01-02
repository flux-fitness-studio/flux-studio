// Plain text from Sanity → paragraphs. Editors leave a blank line between
// paragraphs (one or more empty lines, or lines with only spaces); each part
// is trimmed and empty parts are dropped. Text with no blank line is one
// paragraph. Used by About's intro (01-02). Tests: paragraphs.test.ts
export function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n[ \t]*(?:\r?\n[ \t]*)+/)
    .map((part) => part.trim())
    .filter(Boolean);
}
