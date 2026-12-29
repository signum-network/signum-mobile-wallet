import { useEffect, useState } from "react";

/** Starts with `initialValue`, so the very first value is delayed as well. */
export const useDebouncedValue = <T>(
  value: T,
  delayMs: number,
  initialValue: T
): T => {
  const [debouncedValue, setDebouncedValue] = useState(initialValue);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);

  return debouncedValue;
};
