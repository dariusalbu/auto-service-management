import type { StockStatus } from '../types/api';

const STATUS_META: Record<StockStatus, { label: string; className: string }> = {
  IN_STOCK: { label: 'In Stock', className: 'badge-success' },
  LOW_STOCK: { label: 'Low Stock', className: 'badge-warning' },
  OUT_OF_STOCK: { label: 'Out of Stock', className: 'badge-danger' },
  DISCONTINUED: { label: 'Discontinued', className: 'badge-neutral' },
};

export function StatusBadge({ status }: { status?: StockStatus }) {
  if (!status) {
    return <span className="badge badge-neutral">Unknown</span>;
  }
  const meta = STATUS_META[status];
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}
