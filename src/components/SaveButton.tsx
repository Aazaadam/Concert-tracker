export function SaveButton({ name, saved, onToggle }: { name: string; saved: boolean; onToggle: () => void }) {
  return (
    <button className="save" aria-pressed={saved} aria-label={`Save ${name}`} onClick={onToggle}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M6 3.5h12v17l-6-4.6-6 4.6z" />
      </svg>
    </button>
  )
}
