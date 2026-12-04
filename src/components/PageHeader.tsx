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

export default function PageHeader({ title, subtitle, backTo, backLabel = 'Back', actions }: PageHeaderProps) {
  const { navigate } = useNavigate();
  return (
    <div className="border-b border-neutral-200 bg-white">
      <div className="container-page py-8 sm:py-10">
        {backTo && (
          <button
            onClick={() => navigate(backTo)}
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors hover:text-primary-700"
          >
            <ArrowLeft size={16} />
            {backLabel}
          </button>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-neutral-900 sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-2 max-w-2xl text-neutral-600">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
