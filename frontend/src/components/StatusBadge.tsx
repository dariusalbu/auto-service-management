import { useI18n } from '../context/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import type { StockStatus } from '../types/api';

const STATUS_META: Record<StockStatus, { key: TranslationKey; className: string }> = {
  IN_STOCK: { key: 'status.inStock', className: 'badge-success' },
  LOW_STOCK: { key: 'status.lowStock', className: 'badge-warning' },
  OUT_OF_STOCK: { key: 'status.outOfStock', className: 'badge-danger' },
  DISCONTINUED: { key: 'status.discontinued', className: 'badge-neutral' },
};

export function StatusBadge({ status }: { status?: StockStatus }) {
  const { t } = useI18n();
  if (!status) {
    return <span className="badge badge-neutral">{t('status.unknown')}</span>;
  }
  const meta = STATUS_META[status];
  return <span className={`badge ${meta.className}`}>{t(meta.key)}</span>;
}
