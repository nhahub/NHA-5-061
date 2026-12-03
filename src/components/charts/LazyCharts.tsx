"use client";

// The charts library (Recharts) is the biggest script on the site. These wrappers load it only
// when a chart is about to scroll into view, so it never slows down the first paint or the
// page becoming usable. Until then a placeholder of the chart's exact height holds its place
// (nothing jumps when the chart arrives). Same names and props as the real charts.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import type * as Impact from "@/app/[lang]/(public)/impact/ImpactCharts";
import type * as Admin from "@/app/[lang]/(app)/dashboard/AdminCharts";

/** A grey box the size of the chart, shown until the chart is ready. */
function Placeholder({ height }: { height: number }) {
  return <div className="animate-pulse rounded-xl bg-surface/70" style={{ height }} />;
}

/** Renders `children` once the box comes within 300px of the screen. */
function WhenVisible({ height, children }: { height: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ minHeight: height }}>
      {show ? children : <Placeholder height={height} />}
    </div>
  );
}

/** Download the /impact charts code (only when first needed). */
const loadImpact = () => import("@/app/[lang]/(public)/impact/ImpactCharts");
/** Download the admin dashboard charts code (only when first needed). */
const loadAdmin = () => import("@/app/[lang]/(app)/dashboard/AdminCharts");

/** The real charts, loaded in the browser only (charts need the screen size, so nothing to render on the server). */
const PickupsPerDay = dynamic(() => loadImpact().then((m) => m.PickupsPerDayChart), {
  ssr: false,
  loading: () => <Placeholder height={300} />,
});
const FoodType = dynamic(() => loadImpact().then((m) => m.FoodTypeChart), {
  ssr: false,
  loading: () => <Placeholder height={160} />,
});
const TwoLines = dynamic(() => loadAdmin().then((m) => m.TwoLinesChart), {
  ssr: false,
  loading: () => <Placeholder height={260} />,
});
const StackedBars = dynamic(() => loadAdmin().then((m) => m.StackedBarsChart), {
  ssr: false,
  loading: () => <Placeholder height={220} />,
});

/** Bars: completed pickups per day (the /impact page and the donor dashboard). */
export function PickupsPerDayChart(props: ComponentProps<typeof Impact.PickupsPerDayChart>) {
  return (
    <WhenVisible height={300}>
      <PickupsPerDay {...props} />
    </WhenVisible>
  );
}

/** Bars: number of donations per food type (/impact). */
export function FoodTypeChart(props: ComponentProps<typeof Impact.FoodTypeChart>) {
  // same height formula as the chart itself
  return (
    <WhenVisible height={Math.max(160, props.data.length * 44 + 90)}>
      <FoodType {...props} />
    </WhenVisible>
  );
}

/** Two lines over 30 days (admin dashboard: donations posted vs completed pickups). */
export function TwoLinesChart(props: ComponentProps<typeof Admin.TwoLinesChart>) {
  return (
    <WhenVisible height={260}>
      <TwoLines {...props} />
    </WhenVisible>
  );
}

/** Stacked bars per day (admin dashboard: new donors + new receivers). */
export function StackedBarsChart(props: ComponentProps<typeof Admin.StackedBarsChart>) {
  return (
    <WhenVisible height={220}>
      <StackedBars {...props} />
    </WhenVisible>
  );
}
