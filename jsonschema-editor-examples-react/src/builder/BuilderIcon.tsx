export function BuilderIcon({ name }: { name: string }) {
  return (
    <svg className="jsb-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === "mark" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <path d="M8 9h8M8 12h6M8 15h4" />
        </g>
      ) : null}
      {name === "forms" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 4h8l4 4v12H7z" />
          <path d="M15 4v4h4M9 12h6M9 16h4" />
        </g>
      ) : null}
      {name === "plus" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 5v14M5 12h14" />
        </g>
      ) : null}
      {name === "pencil" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5z" />
          <path d="M13.5 7l3.5 3.5" />
        </g>
      ) : null}
      {name === "trash" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 7h14M9 7V5h6v2M8 7l1 12h6l1-12" />
        </g>
      ) : null}
      {name === "editor" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 6h14v12H5z" />
          <path d="M8 10h3M8 14h6" />
          <circle cx="16" cy="10" r="1.2" fill="currentColor" stroke="none" />
        </g>
      ) : null}
      {name === "form" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="5" y="4" width="14" height="16" rx="2" />
          <path d="M8 9h8M8 13h8M8 17h5" />
        </g>
      ) : null}
      {name === "json" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 5c-2 0-3 1.2-3 3v2c0 1-.6 1.6-1.5 2 .9.4 1.5 1 1.5 2v2c0 1.8 1 3 3 3" />
          <path d="M16 5c2 0 3 1.2 3 3v2c0 1 .6 1.6 1.5 2-.9.4-1.5 1-1.5 2v2c0 1.8-1 3-3 3" />
        </g>
      ) : null}
      {name === "layout" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M4 10h16M10 10v9" />
        </g>
      ) : null}
      {name === "code" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" />
        </g>
      ) : null}
      {name === "globe" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c2.5 2.4 2.5 13.6 0 16M12 4c-2.5 2.4-2.5 13.6 0 16" />
        </g>
      ) : null}
      {name === "palette" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 4a8 8 0 1 0 0 16h1.2a2 2 0 0 0 0-4H12" />
          <circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="15.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
        </g>
      ) : null}
      {name === "external" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M10 6H6v12h12v-4" />
          <path d="M12 12l6-6M14 6h4v4" />
        </g>
      ) : null}
      {name === "spark" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8z" />
        </g>
      ) : null}
      {name === "chevron" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 10l5 5 5-5" />
        </g>
      ) : null}
      {![
        "mark",
        "forms",
        "plus",
        "pencil",
        "trash",
        "editor",
        "form",
        "json",
        "layout",
        "code",
        "globe",
        "palette",
        "external",
        "spark",
        "chevron",
      ].includes(name) ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
        </g>
      ) : null}
    </svg>
  );
}
