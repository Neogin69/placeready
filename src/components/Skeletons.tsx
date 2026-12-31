export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="glass-card rounded-[24px] p-6 animate-pulse space-y-4">
      <div className="h-5 w-36 rounded-md bg-slate-900/[0.07] dark:bg-white/[0.09]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-2 py-2 border-t border-slate-200/70 dark:border-white/[0.06]">
          <div className="h-4 w-2/3 rounded-md bg-slate-900/[0.07] dark:bg-white/[0.09]" />
          <div className="h-3 w-1/2 rounded-md bg-slate-900/[0.05] dark:bg-white/[0.06]" />
        </div>
      ))}
    </div>
  );
}

export function PageBootLoader() {
  return (
    <div className="min-h-screen fluted-backdrop flex items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-4 animate-pulse">
        <div className="h-8 w-36 mx-auto rounded-lg bg-[#2563EB]/25 dark:bg-[#2DD4BF]/25" />
        <div className="h-4 w-56 mx-auto rounded-lg bg-slate-900/[0.08] dark:bg-white/[0.1]" />
      </div>
    </div>
  );
}
