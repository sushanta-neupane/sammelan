import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full rounded-md border border-border_brand bg-ds_input px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-black/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary_brand disabled:cursor-not-allowed disabled:opacity-50 placeholder-neutral-grey text-neutral-dark focus:outline-hidden focus:ring-2 focus:ring-primary_brand',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
