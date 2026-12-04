import Link from "next/link";
import { PRIVACY_COPY } from "@/presentation/components/privacy/privacyCopy";

/** The privacy notes: one sheet of the book's paper on the desk. */
export function PrivacyPage() {
  return (
    <main className="atelier-book privacy-page">
      <article className="paper-sheet privacy-sheet" lang="zh-Hant">
        <Link href="/" className="privacy-sheet__back">
          {PRIVACY_COPY.back}
        </Link>
        <header className="privacy-sheet__head">
          <h1 lang="en">{PRIVACY_COPY.title}</h1>
          <p>{PRIVACY_COPY.subtitle}</p>
        </header>
        {PRIVACY_COPY.sections.map((section) => (
          <section key={section.heading} className="privacy-sheet__section">
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
        <p className="privacy-sheet__updated">
          {PRIVACY_COPY.updatedLabel(PRIVACY_COPY.updated)}
        </p>
      </article>
    </main>
  );
}
