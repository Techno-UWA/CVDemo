import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Detection } from "./DetectionTable";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type DetectionChartProps = {
  detections: Detection[];
};

const formatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
});

export function DetectionChart({ detections }: DetectionChartProps) {
  const chartData = useMemo(() => {
    const bucket = new Map<number, number>();
    detections.forEach((item) => {
      const minute = Math.floor(item.timestamp / 60) * 60;
      bucket.set(minute, (bucket.get(minute) ?? 0) + 1);
    });

    return Array.from(bucket.entries())
      .sort(([a], [b]) => a - b)
      .slice(-20)
      .map(([minute, count]) => ({
        time: formatter.format(new Date(minute * 1000)),
        count,
      }));
  }, [detections]);

  return (
    <Card className="col-span-1 lg:col-span-3">
      <CardHeader>
        <CardTitle className="text-lg text-slate-100">Detections Over Time</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-500">
            Waiting for detections…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" />
              <XAxis dataKey="time" stroke="#94a3b8" tickLine={false} />
              <YAxis allowDecimals={false} stroke="#94a3b8" width={40} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#1e293b",
                  color: "#f1f5f9",
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
