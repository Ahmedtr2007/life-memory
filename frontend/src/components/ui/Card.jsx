export function Card({ className = '', children, ...props }) {
  return (
    <section
      className={`rounded-card bg-surface-0 shadow-card ring-1 ring-slate-200/70 ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}
