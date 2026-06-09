import { AppShell } from "@/components/AppShell";
import { PageIntro } from "@/components/PageIntro";
import { ProductInputForm } from "@/components/ProductInputForm";

export default function HomePage() {
  return (
    <AppShell>
      <PageIntro />
      <ProductInputForm />
    </AppShell>
  );
}
