import { Suspense } from "react";
import ProviderOrders from "@/components/Orders/ProviderOrders";

export default function OrdersPage() {
  return <Suspense><ProviderOrders /></Suspense>;
}
