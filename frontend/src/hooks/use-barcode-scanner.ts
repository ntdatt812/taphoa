import { useEffect, useRef, useCallback } from 'react';

interface UseBarcodeScanner {
  onScan: (barcode: string) => void;
  /** Max ms between keystrokes to count as scanner input (default 50) */
  maxDelay?: number;
  /** Min barcode length to be valid (default 4) */
  minLength?: number;
  /** Whether scanning is active (default true) */
  enabled?: boolean;
}

/**
 * Hook to detect barcode scanner input.
 *
 * Barcode scanners emulate keyboard: they type characters very fast
 * (< 50ms between keystrokes) and end with Enter.
 *
 * This hook distinguishes scanner input from manual typing by measuring
 * the speed between keystrokes.
 */
export function useBarcodeScanner({
  onScan,
  maxDelay = 50,
  minLength = 4,
  enabled = true,
}: UseBarcodeScanner) {
  const buffer = useRef('');
  const lastKeyTime = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const resetBuffer = useCallback(() => {
    buffer.current = '';
    lastKeyTime.current = 0;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      const timeSinceLastKey = now - lastKeyTime.current;

      // If too much time passed, reset buffer (manual typing)
      if (timeSinceLastKey > maxDelay && buffer.current.length > 0) {
        resetBuffer();
      }

      if (e.key === 'Enter') {
        // If we have a valid barcode in the buffer, trigger scan
        if (buffer.current.length >= minLength) {
          e.preventDefault();
          e.stopPropagation();
          const barcode = buffer.current;
          resetBuffer();
          onScanRef.current(barcode);
        } else {
          resetBuffer();
        }
        return;
      }

      // Only collect printable single characters
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        // Check if this keystroke is fast enough to be a scanner
        if (buffer.current.length === 0 || timeSinceLastKey <= maxDelay) {
          buffer.current += e.key;
          lastKeyTime.current = now;
        } else {
          // Too slow - reset and start fresh
          buffer.current = e.key;
          lastKeyTime.current = now;
        }
      }
    };

    // Use capture phase to intercept before input fields
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [enabled, maxDelay, minLength, resetBuffer]);
}
