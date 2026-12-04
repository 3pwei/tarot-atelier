"use client";

import { useEffect, useState } from "react";
import type { ReadingAllowance } from "@/domain/reading/readingAllowance";
import { useAtelierServices } from "@/presentation/services/atelierServices";

/**
 * The visitor's free AI readings left today, read again whenever
 * `refreshKey` changes, such as when a reading has finished. `undefined`
 * while it is read, or when there is nothing to show.
 */
export function useReadingAllowance(
  refreshKey: string,
): ReadingAllowance | undefined {
  const { readingAllowance } = useAtelierServices();
  const [allowance, setAllowance] = useState<ReadingAllowance>();
  useEffect(() => {
    const attempt = new AbortController();
    void readingAllowance.current(attempt.signal).then((read) => {
      if (!attempt.signal.aborted) setAllowance(read);
    });
    return () => attempt.abort();
  }, [readingAllowance, refreshKey]);
  return allowance;
}
