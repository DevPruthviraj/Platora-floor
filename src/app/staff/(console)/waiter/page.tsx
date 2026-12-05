import type { Metadata } from "next";
import { WaiterApp } from "@/features/staff/waiter-app";

export const metadata: Metadata = { title: "Service" };

export default function WaiterPage() {
  return <WaiterApp />;
}
