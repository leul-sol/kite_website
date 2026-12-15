"use client";

import { useRouter, useSearchParams } from "next/navigation";
import BookingWorkspace from "@/components/Workspace/BookingWorkspace";

export default function ProviderOrders() {
  const booking = useSearchParams().get("booking");
  const router = useRouter();
  return <BookingWorkspace booking={booking} onCloseBooking={() => router.replace("/orders", { scroll: false })} />;
}
