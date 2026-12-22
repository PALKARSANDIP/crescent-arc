import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { VillaSections } from "@/features/villa/VillaSections";
import { OpeningSection } from "@/features/opening/OpeningSection";
import { Statement } from "@/features/statement/Statement";
import { YardSection } from "@/features/yard/YardSection";
import { Process } from "@/features/process/Process";
import { Workspaces } from "@/features/workspaces/Workspaces";
import { Close } from "@/features/enquiry/Close";
import { Footer } from "@/features/footer/Footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <ErrorBoundary fallback={<div className="slab h-svh" />}>
          <VillaSections />
        </ErrorBoundary>
        <ErrorBoundary fallback={<div className="slab h-svh" />}>
          <OpeningSection />
        </ErrorBoundary>
        <Statement />
        <YardSection />
        <Process />
        <Workspaces />
        <Close />
      </main>
      <Footer />
    </>
  );
}
