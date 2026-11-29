export function SkeletonCard({ label }: { label: string }) {
  return (
    <div className="rounded-2xl bg-raised p-4">
      <div className="zf-shimmer mb-2 h-3 w-1/3 rounded-full" />
      <div className="zf-shimmer h-6 w-2/3 rounded-full" />
      <p className="mt-2 text-xs text-muted">{label}</p>
    </div>
  );
}
