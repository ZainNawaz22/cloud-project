import { useEffect, useRef, type RefObject } from 'react';

/**
 * Shared modal behaviour: closes on Escape, locks page scroll while open,
 * moves focus into the dialog and restores it to the trigger on close.
 */
export function useDialog(onClose: () => void, initialFocusRef?: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    initialFocusRef?.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeRef.current();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [initialFocusRef]);
}
