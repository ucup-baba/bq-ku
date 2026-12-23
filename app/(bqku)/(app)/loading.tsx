export default function BerandaLoading() {
  return (
    <div className="animate-pulse space-y-5 motion-reduce:animate-none" role="status" aria-label="Memuat">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-40 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-64 rounded-kartu bg-slate-200/90 dark:bg-slate-800/80 lg:col-span-7" />
        <div className="h-64 rounded-kartu bg-slate-100 dark:bg-slate-800/60 lg:col-span-5" />
        <div className="h-44 rounded-kartu bg-slate-100 dark:bg-slate-800/60 lg:col-span-6" />
        <div className="h-44 rounded-kartu bg-slate-100 dark:bg-slate-800/60 lg:col-span-6" />
      </div>
    </div>
  );
}
