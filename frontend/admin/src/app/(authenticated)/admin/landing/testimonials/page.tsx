import { redirect } from "next/navigation";

export default function Page() {
  redirect("/admin/landing?section=testimonials");
}
