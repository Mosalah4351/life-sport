/**
 * Skeleton — pulsing placeholder for loading states.
 * Use instead of spinners for content-shaped loading feedback.
 */

/** Single block skeleton */
export default function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse bg-surface-200 rounded-lg ${className}`} />
  );
}

/** A row of skeleton cells mimicking a table row */
export function SkeletonRow({ cols = 5 }) {
  return (
    <tr className="border-b border-surface-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 animate-pulse bg-surface-200 rounded" />
        </td>
      ))}
    </tr>
  );
}

/** Stat card skeleton matching the h-32 AdminDashboard StatCard */
export function SkeletonCard() {
  return (
    <div className="bg-white p-5 rounded-xl border border-surface-200 h-32 flex flex-col justify-between">
      <div className="h-9 w-9 animate-pulse bg-surface-200 rounded-lg" />
      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse bg-surface-200 rounded" />
        <div className="h-6 w-16 animate-pulse bg-surface-200 rounded" />
      </div>
    </div>
  );
}

/** Skeleton for a list item row (avatar + text lines) */
export function SkeletonListItem() {
  return (
    <div className="p-4 flex items-center gap-3 border-b border-surface-100">
      <div className="w-10 h-10 rounded-full animate-pulse bg-surface-200 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-40 animate-pulse bg-surface-200 rounded" />
        <div className="h-3 w-24 animate-pulse bg-surface-200 rounded" />
      </div>
    </div>
  );
}
