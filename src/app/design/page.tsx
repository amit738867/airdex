import type { Metadata } from "next";
import {
  CalendarRange,
  Check,
  ChevronDown,
  CircleAlert,
  Inbox,
  Info,
  PlaneTakeoff,
  SearchX,
  ShieldAlert,
  Sparkles,
  WandSparkles,
} from "lucide-react";

import { AirportAutocomplete } from "@/components/ui/airport-autocomplete";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { ChartFrame, ChartPlaceholder } from "@/components/ui/chart";
import { Container } from "@/components/layout/container";
import { DataFreshness } from "@/components/ui/data-freshness";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field } from "@/components/ui/field";
import { Grid, GridItem } from "@/components/layout/grid";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { sampleAirports } from "@/lib/airports";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Design system",
  description:
    "Internal AIRDEX design-system reference for Phase 2 tokens and components.",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

const palette = [
  {
    name: "Background",
    token: "background",
    hex: "#F8FAFC",
    className: "bg-background",
  },
  {
    name: "Surface",
    token: "surface",
    hex: "#FFFFFF",
    className: "bg-surface",
  },
  {
    name: "Subtle surface",
    token: "surface-subtle",
    hex: "#F1F5F9",
    className: "bg-surface-subtle",
  },
  {
    name: "Foreground",
    token: "foreground",
    hex: "#020617",
    className: "bg-foreground",
  },
  {
    name: "Muted text",
    token: "muted",
    hex: "#64748B",
    className: "bg-muted",
  },
  {
    name: "Primary",
    token: "primary",
    hex: "#059669",
    className: "bg-primary",
  },
  {
    name: "Primary soft",
    token: "primary-soft",
    hex: "#ECFDF5",
    className: "bg-primary-soft",
  },
  {
    name: "Warning",
    token: "warning",
    hex: "#B45309",
    className: "bg-warning",
  },
  {
    name: "Danger",
    token: "danger",
    hex: "#DC2626",
    className: "bg-danger",
  },
  {
    name: "Info",
    token: "info",
    hex: "#0284C7",
    className: "bg-info",
  },
] as const;

const anchors = [
  { href: "#foundations", label: "Foundations" },
  { href: "#controls", label: "Controls" },
  { href: "#states", label: "States" },
  { href: "#data", label: "Data display" },
  { href: "#layout", label: "Layout" },
] as const;

export default function DesignSystemPage() {
  return (
    <main id="main-content">
      <section className="border-b border-border bg-surface/50">
        <Container className="py-14 sm:py-20">
          <Badge variant="brand">
            <Sparkles aria-hidden="true" className="size-3" />
            Internal reference
          </Badge>
          <h1 className="mt-5 max-w-4xl font-display text-display-md font-black text-foreground">
            The AIRDEX design system.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            Phase 2 tokens, primitives, feedback states, and display patterns.
            This route is intentionally excluded from navigation and search
            indexing.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <DataFreshness
              status="illustrative"
              label="Illustrative content"
            />
            <Badge variant="outline">Light theme</Badge>
            <Badge variant="outline">No live fare data</Badge>
          </div>

          <nav aria-label="Design system sections" className="mt-8">
            <ul className="flex flex-wrap gap-2">
              {anchors.map((anchor) => (
                <li key={anchor.href}>
                  <a
                    href={anchor.href}
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" }),
                      "border-border/80 bg-surface/80",
                    )}
                  >
                    {anchor.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      <Container className="space-y-20 py-16 sm:space-y-24 sm:py-24">
        <section id="foundations" className="scroll-mt-28">
          <SectionHeading
            eyebrow="01 Foundations"
            title="Semantic tokens first."
            description="Components consume meaning, not raw slate values. The emerald primary remains the single action color; status colors stay restrained."
          />

          <Grid columns={12} className="mt-8" gap="md">
            <GridItem span={7}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Color roles
                  </h3>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {palette.map((color) => (
                      <li
                        key={color.token}
                        className="flex items-center gap-3 rounded-2xl border border-border p-2.5"
                      >
                        <span
                          className={cn(
                            "size-10 shrink-0 rounded-xl border border-border",
                            color.className,
                          )}
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-black text-foreground">
                            {color.name}
                          </span>
                          <span className="block truncate font-mono text-[10px] text-muted">
                            {color.token} · {color.hex}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </GridItem>

            <GridItem span={5}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Type and surfaces
                  </h3>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="rounded-2xl border border-border bg-surface-subtle p-4">
                    <p className="text-eyebrow font-black text-primary-hover uppercase">
                      Outfit / display
                    </p>
                    <p className="mt-2 font-display text-3xl leading-none font-black tracking-[-0.05em] text-foreground">
                      Fare clarity, not fare hype.
                    </p>
                  </div>
                  <div className="space-y-3 rounded-2xl border border-border p-4">
                    <p className="text-eyebrow font-black text-muted uppercase">
                      Inter / UI
                    </p>
                    <p className="text-sm leading-6 text-muted">
                      Body copy uses a comfortable line height and restrained
                      contrast. Labels are compact and uppercase for scanning.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="brand">Primary role</Badge>
                      <Badge variant="success">Good</Badge>
                      <Badge variant="warning">Caution</Badge>
                      <Badge variant="danger">Error</Badge>
                      <Badge variant="info">Informational</Badge>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <div className="rounded-xl border border-border bg-surface p-3 shadow-card">
                      <p className="text-[10px] font-black text-foreground uppercase">
                        Card + shadow
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface p-3 shadow-lift">
                      <p className="text-[10px] font-black text-foreground uppercase">
                        Lift + panel radius
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </GridItem>
          </Grid>
        </section>

        <section id="controls" className="scroll-mt-28">
          <SectionHeading
            eyebrow="02 Controls"
            title="Quiet controls, obvious states."
            description="Buttons and fields are built for touch first. Hover is an enhancement; focus and disabled states remain explicit."
          />

          <Grid columns={12} className="mt-8" gap="md">
            <GridItem span={8}>
              <Card>
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Buttons and icon buttons
                  </h3>
                  <p className="text-xs leading-5 text-muted">
                    Every icon button requires a text label. Loading buttons keep
                    their width and announce their busy state.
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button>Primary action</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="soft">Soft</Button>
                    <Button variant="danger">Danger</Button>
                    <Button variant="link">Text link</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-6">
                    <Button size="sm">Small</Button>
                    <Button>Default</Button>
                    <Button size="lg">Large</Button>
                    <Button loading loadingLabel="Saving route">
                      Saving
                    </Button>
                    <Button disabled>Disabled</Button>
                    <Button aria-busy="true" disabled>
                      Busy
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-6">
                    <IconButton label="Search fares" variant="primary">
                      <PlaneTakeoff aria-hidden="true" className="size-4" />
                    </IconButton>
                    <IconButton label="Calendar options" variant="secondary">
                      <CalendarRange aria-hidden="true" className="size-4" />
                    </IconButton>
                    <IconButton label="More information" variant="ghost">
                      <Info aria-hidden="true" className="size-4" />
                    </IconButton>
                    <IconButton
                      label="Unavailable action"
                      variant="secondary"
                      disabled
                    >
                      <CircleAlert aria-hidden="true" className="size-4" />
                    </IconButton>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="secondary" size="sm">
                          Hover or focus
                          <WandSparkles aria-hidden="true" className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Tooltips add context and never replace visible labels.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </CardContent>
              </Card>
            </GridItem>

            <GridItem span={4}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Tabs
                  </h3>
                  <p className="text-xs leading-5 text-muted">
                    Radix tabs provide roving focus and arrow-key navigation.
                  </p>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="overview">
                    <TabsList className="w-full justify-start">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="trust">Trust</TabsTrigger>
                      <TabsTrigger value="limits">Limits</TabsTrigger>
                    </TabsList>
                    <TabsContent value="overview" className="text-xs leading-6 text-muted">
                      Fare context compares an observed price with a historical
                      band for the same route and season.
                    </TabsContent>
                    <TabsContent value="trust" className="text-xs leading-6 text-muted">
                      Every insight must carry freshness, source, and sample
                      size. Labels stay visible.
                    </TabsContent>
                    <TabsContent value="limits" className="text-xs leading-6 text-muted">
                      This preview has no provider connection, account system,
                      or persistence.
                    </TabsContent>
                  </Tabs>
                </CardContent>
                <CardFooter className="mt-5 bg-surface-subtle/50">
                  <Badge variant="neutral">Keyboard ready</Badge>
                </CardFooter>
              </Card>
            </GridItem>
          </Grid>

          <Card className="mt-5">
            <CardHeader>
              <h3 className="font-display text-lg font-black text-foreground">
                Search fields
              </h3>
              <p className="text-xs leading-5 text-muted">
                The airport field is a real ARIA combobox with keyboard
                navigation, filtering, and explicit empty/error states.
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-5 lg:grid-cols-2">
                <AirportAutocomplete
                  id="design-origin"
                  label="Departure airport"
                  hint="Try “New”, “LIS”, or use the arrow keys."
                  options={sampleAirports}
                  defaultValue={sampleAirports[0]}
                  maxResults={6}
                />
                <DatePicker
                  id="design-date"
                  label="Departure date"
                  hint="Native control for predictable mobile behavior."
                  defaultValue="2026-05-14"
                />
                <Select
                  id="design-cabin"
                  label="Cabin"
                  defaultValue="economy"
                  options={[
                    { value: "economy", label: "Economy" },
                    { value: "premium", label: "Premium economy" },
                    { value: "business", label: "Business" },
                  ]}
                />
                <Field
                  id="design-email"
                  label="Email address"
                  hint="Used only for the future alert flow."
                  optional
                >
                  <Input
                    id="design-email"
                    type="email"
                    placeholder="you@example.com"
                    aria-describedby="design-email-hint"
                  />
                </Field>
                <Field
                  id="design-route-note"
                  label="Route note"
                  error="Use an origin and destination."
                >
                  <Input
                    id="design-route-note"
                    aria-invalid="true"
                    aria-describedby="design-route-note-error"
                    defaultValue="JFK to ?"
                  />
                </Field>
                <Select
                  id="design-loading"
                  label="Airlines"
                  loading
                  options={[]}
                  placeholder="Loading options"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="states" className="scroll-mt-28">
          <SectionHeading
            eyebrow="03 Feedback"
            title="Every state tells the truth."
            description="Empty, error, loading, freshness, and permission states are explicit. Nothing implies live data or a working backend."
          />

          <Grid columns={12} gap="md" className="mt-8">
            <GridItem span={4}>
              <EmptyState
                icon={<Inbox aria-hidden="true" className="size-5" />}
                title="No saved routes"
                description="Saved routes will appear here once persistence is approved."
                action={
                  <Button variant="secondary" size="sm" disabled>
                    Save a route
                  </Button>
                }
              />
            </GridItem>
            <GridItem span={4}>
              <ErrorState
                title="Fare source unavailable"
                description="No provider is connected in this preview, so no quote is being shown."
                action={
                  <Button variant="secondary" size="sm" disabled>
                    Retry connection
                  </Button>
                }
              />
            </GridItem>
            <GridItem span={4}>
              <Card className="h-full p-5">
                <p className="text-[10px] font-black tracking-[0.18em] text-muted uppercase">
                  Loading placeholders
                </p>
                <LoadingSkeleton variant="card" className="mt-4" label="Loading route card" />
              </Card>
            </GridItem>
          </Grid>

          <Grid columns={12} gap="md" className="mt-5">
            <GridItem span={7}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Dialogs and dropdowns
                  </h3>
                  <p className="text-xs leading-5 text-muted">
                    Overlays use focus trapping, escape-to-close, and an explicit
                    close control.
                  </p>
                </CardHeader>
                <CardContent className="flex flex-wrap items-start gap-3">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="secondary">
                        Open demo dialog
                        <ChevronDown aria-hidden="true" className="size-3.5" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent size="sm">
                      <DialogHeader>
                        <Badge variant="warning" className="w-fit">
                          Demo only
                        </Badge>
                        <DialogTitle>No request leaves this page</DialogTitle>
                        <DialogDescription>
                          This dialog demonstrates focus management and layout.
                          It does not submit, save, or search.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="secondary" size="sm">
                            Close
                          </Button>
                        </DialogClose>
                        <DialogClose asChild>
                          <Button size="sm">Understood</Button>
                        </DialogClose>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dropdown>
                    <DropdownTrigger asChild>
                      <Button variant="secondary">
                        Preview actions
                        <ChevronDown aria-hidden="true" className="size-3.5" />
                      </Button>
                    </DropdownTrigger>
                    <DropdownContent>
                      <DropdownLabel>Route actions</DropdownLabel>
                      <DropdownItem>
                        <SearchX aria-hidden="true" className="size-4 text-primary" />
                        Compare nearby dates
                      </DropdownItem>
                      <DropdownItem>
                        <CalendarRange aria-hidden="true" className="size-4 text-primary" />
                        Set a target fare
                      </DropdownItem>
                      <DropdownSeparator />
                      <DropdownItem disabled>
                        <ShieldAlert aria-hidden="true" className="size-4" />
                        Alerts · not available
                      </DropdownItem>
                    </DropdownContent>
                  </Dropdown>
                </CardContent>
              </Card>
            </GridItem>

            <GridItem span={5}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Freshness language
                  </h3>
                  <p className="text-xs leading-5 text-muted">
                    Status never relies on color alone; each pill includes an
                    icon and label.
                  </p>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <DataFreshness status="live" timestamp="2 min ago" />
                  <DataFreshness status="recent" timestamp="18 min ago" />
                  <DataFreshness status="stale" timestamp="3 days ago" />
                  <DataFreshness status="unavailable" />
                  <DataFreshness status="illustrative" />
                  <DataFreshness status="unknown" />
                </CardContent>
                <CardFooter>
                  <p className="text-[10px] leading-5 text-muted">
                    Live and recent are shown for future integration guidance;
                    this build only uses illustrative and unavailable states.
                  </p>
                </CardFooter>
              </Card>
            </GridItem>
          </Grid>
        </section>

        <section id="data" className="scroll-mt-28">
          <SectionHeading
            eyebrow="04 Data display"
            title="Charts with an audit trail."
            description="Chart wrappers reserve space, expose loading/empty/error states, and keep freshness metadata next to the visualization."
          />

          <Grid columns={12} gap="md" className="mt-8">
            <GridItem span={7}>
              <ChartFrame
                title="Fare context"
                description="A placeholder band and observed-fare marker would render here once a provider is connected."
                legend={
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-primary" />
                      Observed fare
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-chart-band" />
                      Typical band
                    </span>
                  </span>
                }
                meta={
                  <DataFreshness
                    status="illustrative"
                    label="Placeholder visualization"
                  />
                }
              >
                <ChartPlaceholder />
              </ChartFrame>
            </GridItem>

            <GridItem span={5} className="grid gap-5">
              <ChartFrame
                title="Loading"
                state="loading"
                description="Skeletons preserve the chart footprint."
                meta={<DataFreshness status="unknown" label="Waiting for data" />}
              />
              <ChartFrame
                title="No coverage"
                state="empty"
                description="The empty state does not fabricate a zero-value chart."
                meta={<DataFreshness status="unavailable" />}
              />
            </GridItem>

            <GridItem span={7}>
              <ChartFrame
                title="Provider error"
                state="error"
                description="Errors explain what failed and avoid showing stale values as current."
                meta={<DataFreshness status="stale" label="Last attempt failed" />}
              />
            </GridItem>
            <GridItem span={5}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="font-display text-lg font-black text-foreground">
                    Token check
                  </h3>
                </CardHeader>
                <CardContent className="space-y-3 text-xs leading-6 text-muted">
                  <p className="flex items-start gap-2">
                    <Check aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-primary" />
                    Chart grid, band, line, caution, and negative colors are
                    semantic tokens.
                  </p>
                  <p className="flex items-start gap-2">
                    <Check aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-primary" />
                    The chart grid is decorative and excluded from the
                    accessibility tree.
                  </p>
                  <p className="flex items-start gap-2">
                    <Check aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-primary" />
                    Every chart state keeps a text label so meaning never
                    depends on color.
                  </p>
                </CardContent>
              </Card>
            </GridItem>
          </Grid>
        </section>

        <section id="layout" className="scroll-mt-28">
          <SectionHeading
            eyebrow="05 Layout"
            title="A small, predictable grid."
            description="Containers control page gutters. The 12-column grid is reserved for composed sections; simple card groups can use intrinsic layouts."
          />

          <Card className="mt-8 overflow-hidden">
            <CardHeader>
              <h3 className="font-display text-lg font-black text-foreground">
                12-column responsive grid
              </h3>
              <p className="text-xs leading-5 text-muted">
                Stacks on small screens; spans only apply from the large
                breakpoint.
              </p>
            </CardHeader>
            <CardContent>
              <Grid columns={12} gap="sm">
                <GridItem span={8}>
                  <div className="flex h-24 items-center justify-center rounded-2xl border border-primary/15 bg-primary-soft text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase">
                    8 columns
                  </div>
                </GridItem>
                <GridItem span={4}>
                  <div className="flex h-24 items-center justify-center rounded-2xl border border-info/15 bg-info-soft text-[10px] font-black tracking-[0.16em] text-info uppercase">
                    4 columns
                  </div>
                </GridItem>
                {[1, 2, 3].map((item) => (
                  <GridItem key={item} span={4}>
                    <div className="flex h-20 items-center justify-center rounded-2xl border border-border bg-surface-subtle text-[10px] font-black tracking-[0.16em] text-muted uppercase">
                      Card {item}
                    </div>
                  </GridItem>
                ))}
              </Grid>
            </CardContent>
            <CardFooter className="justify-between bg-surface-subtle/50">
              <p className="text-[10px] text-muted">
                Container: default · gutter token · section spacing token
              </p>
              <Badge variant="neutral">No horizontal scroll</Badge>
            </CardFooter>
          </Card>
        </section>
      </Container>
    </main>
  );
}
