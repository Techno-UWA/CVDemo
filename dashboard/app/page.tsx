"use client";

import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Detection, DetectionTable } from "./components/DetectionTable";
import { DetectionChart } from "./components/Chart";
import { StatCard } from "./components/StatCard";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";

const POLL_INTERVAL_MS = 2000;

export default function DashboardPage() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchDetections = useCallback(async () => {
    try {
      const response = await axios.get<Detection[]>("/api/detections");
      setDetections(response.data ?? []);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to fetch detections", err);
      setError("Unable to contact backend. Ensure python service is running on port 8000.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDetections();
    const interval = setInterval(fetchDetections, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchDetections]);

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
      }),
    [],
  );

  const perClassCounts = useMemo(() => {
    const counts = new Map<string, number>();
    detections.forEach((detection) => {
      counts.set(detection.label, (counts.get(detection.label) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [detections]);

  const totalDetections = detections.length;
  const uniqueClasses = perClassCounts.length;
  const latestDetection = detections[0];
  const lastDetectionTime = latestDetection
    ? timeFormatter.format(new Date(latestDetection.timestamp * 1000))
    : "—";
  const topClass = perClassCounts[0];
  const lastUpdatedLabel = lastUpdated ? timeFormatter.format(lastUpdated) : null;

  const handleManualRefresh = useCallback(() => {
    setIsLoading(true);
    void fetchDetections();
  }, [fetchDetections]);

  return (
    <main className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-slate-50">RF-DETR Live Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitoring real-time detections from the local RF-DETR backend.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdatedLabel ? (
            <span className="text-xs uppercase tracking-wide text-slate-500">
              Updated {lastUpdatedLabel}
            </span>
          ) : null}
          <Button onClick={handleManualRefresh} disabled={isLoading}>
            Refresh
          </Button>
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-rose-500/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Detections" value={totalDetections} description="Last 100 events" />
        <StatCard title="Active Classes" value={uniqueClasses} description="Unique labels observed" />
        <StatCard title="Last Detection" value={lastDetectionTime} description="Most recent event" />
        <StatCard
          title="Top Class"
          value={topClass ? topClass[0] : "—"}
          description={topClass ? `${topClass[1]} sightings` : "Waiting for data"}
          badge={topClass ? "Live" : undefined}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <DetectionChart detections={detections} />
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-lg text-slate-100">Per-Class Counts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {perClassCounts.length === 0 ? (
              <p className="text-sm text-slate-500">Waiting for detections…</p>
            ) : (
              perClassCounts.map(([label, count]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2"
                >
                  <Badge variant="outline">{label}</Badge>
                  <span className="font-mono text-sm text-slate-200">{count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <section>
        <DetectionTable detections={detections} />
      </section>
    </main>
  );
}
