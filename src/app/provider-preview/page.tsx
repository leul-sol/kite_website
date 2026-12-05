import type { Metadata } from "next";
import { ProviderPreview } from "./provider-preview";

export const metadata: Metadata = {
  title: "Kite Provider Portal Preview",
  robots: { index: false, follow: false },
};

export default function ProviderPreviewPage() {
  return <ProviderPreview />;
}
