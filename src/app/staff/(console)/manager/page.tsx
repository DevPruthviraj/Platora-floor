import type { Metadata } from "next";
import { ManagerDashboard } from "@/features/staff/manager-dashboard";

export const metadata: Metadata = { title: "Floor manager" };

export default function ManagerPage() {
  return <ManagerDashboard />;
}
