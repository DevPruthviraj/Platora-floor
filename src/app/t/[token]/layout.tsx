import type { Metadata } from "next";
import { Suspense } from "react";
import { GuestApp } from "@/features/guest/guest-shell";
import { GuestSplash } from "@/features/guest/splash";

export const metadata: Metadata = {
  title: "Order at your table",
  robots: { index: false, follow: false },
};

/** Guest portal: every table QR resolves to /t/{opaque-token}. */
export default function GuestLayout({ children, params }: LayoutProps<"/t/[token]">) {
  return (
    <Suspense fallback={<GuestSplash />}>
      <GuestRoot params={params}>{children}</GuestRoot>
    </Suspense>
  );
}

async function GuestRoot({ params, children }: { params: Promise<{ token: string }>; children: React.ReactNode }) {
  const { token } = await params;
  return <GuestApp token={token}>{children}</GuestApp>;
}
