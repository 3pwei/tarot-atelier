import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  PrivacyLink,
  PrivacyNote,
} from "@/presentation/components/privacy/PrivacyLink";
import { PRIVACY_COPY } from "@/presentation/components/privacy/privacyCopy";
import { PrivacyPage } from "@/presentation/pages/PrivacyPage";

describe("PrivacyLink", () => {
  it("opens the privacy notes in a new tab, so nothing in progress is lost", () => {
    render(<PrivacyLink />);
    const link = screen.getByRole("link", { name: "隱私說明" });
    // The build adds the base path and trailing slash (next.config.ts).
    expect(link.getAttribute("href")).toMatch(/^\/privacy\/?$/u);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
  });
});

describe("PrivacyNote", () => {
  it("says what happens to what the player writes, with the link", () => {
    render(<PrivacyNote />);
    expect(screen.getByText(PRIVACY_COPY.note)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "隱私說明" })).toBeInTheDocument();
  });
});

describe("PrivacyPage", () => {
  it("prints every section, under English and Chinese titles", () => {
    render(<PrivacyPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy" }),
    ).toBeInTheDocument();
    expect(screen.getByText("隱私說明")).toBeInTheDocument();
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual([
      "你寫的問題與信",
      "連線資訊",
      "歷史紀錄與偏好",
      "分享",
      "不追蹤",
    ]);
    expect(screen.getByText("最後更新 2026-12-04")).toBeInTheDocument();
  });

  it("leads back to the book", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("link", { name: "‹ 回到魔法書" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("names no AI provider and does not say how free readings are counted", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/Cloudflare|Workers|免費|次數/u);
  });
});
