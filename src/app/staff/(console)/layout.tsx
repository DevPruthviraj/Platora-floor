import type { Metadata } from "next";
import { StaffConsole } from "@/features/staff/staff-shell";

export const metadata: Metadata = { title: "Staff console", robots: { index: false } };

export default function StaffConsoleLayout({ children }: { children: React.ReactNode }) {
  return <StaffConsole>{children}</StaffConsole>;
}
