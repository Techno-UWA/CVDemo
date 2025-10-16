import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type StatCardProps = {
  title: string;
  value: string | number;
  description?: string;
  badge?: string;
};

export function StatCard({ title, value, description, badge }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-medium text-slate-300">{title}</CardTitle>
        {badge ? <Badge>{badge}</Badge> : null}
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold text-slate-50">{value}</div>
        {description ? <p className="mt-1 text-sm text-slate-400">{description}</p> : null}
      </CardContent>
    </Card>
  );
}
