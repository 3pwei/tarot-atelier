import { describe, expect, it } from "vitest";
import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import {
  DEFAULT_LANGUAGE_PREFERENCE,
  loadLanguagePreference,
  saveLanguagePreference,
} from "@/application/use-cases/languagePreference";

describe("language preference", () => {
  it("is Chinese when nothing is stored", () => {
    expect(loadLanguagePreference(new MemoryTextStorage())).toEqual({
      language: "zh-Hant",
    });
  });

  it("keeps the reader's choice", () => {
    const storage = new MemoryTextStorage();
    expect(saveLanguagePreference(storage, { language: "en" })).toEqual({
      ok: true,
    });
    expect(loadLanguagePreference(storage)).toEqual({ language: "en" });
    expect(JSON.parse(storage.read() ?? "")).toEqual({
      schemaVersion: 1,
      language: "en",
    });
  });

  it("falls back to Chinese for anything it cannot read", () => {
    for (const text of [
      "nope",
      '{"language":"en"}',
      '{"schemaVersion":1,"language":"fr"}',
      '{"schemaVersion":9,"language":"en"}',
    ]) {
      const storage = new MemoryTextStorage();
      storage.write(text);
      expect(loadLanguagePreference(storage)).toBe(DEFAULT_LANGUAGE_PREFERENCE);
    }
  });

  it("reports a write the browser refused", () => {
    const storage = new MemoryTextStorage();
    storage.write = () => {
      throw new Error("quota");
    };
    expect(saveLanguagePreference(storage, { language: "en" })).toEqual({
      ok: false,
    });
  });
});
