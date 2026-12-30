import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalElements: number;
  size: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  size,
  onPageChange,
}: PaginationProps) {
  const { t } = useI18n();
  if (totalElements === 0) return null;

  const from = page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  return (
    <div className="pagination">
      <span>
        {t('pagination.showing')} <strong>{from}</strong>–<strong>{to}</strong>{' '}
        {t('pagination.of')} <strong>{totalElements}</strong> {t('pagination.results')}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} />
          {t('pagination.previous')}
        </button>
        <span>
          {t('pagination.page')} {page + 1} {t('pagination.of')}{' '}
          {Math.max(totalPages, 1)}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {t('pagination.next')}
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
