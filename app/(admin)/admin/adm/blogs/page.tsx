import type { Metadata } from "next";

import { BlogsManager } from "@/components/himnts/admin/BlogsManager";

export const metadata: Metadata = {
  title: "Blog Postings",
};

export default function AdminBlogsPage() {
  return <BlogsManager />;
}
