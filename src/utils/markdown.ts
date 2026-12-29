import {marked} from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({
  breaks: true,
  gfm: true,
});

/**
 * Safely render CommonMark notes to sanitized HTML string.
 * Strips dangerous tags/attributes and hardens external links.
 */
export function renderMarkdown(source: string): string {
  if (!source || !source.trim()) {
    return '';
  }
  const rawHtml = marked.parse(source, {async: false});
  const sanitized = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'br', 'hr',
      'ul', 'ol', 'li',
      'strong', 'em', 'del', 'code', 'pre', 'blockquote',
      'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: ['href', 'title', 'rel', 'target'],
  });

  // Add rel="noopener noreferrer" to links via DOMParser (safe, no regex HTML hacking)
  const doc = new DOMParser().parseFromString(sanitized, 'text/html');
  doc.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href) && !href.startsWith('#')) {
      anchor.removeAttribute('href');
    } else if (/^https?:\/\//i.test(href)) {
      anchor.setAttribute('rel', 'noopener noreferrer');
      anchor.setAttribute('target', '_blank');
    }
  });
  return doc.body.innerHTML;
}
