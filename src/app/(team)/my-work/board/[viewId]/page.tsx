import { notFound } from "next/navigation";
import BookingWorkspace from "@/components/Workspace/BookingWorkspace";

export default async function SharedBookingBoardPage({ params }: { params: Promise<{ viewId: string }> }) {
  const { viewId } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(viewId)) notFound();
  return <BookingWorkspace sharedView={viewId} />;
}
