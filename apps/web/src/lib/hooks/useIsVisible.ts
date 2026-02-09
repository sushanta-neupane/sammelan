import { type RefObject, useEffect, useState } from 'react';

// biome-ignore lint/suspicious/noExplicitAny: <noexp>
const useIsVisible = (blockRef: RefObject<any>) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );

    if (blockRef.current) {
      observer.observe(blockRef.current);
    }

    return () => observer.disconnect();
  }, [blockRef]);

  return isVisible;
};

export default useIsVisible;
