// biome-ignore-all lint: <paila eslint ko>
'use client';

import { ChevronDown, CornerDownLeft, LoaderCircle, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import InfinitePagination from '../InfinitePagination';
import { Input } from './input';
import { ScrollArea, ScrollBar } from './scroll-area';
import {
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip';

const SelectSearchPaginate = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    data: {
      id: number;
      name: string;
    }[];
    onSelectChange: (selected: boolean, id: number) => void;
    handleLoadMoreData: () => void;
    handleSearch: (search: string | null) => void;
    loading: boolean;
    pagination: { page: number; hasNext: boolean; loading: boolean };
    noDataMessage?: string;
    placeholder?: string;
  } & (
      | { multi: true; selected: number[]; clear: (index?: number) => void }
      | { multi: false; selected: number; clear?: undefined }
    )
>(
  (
    {
      className,
      data,
      selected,
      onSelectChange,
      handleLoadMoreData,
      handleSearch,
      loading,
      pagination,
      clear,
      noDataMessage,
      placeholder,
      multi,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const [search, setSearch] = React.useState('');
    const [tempSelected, setTempSelected] = React.useState(
      multi
        ? selected
            .map((id) => data.find((s) => id === s.id))
            .filter((s) => s !== undefined)
        : data.find((s) => s.id === selected),
    );
    const [showTooltip, setShowTooltip] = useState(false);

    return (
      <div className="relative">
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild type="button">
            <div
              role="button"
              data-placeholder={placeholder}
              className={cn(
                'relative px-3 h-11 w-full rounded-lg border border-borde bg-primary-form text-base data-placeholder:text-[#b5b5b5] focus:outline-hidden font-light focus:ring-0 focus:ring-offset-0 flex items-center bg-ds_input data-placeholder:text-muted-foreground data-placeholder:text-sm data-placeholder:font-medium',
                className,
              )}
              ref={ref}
              tabIndex={0}
              {...props}
            >
              {tempSelected !== undefined ? '' : placeholder}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="min-w-(--radix-dropdown-menu-trigger-width)"
          >
            <TooltipProvider>
              <Tooltip open={showTooltip}>
                <TooltipTrigger asChild>
                  <div className="relative">
                    <Input
                      className="m-2 w-[calc(var(--radix-dropdown-menu-trigger-width)-8px)] pr-10"
                      placeholder="Search"
                      value={search}
                      ref={inputRef}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        if (showTooltip && e.target.value.length > 3) {
                          setShowTooltip(false);
                        }
                      }}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          if (search.length > 3) {
                            handleSearch(search);
                          } else if (search.length === 0) {
                            handleSearch(null);
                          } else {
                            setShowTooltip(true);
                          }
                          return;
                        }
                      }}
                      onBlur={() => {
                        if (showTooltip) {
                          setShowTooltip(false);
                        }
                      }}
                      disabled={loading}
                    />
                    <CornerDownLeft className="size-4 text-disabled absolute top-1/2 -translate-y-1/2 right-6" />
                  </div>
                </TooltipTrigger>
                <TooltipContent align="start" side="bottom" alignOffset={8}>
                  <p>Search term must be atleast 3 characters</p>
                  <TooltipArrow className="fill-border" />
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <ScrollArea className="flex max-h-60 flex-col overflow-y-auto">
              <InfinitePagination onReachBottomAction={handleLoadMoreData}>
                {loading ? (
                  <LoaderCircle className="animate-spin size-4 mx-auto my-2" />
                ) : data && data.length > 0 ? (
                  data.map((item) => {
                    const checked = multi
                      ? !!selected.includes(item.id)
                      : selected === item.id;

                    return (
                      <DropdownMenuCheckboxItem
                        key={item.id}
                        checked={checked}
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectChange(!checked, item.id);
                          if (!multi) {
                            setOpen(false);
                            if (!checked) {
                              setTempSelected(item);
                            } else {
                              setTempSelected(undefined);
                            }
                          } else {
                            if (!checked) {
                              if (tempSelected && Array.isArray(tempSelected)) {
                                setTempSelected([...tempSelected, item]);
                              } else if (tempSelected === undefined) {
                                setTempSelected([item]);
                              }
                            } else {
                              if (tempSelected && Array.isArray(tempSelected)) {
                                const index = tempSelected.findIndex(
                                  (ts) => ts.id === item.id,
                                );

                                if (index !== -1) {
                                  const copyTempSelected = [...tempSelected];
                                  copyTempSelected.splice(index, 1);
                                  setTempSelected(copyTempSelected);
                                }
                              }
                            }
                          }
                          setSearch('');
                        }}
                        className="text-base"
                      >
                        {item.name}
                      </DropdownMenuCheckboxItem>
                    );
                  })
                ) : (
                  <div
                    className="p-2 ml-1 select-none"
                    onClick={() => setOpen(false)}
                  >
                    {noDataMessage ?? 'Nothing to select'}
                  </div>
                )}
                {!loading && pagination.hasNext && (
                  <LoaderCircle className="animate-spin size-4 mx-auto my-2" />
                )}
              </InfinitePagination>
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>
        <div
          className="absolute top-1/2 -translate-y-1/2 left-0 h-fit w-full cursor-pointer"
          onClick={() => setOpen(true)}
        >
          {multi && tempSelected && Array.isArray(tempSelected) ? (
            <ScrollArea className="overflow-x-auto flex justify-center mr-16 ml-2">
              <div className="flex gap-2 h-full">
                {tempSelected.map((s, index) => (
                  <div
                    key={s.id}
                    className="bg-primary_brand text-white rounded-md px-2 py-1 text-sm flex items-center justify-center gap-1 min-w-fit cursor-pointer select-none"
                    onClick={(e) => {
                      e.stopPropagation();
                      clear(index);

                      const copyTempSelected = [...tempSelected];
                      copyTempSelected.splice(index, 1);
                      setTempSelected(copyTempSelected);
                    }}
                  >
                    <span>{s.name}</span>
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
          ) : (
            !multi &&
            tempSelected &&
            !Array.isArray(tempSelected) && (
              <span className="ml-4">{tempSelected.name}</span>
            )
          )}
        </div>

        {multi &&
          tempSelected &&
          Array.isArray(tempSelected) &&
          tempSelected.length > 0 && (
            <div
              className="absolute top-0 right-6 h-11 w-10 flex items-center justify-center z-50"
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

SelectSearchPaginate.displayName = 'SelectSearchPaginate';
export default SelectSearchPaginate;
