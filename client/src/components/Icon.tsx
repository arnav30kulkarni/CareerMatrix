/** Inline SVG icons carried over from the prototype. All markup here is static. */

const S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

const ICONS = {
  sun: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>`,
  download: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 19h16"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.4 6.4L3 16M3 21v-5h5"/></svg>`,
  target: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>`,
  star: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M12 3l2.6 5.9 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3.1 1.4-6.3-4.8-4.3 6.4-.6L12 3Z"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>`,
  seal: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/></svg>`,
  close: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  reports: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>`,
  user: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>`,
  play: `<svg viewBox="0 0 24 24" ${S} stroke-width="2"><path d="M7 4.5v15l12-7.5-12-7.5Z"/></svg>`,
  brand: `<svg viewBox="0 0 26 26" fill="none"><circle cx="13" cy="13" r="11.5" stroke="currentColor" stroke-width="1.4"/><path d="M13 6L15 11.5L20 13L15 14.5L13 20L11 14.5L6 13L11 11.5L13 6Z" fill="currentColor"/></svg>`,

  // Section icons: badges, watermarks and trail markers.
  math: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M3 21V3M3 21H21"/><path d="M5 17c3 0 3-10 7-10s2 6 6 6"/></svg>`,
  science: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M9 3h6M10 3v6.2L4.6 18.7A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.3L14 9.2V3"/><path d="M7.3 15h9.4"/></svg>`,
  language: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M12 6.5c-1.8-1.4-4.3-2-7-2v13c2.7 0 5.2.6 7 2 1.8-1.4 4.3-2 7-2v-13c-2.7 0-5.2.6-7 2Z"/><path d="M12 6.5v13"/></svg>`,
  commerce: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M4 20V12M10 20V8M16 20V14M20 20V4"/></svg>`,
  creativity: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M12 3a9 8 0 1 0 0 16c1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.9-4-6-9-6Z"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="9.5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`,
  personality: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></svg>`,
  leadership: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/></svg>`,
  eq: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><path d="M12 20s-7-4.4-9.5-9C.8 7.6 2.6 4 6 4c2 0 3.3 1.1 4 2.2C10.7 5.1 12 4 14 4c3.4 0 5.2 3.6 3.5 7-2.5 4.6-9.5 9-9.5 9Z"/><path d="M4.5 11h3l1.5-2.5 2 4 1.5-2.5h5.5"/></svg>`,
  technical: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.5-2.4.6a7.6 7.6 0 0 0-1.7-1L14.8 3h-4l-.5 2.6a7.6 7.6 0 0 0-1.7 1l-2.4-.6-2 3.5L6.2 11a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.5 2.4-.6a7.6 7.6 0 0 0 1.7 1l.5 2.6h4l.5-2.6a7.6 7.6 0 0 0 1.7-1l2.4.6 2-3.5-2-1.5Z"/></svg>`,
  interest: `<svg viewBox="0 0 24 24" ${S} stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M15.2 8.8l-2 5.2-5.2 2 2-5.2 5.2-2Z"/></svg>`,
} as const;

export type IconName = keyof typeof ICONS;

export function isIconName(name: string): name is IconName {
  return name in ICONS;
}

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ display: 'contents' }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
