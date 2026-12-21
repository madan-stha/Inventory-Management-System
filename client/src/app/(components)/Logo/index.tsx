/** The Rootstock mark. Keep in step with app/icon.svg, the browser-tab icon. */
const Logo = ({ className = "h-8 w-8" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
    <rect width="32" height="32" rx="8" fill="#2c5a43" />
    <path
      d="M16 26V14M12 26h8"
      stroke="#dff0e5"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path d="M16 15c0-4 2.5-7 7-7 0 4.5-3 7-7 7z" fill="#7fd3a2" />
    <path d="M16 18c0-3.5-2.2-6-6.5-6 0 4 2.6 6 6.5 6z" fill="#b9e6c9" />
  </svg>
);

export default Logo;
