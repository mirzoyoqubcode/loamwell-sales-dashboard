import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersView } from "@/components/views/OrdersView";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  // useSearchParams needs a Suspense boundary in a static export.
  return (
    <Suspense>
      <OrdersView />
    </Suspense>
  );
}
