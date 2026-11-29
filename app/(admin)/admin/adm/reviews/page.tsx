import type { Metadata } from "next";

import { ReviewsManager } from "@/components/himnts/admin/ReviewsManager";

export const metadata: Metadata = {
  title: "Customer Reviews",
};

export default function AdminReviewsPage() {
  return <ReviewsManager />;
}
