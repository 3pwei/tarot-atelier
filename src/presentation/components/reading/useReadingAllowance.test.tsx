import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { ReadingAllowanceSource } from "@/application/ports/readingAllowanceSource";
import { createTestServices } from "@/composition/testing/createTestServices";
import { useReadingAllowance } from "@/presentation/components/reading/useReadingAllowance";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";

function countingSource() {
  let reads = 0;
  const source: ReadingAllowanceSource = {
    current: async () => {
      reads += 1;
      return { limit: 5, remaining: 5 - reads };
    },
  };
  return { source, reads: () => reads };
}

function wrapperWith(source: ReadingAllowanceSource) {
  const services = createTestServices({ readingAllowance: source });
  return function Wrapper({ children }: { readonly children: ReactNode }) {
    return (
      <AtelierServicesProvider services={services}>
        {children}
      </AtelierServicesProvider>
    );
  };
}

describe("useReadingAllowance", () => {
  it("reads the allowance, and again when the refresh key changes", async () => {
    const { source, reads } = countingSource();
    const { result, rerender } = renderHook(
      ({ key }) => useReadingAllowance(key),
      { wrapper: wrapperWith(source), initialProps: { key: "pending" } },
    );
    await waitFor(() =>
      expect(result.current).toEqual({ limit: 5, remaining: 4 }),
    );
    rerender({ key: "pending" });
    expect(reads()).toBe(1);
    rerender({ key: "ready:a" });
    await waitFor(() =>
      expect(result.current).toEqual({ limit: 5, remaining: 3 }),
    );
  });
});
