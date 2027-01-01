import type { ReactNode } from 'react';
import { AlertCircle, BarChart3 } from 'lucide-react';
import { t } from 'i18next';

export interface ChartCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  caption?: ReactNode;
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  loadingText?: string;
  errorText?: string;
  emptyText?: string;
  /** Use flat surface (no outer glass-panel shadow/padding) when embedded inside modals. */
  flat?: boolean;
  className?: string;
  children: ReactNode;
}

export const ChartCard = ({
  title,
  subtitle,
  icon,
  actions,
  toolbar,
  footer,
  caption,
  isLoading = false,
  isError = false,
  isEmpty = false,
  loadingText = t('common.loading', 'Đang tải...'),
  errorText = t('common.error', 'Không tải được dữ liệu'),
  emptyText = t('common.noDataFound', 'Chưa có dữ liệu'),
  flat = false,
  className = '',
  children,
}: ChartCardProps) => {
  const containerClass = flat
    ? `chart-card chart-card--flat ${className}`.trim()
    : `glass-panel chart-card ${className}`.trim();

  return (
    <section className={containerClass}>
      {(title || actions) && (
        <header className="chart-card-header">
          <div className="chart-card-heading">
            {icon && <span className="chart-card-icon">{icon}</span>}
            <div className="chart-card-titles">
              {title && <h3 className="chart-card-title">{title}</h3>}
              {subtitle && <p className="chart-card-subtitle">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="chart-card-actions">{actions}</div>}
        </header>
      )}

      {toolbar && <div className="chart-card-toolbar">{toolbar}</div>}

      <figure className="chart-card-figure">
        {isLoading ? (
          <div className="chart-inline-state" role="status">
            <span>{loadingText}</span>
          </div>
        ) : isError ? (
          <div className="chart-inline-state is-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorText}</span>
          </div>
        ) : isEmpty ? (
          <div className="chart-inline-state">
            <BarChart3 size={18} aria-hidden="true" />
            <span>{emptyText}</span>
          </div>
        ) : (
          children
        )}

        {footer && <div className="chart-card-footer">{footer}</div>}
        {caption && <figcaption className="working-hours-caption">{caption}</figcaption>}
      </figure>
    </section>
  );
};

export default ChartCard;
