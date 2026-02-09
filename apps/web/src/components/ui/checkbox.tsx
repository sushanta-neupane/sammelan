// biome-ignore-all lint: <paila eslint ko>
'use client';

import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as React from 'react';

import { cn } from '@/lib/utils';

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'peer h-4 w-4 shrink-0 rounded-sm border border-[#D7D7D7] focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary_brand data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary_brand',
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      className={cn('flex items-center justify-center text-current')}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4.28562 7.98554L2.63324 6.33316C2.5442 6.24412 2.42344 6.1941 2.29753 6.1941C2.17161 6.1941 2.05085 6.24412 1.96181 6.33316C1.87277 6.4222 1.82275 6.54296 1.82275 6.66887C1.82275 6.73122 1.83503 6.79296 1.85889 6.85056C1.88275 6.90816 1.91772 6.9605 1.96181 7.00459L3.95229 8.99507C4.138 9.18078 4.438 9.18078 4.62372 8.99507L9.66181 3.95697C9.75085 3.86793 9.80087 3.74717 9.80087 3.62126C9.80087 3.49534 9.75085 3.37458 9.66181 3.28554C9.57277 3.1965 9.45201 3.14648 9.3261 3.14648C9.20018 3.14648 9.07942 3.1965 8.99038 3.28554L4.28562 7.98554Z"
          fill="white"
          stroke="white"
        />
      </svg>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
