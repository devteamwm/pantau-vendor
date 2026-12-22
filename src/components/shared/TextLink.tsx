import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TextLinkProps {
  href: string;
  children: ReactNode;
  showIcon?: boolean;
  className?: string;
}

export function TextLink({ href, children, showIcon = false, className }: TextLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex w-fit items-center gap-1 text-primary underline underline-offset-2 hover:opacity-80',
        className,
      )}
    >
      {children}
      {showIcon && <ExternalLink className="size-3" />}
    </a>
  );
}