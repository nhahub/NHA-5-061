"use client";

// The admin dashboard charts (Recharts). Labels arrive already translated from the server.
// Two series per chart, in a validated pair (green + orange: colour-blind safe), with a legend,
// a hover tooltip, and a hidden data table on the page for screen readers (the chart itself is
// aria-hidden, so its keyboard layer is turned off).
// RTL: the time axis runs right-to-left and the value axis sits on the right, like the page.
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useI18n } from "@/i18n/client";

/**
 * Series colors: green + orange, checked to stay apart for colour-blind readers.
 * (AdminView.tsx has the same two values for the legends; keep them the same.)
 */
const SERIES_A = "#2f855a";
const SERIES_B = "#dd8a2e";
/** Axis text, grid lines and tooltip title colors (from the design). */
const INK_MUTED = "#5b6b61";
const GRID = "#e3e6df";
const FOREST = "#1a4331";
const tickStyle = { fontSize: 12, fill: INK_MUTED };

/** One day on a chart: its label and the two series' values. */
type Point = { label: string; a: number; b: number };

/** Settings both charts share: tooltip, axes (mirrored in Arabic) and margins. */
function useChart() {
  const { f, dir } = useI18n();
  const rtl = dir === "rtl";
  const tooltip = {
    contentStyle: { direction: dir, textAlign: "start" as const, borderRadius: 12, borderColor: GRID, fontSize: 13 },
    labelStyle: { fontWeight: 600, color: FOREST, marginBottom: 4 },
    formatter: (value: unknown, name: unknown) => [f.number(Number(value)), String(name)] as [string, string],
  };
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke={GRID} />
      <XAxis
        dataKey="label"
        reversed={rtl}
        tick={tickStyle}
        tickMargin={8}
        interval="preserveStartEnd"
        minTickGap={24}
      />
      <YAxis
        allowDecimals={false}
        orientation={rtl ? "right" : "left"}
        width={36}
        tick={tickStyle}
        tickFormatter={(v: number) => f.number(v)}
      />
    </>
  );
  const margin = { top: 8, right: rtl ? 4 : 12, left: rtl ? 12 : 4, bottom: 0 };
  return { rtl, tooltip, axes, margin };
}

/** Two lines over the last 30 days (e.g. donations posted vs completed pickups). */
export function TwoLinesChart({ data, names }: { data: Point[]; names: [string, string] }) {
  const { tooltip, axes, margin } = useChart();
  return (
    // dir="ltr": SVG text anchors flip under an RTL page; the RTL layout is done explicitly.
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart accessibilityLayer={false} data={data} margin={margin}>
          {axes}
          <Tooltip {...tooltip} cursor={{ stroke: INK_MUTED, strokeDasharray: "3 3" }} />
          <Line
            isAnimationActive={false}
            type="linear"
            dataKey="a"
            name={names[0]}
            stroke={SERIES_A}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
          />
          <Line
            isAnimationActive={false}
            type="linear"
            dataKey="b"
            name={names[1]}
            stroke={SERIES_B}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Stacked bars per day (e.g. new donors + new receivers). */
export function StackedBarsChart({ data, names }: { data: Point[]; names: [string, string] }) {
  const { tooltip, axes, margin } = useChart();
  return (
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart accessibilityLayer={false} data={data} margin={margin}>
          {axes}
          <Tooltip {...tooltip} cursor={{ fill: "rgba(26,67,49,0.06)" }} />
          <Bar
            isAnimationActive={false}
            dataKey="a"
            name={names[0]}
            stackId="s"
            fill={SERIES_A}
            stroke="#fff"
            strokeWidth={1}
            maxBarSize={18}
          />
          <Bar
            isAnimationActive={false}
            dataKey="b"
            name={names[1]}
            stackId="s"
            fill={SERIES_B}
            stroke="#fff"
            strokeWidth={1}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
