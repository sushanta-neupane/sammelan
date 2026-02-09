// biome-ignore-all lint: <paila eslint ko>
'use client';

import { ChevronDown, X } from 'lucide-react';
import React from 'react';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from './scroll-area';

const MultiSelect = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    data: {
      id: number;
      name: string;
    }[];
    selected: number[];
    onSelectChange: (selected: boolean, id: number) => void;
    clear: (index?: number) => void;
    noDataMessage?: string;
    placeholder?: string;
  }
>(
  (
    {
      className,
      data,
      selected,
      onSelectChange,
      clear,
      noDataMessage,
      placeholder,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="relative w-fit">
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild type="button">
            <div
              role="button"
              data-placeholder={placeholder}
              className={cn(
                'relative px-3 h-11 w-full rounded-lg border border-borde bg-primary-form text-base data-placeholder:text-[#b5b5b5] focus:outline-hidden font-light focus:ring-0 focus:ring-offset-0 flex items-center bg-input data-placeholder:text-muted-foreground data-placeholder:text-sm data-placeholder:font-medium',
                className,
              )}
              ref={ref}
              tabIndex={0}
              {...props}
            >
              {selected.length > 0 ? '' : placeholder}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="multi-select min-w-(--radix-dropdown-menu-trigger-width)"
          >
            <ScrollArea className="flex max-h-60 flex-col overflow-y-auto">
              {data && data.length > 0 ? (
                data.map((item) => {
                  const checked = !!selected.includes(item.id);

                  return (
                    <DropdownMenuCheckboxItem
                      key={item.id}
                      checked={checked}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectChange(!checked, item.id);
                      }}
                      className="text-base"
                    >
                      {item.name}
                    </DropdownMenuCheckboxItem>
                  );
                })
              ) : (
                <div
                  className="p-1 cursor-pointer"
                  onClick={() => setOpen(false)}
                >
                  {noDataMessage ?? 'Nothing to select'}
                </div>
              )}
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>
        <div
          className="absolute top-2 left-0 h-fit w-full cursor-pointer"
          onClick={() => setOpen(true)}
        >
          <ScrollArea className="overflow-x-auto flex justify-center mr-16 ml-2">
            <div className="flex gap-2 h-full">
              {selected?.map((id, index) => (
                <div
                  key={id}
                  className="bg-primary_brand text-white rounded-md px-2 py-1 text-sm flex items-center justify-center gap-1 min-w-fit cursor-default select-none"
                  onClick={(e) => {
                    e.stopPropagation();
                    clear(index);
                  }}
                >
                  <span>{data.find((d) => d.id === id)?.name}</span>
                  <X className="size-4" />
                </div>
              ))}
            </div>
            <ScrollBar
              orientation="horizontal"
              // @ts-expect-error just customizing the background color
              style={{ '--border': 'transparent' }}
            />
          </ScrollArea>
        </div>

        {selected.length > 0 && (
          <div
            className="absolute top1 right-6 h-11 w-10 flex items-center justify-center z-50"
            role="button"
            onClick={() => {
              clear();
            }}
          >
            <X className="h-4 w-4 text-icon" />
          </div>
        )}

        <div
          className="absolute top-0 right-0 h-11 w-10 flex items-center justify-center"
          role="button"
          onClick={() => {
            setOpen(true);
          }}
        >
          <ChevronDown className="h-4 w-4 text-icon" />
        </div>
      </div>
    );
  },
);

MultiSelect.displayName = 'MultipleSelector';
export default MultiSelect;
