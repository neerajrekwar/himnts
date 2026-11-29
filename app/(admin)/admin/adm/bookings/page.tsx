import type { Metadata } from "next";

import { BookingsManager } from "@/components/himnts/admin/BookingsManager";

export const metadata: Metadata = {
  title: "Bookings & Dispatch",
};

export default function AdminBookingsPage() {
  return <BookingsManager />;
}
