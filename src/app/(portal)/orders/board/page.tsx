import { redirect } from "next/navigation";

export default async function ProviderBookingBoardPage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  const { booking } = await searchParams;
  redirect(typeof booking === "string" ? `/orders?booking=${encodeURIComponent(booking)}` : "/orders");
}
