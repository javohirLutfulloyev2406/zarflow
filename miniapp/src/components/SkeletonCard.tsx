export function SkeletonCard({ label }: { label: string }) {
  return (
    <div className="rounded-2xl bg-raised p-4">
      <div className="mb-2 h-3 w-1/3 animate-pulse rounded-full bg-muted/30" />
      <div className="h-6 w-2/3 animate-pulse rounded-full bg-muted/20" />
      <p className="mt-2 text-xs text-muted">{label}</p>
    </div>
  );
}
