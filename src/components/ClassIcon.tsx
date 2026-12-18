export function ClassIcon({ cls, className = "class-svg" }: { cls: string; className?: string }) {
  switch (cls) {
    case "DEATHKNIGHT":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 3.2c-3.5 0-5.8 2.4-5.8 5.5 0 2 1 3.5 2.3 4.3v2.3c0 .8.6 1.4 1.4 1.4h4.2c.8 0 1.4-.6 1.4-1.4V13c1.3-.8 2.3-2.3 2.3-4.3 0-3.1-2.3-5.5-5.8-5.5z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
          <circle cx="7.9" cy="9.2" r="1.15" fill="currentColor" />
          <circle cx="12.1" cy="9.2" r="1.15" fill="currentColor" />
          <path d="M8.5 14v2.5M11.5 14v2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case "DEMONHUNTER":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 15.5C3.2 11 5.5 5.8 11 3.5c-2.6 2.8-3 6.2-1.2 9.2M16 4.5c.8 4.5-1.5 9.7-7 12 2.6-2.8 3-6.2 1.2-9.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="10" cy="10" r="1.5" fill="currentColor" />
        </svg>
      )
    case "DRUID":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M15.8 4.2C9.5 4.4 5.2 7.8 4.5 14.5c5.8.2 10.6-3.4 11.3-10.3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4.2 15.8c2.4-2.8 5.2-5.2 9.3-7.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case "HUNTER":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.5 4.5c5.2 1.4 8.6 4.8 10 10" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          <path d="M5.5 4.5l10 10" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          <path d="M4.5 15.5L15 5M11.5 4.8h3.7v3.7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case "MAGE":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 2.5l1.9 5.6L17.5 10l-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9L10 2.5z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
          <circle cx="10" cy="10" r="1.7" fill="currentColor" />
        </svg>
      )
    case "PALADIN":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 2.8l6 2.3v4.7c0 3.7-2.5 6.3-6 7.5-3.5-1.2-6-3.8-6-7.5V5.1l6-2.3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 6.5v6.8M7.2 9.4h5.6" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      )
    case "PRIEST":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 2.5v2.6M10 14.9v2.6M2.5 10h2.6M14.9 10h2.6M4.7 4.7l1.9 1.9M13.4 13.4l1.9 1.9M15.3 4.7l-1.9 1.9M6.6 13.4l-1.9 1.9" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
        </svg>
      )
    case "ROGUE":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4.2 15.8L14.8 4.2l1 1-10.6 11.6zM15.8 15.8L5.2 4.2l-1 1 10.6 11.6z" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M4.2 12.6l3.2 3.2M15.8 12.6l-3.2 3.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      )
    case "SHAMAN":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M11.6 2.5L5.2 10.8h4.5l-1.3 6.7 6.4-8.3h-4.5l1.3-6.7z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )
    case "WARLOCK":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10.4 2.6c1 3.2.2 5-1.5 6.8 2.4-.5 4.6 1 5.1 3.2.9 3.6-1.9 5.9-4.7 5.9-3.3 0-5.5-2.6-5.5-5.7 0-2.7 1.5-4.7 3.2-6.6.7 1.8 1.8 2.6 2.7 2.4-.6-2.2.4-4.2.7-6z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
        </svg>
      )
    case "WARRIOR":
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M15.2 3.8l-7.8 7.8M4.8 15.2l3.8-3.8M6.6 9.6l3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M11.5 3.8h3.7v3.7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5.2 4.5l4.2 4.2M14.8 14.8l-3.4-3.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" />
        </svg>
      )
    default:
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="6.8" stroke="currentColor" strokeWidth="1.55" />
          <path d="M10 6.2c2.1 0 3.6 1.5 3.6 3.5 0 2.3-2 3.7-4.1 3.4-1.8-.3-2.9-1.8-2.6-3.4.3-1.4 1.6-2.1 2.8-1.8 1 .3 1.4 1.2 1 2-.3.6-1 .8-1.5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
  }
}
