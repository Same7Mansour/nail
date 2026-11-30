function ThemeSwitch({ checked, onChange, label = "Theme" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`theme-switch ${checked ? "theme-switch-active" : ""}`}
      title={label}
    >
      <span className="theme-switch-track">
        <span className="theme-switch-thumb">
          <span className="theme-switch-glyph">{checked ? "L" : "D"}</span>
        </span>
      </span>
    </button>
  );
}

export default ThemeSwitch;

