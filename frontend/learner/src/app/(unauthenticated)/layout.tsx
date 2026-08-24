import { Header } from "@/components/landing/header";
import { Footer } from "@/components/landing/footer";
import { SiteChrome } from "@/components/landing/site-chrome";

export default function UnauthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SiteChrome header={<Header />} footer={<Footer />}>
      {children}
    </SiteChrome>
  );
}
