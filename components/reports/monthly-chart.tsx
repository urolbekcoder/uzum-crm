"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompact, formatMoney } from "@/lib/utils";

interface Point {
  label: string;
  revenue: number;
  profit: number;
  expenses: number;
}

export function MonthlyChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="hsl(var(--border))"
        />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis
          tickFormatter={(value) => formatCompact(Number(value))}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          width={70}
        />
        <Tooltip
          formatter={(value, name) => [
            formatMoney(Number(value)),
            name === "revenue"
              ? "Tushum"
              : name === "profit"
                ? "Sof foyda"
                : "Xarajatlar",
          ]}
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 10,
            fontSize: 12,
            color: "hsl(var(--foreground))",
          }}
        />
        <Bar
          dataKey="revenue"
          name="revenue"
          fill="#6366f1"
          radius={[4, 4, 0, 0]}
          maxBarSize={44}
        />
        <Bar
          dataKey="expenses"
          name="expenses"
          fill="#f59e0b"
          radius={[4, 4, 0, 0]}
          maxBarSize={44}
        />
        <Line
          type="monotone"
          dataKey="profit"
          name="profit"
          stroke="#10b981"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
