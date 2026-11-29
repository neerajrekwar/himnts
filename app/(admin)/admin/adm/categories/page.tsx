import type { Metadata } from "next";

import { CategoriesManager } from "@/components/himnts/admin/CategoriesManager";

export const metadata: Metadata = {
  title: "Categories",
};

export default function AdminCategoriesPage() {
  return <CategoriesManager />;
}
