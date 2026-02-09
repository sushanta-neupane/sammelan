// biome-ignore-all lint: <paila eslint ko>
'use client';

import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { redirect, useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { buttonVariants } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const Pagination = ({
  className,
  limit,
  currentPage,
  total,
  onLimitChange,
  onPageChange,
  ...props
}: React.ComponentProps<'nav'> & {
  total: number;
  currentPage?: string;
  limit?: string;
  onLimitChange?: (val: number) => void;
  onPageChange?: (val: number) => void;
}) => (
  <nav
    aria-label="pagination"
    className={cn('flex w-full items-center justify-between py-4', className)}
    {...props}
  >
    <PaginationPerPage
      key={limit ?? `10${currentPage}`}
      limit={limit ? Number(limit) : 10}
      currentPage={currentPage ? Number(currentPage) : 1}
      total={total}
      onLimitChange={onLimitChange}
    />
    <PaginationContent
      limit={limit ? Number(limit) : 10}
      currentPage={currentPage ? Number(currentPage) : 1}
      total={total}
      onPageChange={onPageChange}
    />
  </nav>
);
Pagination.displayName = 'Pagination';

const PaginationPerPage = ({
  currentPage,
  limit,
  total,
  onLimitChange,
}: {
  currentPage: number;
  limit: number;
  total: number;
  onLimitChange?: (val: number) => void;
}) => {
  let limitPerPage = [10, 20, 30, 40, 50];
  const perPage = limit || limitPerPage[0];

  const searchParmas = useSearchParams().entries();
  const router = useRouter();

  // if total count is 0, then make it 1 so that we can se 1-1 of 1 and show 10 per page in pagination
  if (total === 0) total = 1;

  if (total < 40) {
    limitPerPage = limitPerPage.filter((item) => item < total + 10);
  }

  const onSelectChange = (value: string) => {
    if (onLimitChange) {
      onLimitChange(Number(value));
      return;
    }
    const newUrlSearchParams = new URLSearchParams(Array.from(searchParmas));

    newUrlSearchParams.set('limit', value);

    router.replace(`?${newUrlSearchParams.toString()}`);
  };

  return (
    <div className="w-full flex items-center justify-between">
      <Select defaultValue={perPage.toString()} onValueChange={onSelectChange}>
        <div className="flex items-center gap-2 text-xs">
          Show
          <SelectTrigger className="size-fit p-1 w-16 text-sm rounded-sm">
            <SelectValue />
          </SelectTrigger>
          per page
        </div>
        <SelectContent>
          {limitPerPage.map((item) => (
            <SelectItem key={item} value={item.toString()}>
              {item.toString()}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div>
        <p>
          {(currentPage - 1) * perPage + 1}-
          {Math.min(currentPage * perPage, total)} of {total}
        </p>
      </div>
    </div>
  );
};

const PaginationContent = React.forwardRef<
  HTMLUListElement,
  React.ComponentProps<'ul'> & {
    currentPage: number;
    limit: number;
    total: number;
    onPageChange?: (val: number) => void;
  }
>(
  (
    { className, currentPage = 1, limit = 10, total, onPageChange, ...props },
    ref,
  ) => {
    const lastPage = Math.ceil(total / limit) || 1;

    const [initialPage, setInitialPage] = React.useState(currentPage);

    React.useEffect(() => {
      setInitialPage(currentPage);
    }, [currentPage]);

    if (currentPage > lastPage) {
      if (onPageChange) {
        onPageChange(1);
        return;
      }
      redirect('?page=1&limit=10');
    }

    const getPageNumbers = () => {
      if (lastPage <= 5) {
        return Array.from({ length: lastPage }, (_, i) => i + 1);
      }

      const pageNumbers = [1];

      if (initialPage <= 3) {
        pageNumbers.push(2, 3);
        if (initialPage === 3) pageNumbers.push(4);
        pageNumbers.push(0); // Ellipsis
      } else if (initialPage >= lastPage - 2) {
        pageNumbers.push(0); // Ellipsis
        if (initialPage === lastPage - 2) pageNumbers.push(lastPage - 3);
        pageNumbers.push(lastPage - 2, lastPage - 1);
      } else {
        pageNumbers.push(0, initialPage - 1, initialPage, initialPage + 1, 0);
      }

      if (pageNumbers[pageNumbers.length - 1] !== lastPage) {
        pageNumbers.push(lastPage);
      }

      return pageNumbers;
    };

    return (
      <ul
        ref={ref}
        className={cn('flex flex-row items-center', className)}
        {...props}
      >
        <PaginationItem>
          <PaginationPrevious
            href={currentPage <= 1 ? '#' : `?page=${initialPage - 1}`}
            onClick={() => setInitialPage(initialPage - 1)}
            disabled={initialPage <= 1}
            onPageChange={onPageChange}
          />
        </PaginationItem>

        {getPageNumbers().map((pageNumber, index) =>
          pageNumber === 0 ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={pageNumber}>
              <PaginationLink
                href={`?page=${pageNumber}`}
                onClick={() => setInitialPage(pageNumber)}
                isActive={initialPage === pageNumber}
                className={initialPage === pageNumber ? 'bg-gray-200' : ''}
                aria-current={initialPage === pageNumber ? 'page' : undefined}
                onPageChange={onPageChange}
              >
                {pageNumber}
              </PaginationLink>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <PaginationNext
            href={initialPage >= lastPage ? '#' : `?page=${initialPage + 1}`}
            onClick={() => setInitialPage(initialPage + 1)}
            disabled={initialPage >= lastPage}
            onPageChange={onPageChange}
          />
        </PaginationItem>
      </ul>
    );
  },
);
PaginationContent.displayName = 'PaginationContent';

const PaginationItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentProps<'li'>
>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn('', className)} {...props} />
));
PaginationItem.displayName = 'PaginationItem';

type PaginationLinkProps = {
  isActive?: boolean;
  disabled?: boolean;
  onPageChange?: (val: number) => void;
} & React.ComponentProps<typeof Link>;

const PaginationLink = ({
  className,
  isActive,
  href,
  onPageChange,
  ...props
}: PaginationLinkProps) => {
  const searchParmas = useSearchParams().entries();

  const newUrlSearchParams = new URLSearchParams(Array.from(searchParmas));
  const newPageSearchParams = new URLSearchParams(href as string);

  if (newPageSearchParams.has('page')) {
    newUrlSearchParams.set('page', newPageSearchParams.get('page') as string);
  }

  if (onPageChange) {
    return (
      <div
        aria-label={props['aria-label']}
        className={cn(
          'px-2 size-8 cursor-pointer hover:bg-[#F1F1F4]/50 rounded-md flex items-center justify-center',
          isActive && 'bg-[#F1F1F4] text-[#99A1B7] hover:bg-[#F1F1F4]',
        )}
        onClick={() => {
          onPageChange(Number(newPageSearchParams.get('page') as string));
        }}
      >
        {props.children}
      </div>
    );
  }

  return (
    <Link
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        buttonVariants(),
        'rounded-md font-medium hover:bg-[#F1F1F4]/50 px-3 h-8 text-xs',
        isActive
          ? 'bg-[#F1F1F4] text-[#99A1B7] hover:bg-[#F1F1F4]'
          : 'bg-transparent text-black',
        className,
      )}
      href={`?${newUrlSearchParams.toString()}`}
      {...props}
    />
  );
};
PaginationLink.displayName = 'PaginationLink';

const PaginationPrevious = ({
  className,
  disabled,
  onPageChange,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  onPageChange?: (val: number) => void;
}) => {
  return (
    <>
      {disabled ? (
        <div
          aria-label="Go to previous page"
          className={cn('gap-1 px-2 h-fit text-slate-400', className)}
        >
          <ChevronLeft className="h-4 w-4" />
        </div>
      ) : (
        <PaginationLink
          aria-label="Go to previous page"
          className={cn('gap-1 px-2 h-fit', className)}
          onPageChange={onPageChange}
          {...props}
        >
          <ChevronLeft className="h-4 w-4" />
        </PaginationLink>
      )}
    </>
  );
};
PaginationPrevious.displayName = 'PaginationPrevious';

const PaginationNext = ({
  className,
  disabled,
  onPageChange,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  onPageChange?: (val: number) => void;
}) => {
  return (
    <>
      {disabled ? (
        <div
          aria-label="Go to next page"
          className={cn('gap-1 px-2 h-fit text-slate-400', className)}
        >
          <ChevronRight className="h-4 w-4" />
        </div>
      ) : (
        <PaginationLink
          aria-label="Go to next page"
          className={cn('gap-1 px-2 h-fit', className)}
          onPageChange={onPageChange}
          {...props}
        >
          <ChevronRight className="h-4 w-4" />
        </PaginationLink>
      )}
    </>
  );
};
PaginationNext.displayName = 'PaginationNext';

const PaginationEllipsis = ({
  className,
  ...props
}: React.ComponentProps<'span'>) => (
  <span
    aria-hidden
    className={cn('flex h-9 w-9 items-center justify-center', className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
);
PaginationEllipsis.displayName = 'PaginationEllipsis';

export {
  Pagination,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationContent,
  PaginationItem,
  PaginationEllipsis,
  PaginationPerPage,
};
