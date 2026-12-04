import type { Metadata } from "next";
import { PRIVACY_COPY } from "@/presentation/components/privacy/privacyCopy";
import { PrivacyPage } from "@/presentation/pages/PrivacyPage";

export const metadata: Metadata = {
  title: PRIVACY_COPY.pageTitle,
  description: PRIVACY_COPY.description,
};

export default function Page() {
  return <PrivacyPage />;
}
