import {svg, type TemplateResult} from 'lit';

/**
 * Minimal stroke-based inline SVG icons (zero external icon dependency).
 * All icons are aria-hidden; interactive labels live on their parent button.
 */
function icon(content: TemplateResult, size = 18): TemplateResult {
  return svg`
    <svg
      width=${size}
      height=${size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      ${content}
    </svg>
  `;
}

export const icons = {
  projects: (s = 18) =>
    icon(svg`<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />`, s),
  tests: (s = 18) =>
    icon(svg`<path d="M10 2v7.31L4.59 18.6A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.71-2.4L14 9.31V2" /><path d="M8.5 2h7" /><path d="M7 15h10" />`, s),
  firings: (s = 18) =>
    icon(svg`<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />`, s),
  data: (s = 18) =>
    icon(svg`<ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" />`, s),
  plus: (s = 18) =>
    icon(svg`<path d="M12 5v14" /><path d="M5 12h14" />`, s),
  search: (s = 18) =>
    icon(svg`<circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />`, s),
  camera: (s = 18) =>
    icon(svg`<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" />`, s),
  upload: (s = 18) =>
    icon(svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />`, s),
  download: (s = 18) =>
    icon(svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />`, s),
  close: (s = 18) =>
    icon(svg`<path d="M18 6 6 18" /><path d="m6 6 12 12" />`, s),
  back: (s = 18) =>
    icon(svg`<path d="m15 18-6-6 6-6" />`, s),
  edit: (s = 18) =>
    icon(svg`<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />`, s),
  trash: (s = 18) =>
    icon(svg`<path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />`, s),
  arrowUp: (s = 18) =>
    icon(svg`<path d="m18 15-6-6-6 6" />`, s),
  arrowDown: (s = 18) =>
    icon(svg`<path d="m6 9 6 6 6-6" />`, s),
  sun: (s = 18) =>
    icon(svg`<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />`, s),
  moon: (s = 18) =>
    icon(svg`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />`, s),
  tag: (s = 18) =>
    icon(svg`<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" /><path d="M7 7h.01" />`, s),
  link: (s = 18) =>
    icon(svg`<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />`, s),
  image: (s = 18) =>
    icon(svg`<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />`, s),
  install: (s = 18) =>
    icon(svg`<rect x="4" y="2" width="16" height="20" rx="2" /><path d="M12 8v8" /><path d="m8.5 12.5 3.5 3.5 3.5-3.5" />`, s),
  switchCam: (s = 18) =>
    icon(svg`<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" />`, s),
  layers: (s = 18) =>
    icon(svg`<polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" />`, s),
  note: (s = 18) =>
    icon(svg`<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />`, s),
  check: (s = 18) =>
    icon(svg`<polyline points="20 6 9 17 4 12" />`, s),
};
