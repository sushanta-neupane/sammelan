'use client';

import React, { useEffect, useRef, useState } from 'react';

const InfinitePagination = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    onReachBottomAction: () => void;
  }
>(({ onReachBottomAction, children, ...props }, ref) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(false);

  useEffect(() => {
    const bottomElement = bottomRef.current;
    if (!bottomElement) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isNearBottom) {
          setIsNearBottom(true);
          onReachBottomAction();
        } else if (!entry.isIntersecting && isNearBottom) {
          setIsNearBottom(false);
        }
      },
      {
        root: null,
        rootMargin: '0px',
        threshold: 0.1,
      },
    );

    observer.observe(bottomElement);

    return () => {
      if (bottomElement) {
        observer.unobserve(bottomElement);
      }
    };
  }, [onReachBottomAction, isNearBottom]);

  return (
    <div {...props} ref={ref}>
      {children}
      <div ref={bottomRef} style={{ height: '1px' }} />
    </div>
  );
});
InfinitePagination.displayName = 'InfinitePagination';

export default InfinitePagination;
