import { useEffect, useState } from "react";

/**
 * Cho biết phần tử có đang nằm gần màn hình hay không.
 * Trình duyệt không hỗ trợ IntersectionObserver thì coi như luôn hiển thị.
 */
export function useOnScreen(rootMargin = "200px") {
  const [element, setElement] = useState<Element | null>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setOnScreen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)), {
      rootMargin,
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, rootMargin]);

  return [setElement, onScreen] as const;
}
