"use client";

// The two /impact charts (Recharts). Labels arrive already translated from the server.
// RTL: the time axis runs right-to-left and the value axis sits on the right, like the page.
// The page hides the charts from screen readers and gives them a data table + summary instead,
// so the charts' own keyboard layer is turned off (nothing focusable inside aria-hidden).
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useI18n } from "@/i18n/client";

/** Colors from the design: axis text, grid lines, dark green bars, orange bars. */
const INK_MUTED = "#5b6b61";
const GRID = "#e3e6df";
const FOREST = "#1a4331";
const ACCENT = "#fdac6a";
const tickStyle = { fontSize: 12, fill: INK_MUTED };

/** Translations, number format, direction and tooltip look, for both charts. */
function useChartText() {
  const { t, f, dir } = useI18n();
  const rtl = dir === "rtl";
  // HTML tooltip box: follow the page direction.
  const tooltip = {
    contentStyle: { direction: dir, textAlign: "start" as const, borderRadius: 8, borderColor: GRID },
    labelStyle: { fontWeight: 600, color: FOREST },
  };
  return { t, f, rtl, tooltip };
}

/** Bars: completed pickups per day for the last 30 days. */
export function PickupsPerDayChart({ data }: { data: { date: string; label: string; count: number }[] }) {
  const { t, f, rtl, tooltip } = useChartText();
  return (
    // dir="ltr": SVG text anchors flip under an RTL page and labels would overlap the bars.
    // The RTL layout is done explicitly (reversed axis, value axis on the right).
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          accessibilityLayer={false}
          data={data}
          margin={{ top: 8, right: rtl ? 8 : 16, left: rtl ? 16 : 8, bottom: 28 }}
        >
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="label"
            reversed={rtl}
            tick={tickStyle}
            tickMargin={6}
            interval="preserveStartEnd"
            minTickGap={16}
            label={{ value: t.impact.perDayX, position: "insideBottom", offset: -20, fill: INK_MUTED, fontSize: 13 }}
          />
          <YAxis
            allowDecimals={false}
            orientation={rtl ? "right" : "left"}
            width={56}
            tick={tickStyle}
            tickFormatter={(v: number) => f.number(v)}
            label={{
              value: t.impact.perDayY,
              angle: rtl ? 90 : -90,
              position: rtl ? "insideRight" : "insideLeft",
              fill: INK_MUTED,
              fontSize: 13,
              style: { textAnchor: "middle" },
            }}
          />
          <Tooltip
            {...tooltip}
            cursor={{ fill: "rgba(26,67,49,0.06)" }}
            formatter={(value) => [f.number(Number(value)), t.impact.perDayY]}
          />
          <Bar
            isAnimationActive={false}
            dataKey="count"
            name={t.impact.perDayY}
            fill={FOREST}
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars: number of donations per food type. */
export function FoodTypeChart({ data }: { data: { foodType: string; label: string; count: number }[] }) {
  const { t, f, rtl, tooltip } = useChartText();
  const shorten = (s: string) => (s.length > 22 ? `${s.slice(0, 21)}…` : s);
  return (
    // dir="ltr": SVG text anchors flip under an RTL page and labels would overlap the bars.
    // The RTL layout is done explicitly (reversed axis, value axis on the right).
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={Math.max(160, data.length * 44 + 90)}>
        <BarChart
          accessibilityLayer={false}
          layout="vertical"
          data={data}
          margin={{ top: 28, right: rtl ? 8 : 24, left: rtl ? 24 : 8, bottom: 28 }}
        >
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            allowDecimals={false}
            reversed={rtl}
            tick={tickStyle}
            tickFormatter={(v: number) => f.number(v)}
            label={{ value: t.impact.byFoodX, position: "insideBottom", offset: -20, fill: INK_MUTED, fontSize: 13 }}
          />
          <YAxis
            type="category"
            dataKey="label"
            orientation={rtl ? "right" : "left"}
            width={150}
            tick={tickStyle}
            tickFormatter={shorten}
            label={{ value: t.impact.byFoodY, position: "top", offset: 12, fill: INK_MUTED, fontSize: 13 }}
          />
          <Tooltip
            {...tooltip}
            cursor={{ fill: "rgba(253,172,106,0.15)" }}
            formatter={(value) => [f.number(Number(value)), t.impact.byFoodX]}
          />
          <Bar
            isAnimationActive={false}
            dataKey="count"
            name={t.impact.byFoodX}
            fill={ACCENT}
            radius={rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
