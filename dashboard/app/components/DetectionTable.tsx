import { useMemo } from "react";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";

export type Detection = {
  label: string;
  confidence: number;
  timestamp: number;
};

type DetectionTableProps = {
  detections: Detection[];
};

export function DetectionTable({ detections }: DetectionTableProps) {
  const rows = useMemo(() => detections.slice(0, 20), [detections]);
  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
      }),
    [],
  );
  const headerTimestamp = timeFormatter.format(new Date());

  return (
    <Card className="col-span-1 overflow-hidden lg:col-span-2">
      <CardHeader className="border-none">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg text-slate-100">Latest Detections</CardTitle>
          <span className="text-xs uppercase tracking-wide text-slate-500">
            Updated {headerTimestamp}
          </span>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Confidence</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-slate-500">
                  Waiting for detections…
                </TableCell>
              </TableRow>
            ) : (
              rows.map((detection, index) => {
                const time = timeFormatter.format(new Date(detection.timestamp * 1000));
                return (
                  <TableRow key={`${detection.timestamp}-${index}`}>
                    <TableCell>
                      <Badge>{detection.label}</Badge>
                    </TableCell>
                    <TableCell>{(detection.confidence * 100).toFixed(1)}%</TableCell>
                    <TableCell className="font-mono text-xs text-slate-400">{time}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
