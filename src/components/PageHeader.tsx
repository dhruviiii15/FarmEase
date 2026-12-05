import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from '@/router';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  backTo,
  backLabel = 'Back',
  actions,
}: PageHeaderProps) {
  const { navigate } = useNavigate();

  return (
    <div className="border-b border-neutral-200 bg-white">
      <div className="container-page py-8 sm:py-10">
        {backTo && (
          <button
            onClick={() => navigate(backTo)}
            className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-primary-700"
          >
            <ArrowLeft size={15} />
            {backLabel}
          </button>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-base leading-relaxed text-neutral-500">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
