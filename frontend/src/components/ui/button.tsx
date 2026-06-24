import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-boxinow-primary focus-visible:ring-offset-2 focus-visible:ring-offset-boxinow-bg disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90 shadow-glow-sm hover:shadow-glow-md',
        destructive:
          'bg-boxinow-danger text-white hover:bg-boxinow-danger/90 shadow-glow-sm hover:shadow-[0_0_15px_rgba(255,77,77,0.3)]',
        outline:
          'border border-boxinow-card bg-transparent hover:bg-boxinow-card text-gray-300 hover:text-white',
        secondary:
          'bg-boxinow-card text-gray-300 hover:bg-boxinow-card/80 hover:text-white',
        ghost:
          'hover:bg-boxinow-card text-gray-400 hover:text-white',
        link:
          'text-boxinow-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
