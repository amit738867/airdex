import Link from "next/link";
import { ShieldCheck, LineChart, Layers, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Transparency & Methodology | Independent Price Context",
  description: "Learn how AIRDEX calculates airfare cohorts, percentile baselines, and historical price intelligence with zero referral bias.",
};

export default function AboutPage() {
  return (
    <main className="min-h-[80vh] py-12 sm:py-16">
      <Container className="max-w-4xl">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="neutral">
              <ShieldCheck aria-hidden="true" className="size-3 text-primary" />
              Methodology & Transparency
            </Badge>
            <Badge variant="success">Peer-Reviewable Rules</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            Independent Airfare Intelligence for Travelers
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            AIRDEX was built to solve a simple traveler frustration: Online travel agencies and flight aggregators use fake urgency countdowns, manufactured scarcity badges, and speculative AI forecasts that claim to guarantee savings. AIRDEX provides honest, observable historical context—and nothing else.
          </p>
        </div>

        {/* Core Commitments */}
        <div className="mt-10 space-y-8">
          <Card className="p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <Layers aria-hidden="true" className="size-5 text-primary" />
              1. Comparable Fare Cohorts
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Comparing apples to oranges invalidates fare analysis. Before AIRDEX computes any historical metrics, observations are partitioned into strictly comparable cohorts based on:
            </p>
            <ul className="mt-4 space-y-2 text-sm text-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 text-primary shrink-0" />
                <span><strong>Origin and Destination Airports:</strong> City-level groupings are never commingled with specific airport codes.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 text-primary shrink-0" />
                <span><strong>Departure and Return Dates:</strong> Flights on different dates or day-of-week boundaries are never merged into a single cohort.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 text-primary shrink-0" />
                <span><strong>Cabin Class:</strong> Economy, Premium Economy, Business, and First class fares are strictly segregated.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 text-primary shrink-0" />
                <span><strong>Fare Conditions & Baggage:</strong> A basic hand-baggage-only fare is never compared to a fare with checked baggage without an explicit comparability disclaimer.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 text-primary shrink-0" />
                <span><strong>Currency Equivalence:</strong> All calculations operate in the exact observation currency (e.g. INR, USD) to avoid foreign exchange distortion.</span>
              </li>
            </ul>
          </Card>

          <Card className="p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <LineChart aria-hidden="true" className="size-5 text-primary" />
              2. Descriptive Metrics & Minimum Sample Threshold
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              We never fabricate data points to make charts look complete. If we have not observed fares across a specific interval, the chart honestly shows a missing gap.
            </p>
            <div className="mt-4 rounded-2xl border border-border/80 bg-surface-subtle p-5 text-xs text-muted space-y-3">
              <p>
                <strong className="text-foreground">Minimum Sample Rule:</strong> Descriptive metrics (median, 25th percentile $Q_1$, 75th percentile $Q_3$, interquartile range) require a strict minimum threshold of <strong>$N \ge 5$ valid observations</strong>.
              </p>
              <p>
                <strong className="text-foreground">Insufficient History State:</strong> When a cohort has fewer than 5 observations, AIRDEX explicitly renders <em>&ldquo;Not enough history yet&rdquo;</em> with sample counts, rather than pretending to have statistical certainty.
              </p>
              <p>
                <strong className="text-foreground">Price Status Rule:</strong>
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><span className="font-semibold text-primary">Below usual:</span> Observed fare is at or below Q1 (or &le; 0.90 &times; Median).</li>
                <li><span className="font-semibold text-foreground">Typical:</span> Observed fare is within the interquartile range ([Q1, Q3]).</li>
                <li><span className="font-semibold text-warning">Above usual:</span> Observed fare is above Q3 (or &ge; 1.15 &times; Median).</li>
              </ul>
            </div>
          </Card>

          <Card className="p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <AlertCircle aria-hidden="true" className="size-5 text-warning" />
              3. Our Anti-Hype Product Promise
            </h2>
            <div className="mt-4 space-y-3 text-sm text-muted">
              <p>
                AIRDEX will <strong>never</strong>:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-foreground">
                <li>Promise or guarantee the &ldquo;cheapest possible fare&rdquo; across the entire internet.</li>
                <li>Claim to &ldquo;predict&rdquo; or guarantee future price drops.</li>
                <li>Fabricate smooth synthetic curves when real data is sparse.</li>
                <li>Disguise demo sample data as real live provider data.</li>
                <li>Use countdown timers, scarcity tricks, or artificial booking pressure.</li>
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Observed fares represent point-in-time snapshots captured during actual provider scans. Airline yields fluctuate continuously, and bookable prices are solely determined by airlines and their licensed ticketing agents.
              </p>
            </div>
          </Card>
        </div>

        <div className="mt-10 flex justify-center">
          <Link href="/search">
            <Button variant="primary" size="lg">
              Explore Airfare Observations
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </Link>
        </div>
      </Container>
    </main>
  );
}
