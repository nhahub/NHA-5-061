// The page width and side padding used everywhere, so every section lines up
// (design system: 20px margins on phones, 32px on tablets, 48px on desktops).
export function Container({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 ${className}`}>{children}</div>;
}
