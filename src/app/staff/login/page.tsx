import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffLogin } from "@/features/staff/login";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default function StaffLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 bg-night" />}>
      <StaffLogin />
    </Suspense>
  );
}
