"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, parseISO } from "date-fns";
import { groupBy, sumBy } from "lodash-es";
import { motion, AnimatePresence } from "motion/react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";

export type Order = { id: string; customer: string; region: string; amount: number; placedAt: string };

const filterSchema = z.object({
  minAmount: z.coerce.number().min(0).max(10000),
  region: z.enum(["ALL", "EMEA", "AMER", "APAC"]),
});
type FilterInput = z.input<typeof filterSchema>;
type Filter = z.output<typeof filterSchema>;

const column = createColumnHelper<Order>();
const columns = [
  column.accessor("customer", { header: "Customer" }),
  column.accessor("region", { header: "Region" }),
  column.accessor("amount", { header: "Amount", cell: (c) => c.getValue().toFixed(2) }),
  column.accessor("placedAt", { header: "Placed", cell: (c) => format(parseISO(c.getValue()), "d MMM yyyy") }),
];

export function Dashboard({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<Filter>({ minAmount: 0, region: "ALL" });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [showChart, setShowChart] = useState(true);
  const form = useForm<FilterInput, unknown, Filter>({
    resolver: zodResolver(filterSchema),
    defaultValues: filter,
  });

  const visible = useMemo(
    () => orders.filter((o) => o.amount >= filter.minAmount && (filter.region === "ALL" || o.region === filter.region)),
    [orders, filter],
  );
  const byMonth = useMemo(
    () =>
      Object.entries(groupBy(visible, (o) => format(parseISO(o.placedAt), "yyyy-MM")))
        .map(([month, rows]) => ({ month, total: Math.round(sumBy(rows, "amount")) }))
        .sort((a, b) => a.month.localeCompare(b.month)),
    [visible],
  );

  const table = useReactTable({
    data: visible,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <section>
      <form onSubmit={form.handleSubmit(setFilter)} style={{ display: "flex", gap: "1rem", alignItems: "end" }}>
        <label>
          Minimum amount <input type="number" {...form.register("minAmount")} />
        </label>
        <label>
          Region{" "}
          <select {...form.register("region")}>
            {["ALL", "EMEA", "AMER", "APAC"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <button type="submit">Apply</button>
        <button type="button" onClick={() => setShowChart((s) => !s)}>
          {showChart ? "Hide" : "Show"} chart
        </button>
      </form>
      {form.formState.errors.minAmount && <p role="alert">{form.formState.errors.minAmount.message}</p>}

      <AnimatePresence>
        {showChart && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 260 }} exit={{ opacity: 0, height: 0 }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#3b5bdb" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </AnimatePresence>

      <p>{visible.length} orders</p>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  onClick={header.column.getToggleSortingHandler()}
                  style={{ cursor: "pointer", textAlign: "left" }}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {{ asc: " ▲", desc: " ▼" }[header.column.getIsSorted() as string] ?? ""}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table
            .getRowModel()
            .rows.slice(0, 50)
            .map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  );
}
