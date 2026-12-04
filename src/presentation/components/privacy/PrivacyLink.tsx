import Link from "next/link";
import {
  PRIVACY_COPY,
  PRIVACY_PATH,
} from "@/presentation/components/privacy/privacyCopy";

/**
 * Opens the privacy notes in a new tab, so a reading or a letter in
 * progress is never lost to reading them.
 */
export function PrivacyLink({ className }: { readonly className?: string }) {
  return (
    <Link
      href={PRIVACY_PATH}
      target="_blank"
      rel="noopener"
      className={className ?? "privacy-link"}
    >
      {PRIVACY_COPY.link}
    </Link>
  );
}

/** One line on what happens to what the player writes, with the link. */
export function PrivacyNote() {
  return (
    <p className="privacy-note">
      {PRIVACY_COPY.note}
      <PrivacyLink />
    </p>
  );
}
