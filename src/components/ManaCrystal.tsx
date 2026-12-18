export function ManaCrystal({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={active ? "mana-crystal active" : "mana-crystal"}
      onClick={onClick}
      aria-pressed={active}
      aria-label={`法力值 ${label}`}
      title={`法力值 ${label}`}
    >
      <svg className="mana-crystal-svg" viewBox="0 0 40 44" aria-hidden="true">
        {/* Outer bevel shell */}
        <polygon className="mc-rim" points="20,1 37,11 37,33 20,43 3,33 3,11" />
        {/* Top-left bright facet */}
        <polygon className="mc-tl" points="20,2.6 4.6,11.6 10.4,14.8 20,9.2" />
        {/* Top-right sky facet */}
        <polygon className="mc-tr" points="20,2.6 35.4,11.6 29.6,14.8 20,9.2" />
        {/* Left mid facet */}
        <polygon className="mc-l" points="4.6,11.6 4.6,32.4 10.4,29.2 10.4,14.8" />
        {/* Right deep facet */}
        <polygon className="mc-r" points="35.4,11.6 35.4,32.4 29.6,29.2 29.6,14.8" />
        {/* Bottom-left cobalt facet */}
        <polygon className="mc-bl" points="4.6,32.4 20,41.4 20,34.8 10.4,29.2" />
        {/* Bottom-right shadow facet */}
        <polygon className="mc-br" points="35.4,32.4 20,41.4 20,34.8 29.6,29.2" />
        {/* Center gemstone table */}
        <polygon className="mc-core" points="20,9.2 29.6,14.8 29.6,29.2 20,34.8 10.4,29.2 10.4,14.8" />
        {/* Upper crystal glint */}
        <polygon className="mc-glint" points="20,9.2 29.6,14.8 10.4,21.5 10.4,14.8" />
        {/* Crisp facet ridge lines */}
        <polyline className="mc-edge-hi" points="4.6,11.6 20,2.6 35.4,11.6" fill="none" />
        <polygon className="mc-edge-in" points="20,9.2 29.6,14.8 29.6,29.2 20,34.8 10.4,29.2 10.4,14.8" fill="none" />
      </svg>
      <span className={label.length >= 3 ? "mana-crystal-num is-wide" : "mana-crystal-num"}>{label}</span>
    </button>
  )
}
