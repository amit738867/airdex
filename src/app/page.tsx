import { SmartSearchInterface } from "@/components/search/smart-search-interface";
import { ScrollExpandReveal } from "@/components/animations/scroll-expand-reveal";

export const dynamic = "force-dynamic";

export default async function Home() {
  return (
    <main id="main-content" className="fixed inset-0 w-screen h-screen overflow-hidden">
      {/* ── Scroll-driven in-place reveal: Jet Aircraft Zoom-in & Fade Effect ── */}
      <ScrollExpandReveal
        title="PLAN YOUR JOURNEY"
        subtitle="Explore domestic flights with verified airfare intelligence and predictive price history."
        scrollHint="SCROLL TO SEARCH"
      >
        <div className="w-full max-w-4xl flex flex-col items-center mb-10">
          {/* Signalist 2X Smart Search Interface directly inside revealed stage */}
          <div className="w-full">
            <SmartSearchInterface variant="hero" />
          </div>
        </div>
      </ScrollExpandReveal>
    </main>
  );
}
