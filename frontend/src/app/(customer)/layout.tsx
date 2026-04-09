import { PublicLayout } from "@/components/layout/public-layout";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}
