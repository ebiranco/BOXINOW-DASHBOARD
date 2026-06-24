import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/80',
        secondary:
          'border-transparent bg-boxinow-card text-gray-300 hover:bg-boxinow-card/80',
        destructive:
          'border-transparent bg-boxinow-danger text-white hover:bg-boxinow-danger/80',
        outline: 'text-gray-300 border-boxinow-card',
        success:
          'border-transparent bg-boxinow-success/10 text-boxinow-success',
        warning:
          'border-transparent bg-boxinow-warning/10 text-boxinow-warning',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
