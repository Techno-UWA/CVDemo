import * as React from "react";
import { cn } from "@/lib/utils";

export const Table = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableElement>) => (
  <div className="w-full overflow-x-auto">
    <table
      className={cn(
        "w-full min-w-full divide-y divide-slate-800 text-left text-sm text-slate-200",
        className,
      )}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const TableHeader = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={cn("bg-slate-900/70", className)} {...props}>
    {children}
  </thead>
);

export const TableBody = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={cn("divide-y divide-slate-800", className)} {...props}>
    {children}
  </tbody>
);

export const TableRow = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn("hover:bg-slate-900/50", className)} {...props}>
    {children}
  </tr>
);

export const TableHead = ({
  className,
  children,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={cn("px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400", className)}
    {...props}
  >
    {children}
  </th>
);

export const TableCell = ({
  className,
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn("px-4 py-3 align-middle text-sm text-slate-100", className)} {...props}>
    {children}
  </td>
);
