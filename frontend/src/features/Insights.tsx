import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowUpRight,
  Banknote,
  Receipt,
  ShoppingBag,
  Wallet,
  ChartColumn,
  IndianRupee,
  Percent,
  Download,
} from "lucide-react";
import { useApi } from "@/api/client";
import type { Sales, Dashboard, Day } from "@/api/types";
import { Header, Button, Empty, Waiting } from "@/components/common";
import { day, pretty, money, human } from "@/lib/utils";
import { NewOrder, OrderList } from "./Orders";
function Metrics({ s, d }: { s: Sales; d?: Dashboard }) {
  const stats = [
    ["Revenue", money(s.revenue), IndianRupee, "/reports"],
    ["Paid orders", s.paid_orders, Receipt, "/invoices"],
    ...(d
      ? ([
          ["Open orders", d.open_orders, ShoppingBag, "/orders"],
          ["Unpaid bills", d.unpaid_invoices, Wallet, "/invoices"],
        ] as const)
      : ([
          ["Average bill", money(s.average_bill), Banknote, "/invoices"],
          ["Discounts", money(s.discounts), Percent, "/invoices"],
        ] as const)),
  ] as const;
  return (
    <div className="metrics">
      {stats.map(([label, value, Icon, link]) => (
        <Link to={link} className="card metric" key={label}>
          <div className="row">
            <span className="symbol">
              <Icon />
            </span>
            {label}
          </div>
          <strong>{value}</strong>
        </Link>
      ))}
    </div>
  );
}
function Chart({ days }: { days: Day[] }) {
  const data = days.map((d) => ({
    label: pretty(d.date),
    sales: Number(d.revenue),
  }));
  return (
    <section className="card pad">
      <div className="between">
        <h2>Revenue</h2>
        <span className="subtle">
          {pretty(days[0].date)} – {pretty(days.at(-1)!.date)}
        </span>
      </div>
      <div className="trend">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={data}
            margin={{ left: 0, right: 22, top: 14, bottom: 0 }}
          >
            <defs>
              <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#379675" stopOpacity=".3" />
                <stop offset="100%" stopColor="#379675" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#dde6df"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={12}
              dy={8}
            />
            <YAxis
              width={55}
              tickFormatter={(n) =>
                "₹" +
                Intl.NumberFormat("en-IN", { notation: "compact" }).format(n)
              }
              axisLine={false}
              tickLine={false}
              domain={[0, (n: number) => n || 100]}
            />
            <Tooltip formatter={(v) => money(Number(v))} />
            <Area
              name="Revenue"
              type="monotone"
              dataKey="sales"
              stroke="#237756"
              fill="url(#fade)"
              strokeWidth={2.5}
              dot={days.length < 10 ? { r: 3, fill: "#fff" } : false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
function Top({ s }: { s: Sales }) {
  return (
    <section className="card pad stack">
      <h2>Best sellers</h2>
      {s.top_items.length ? (
        s.top_items.map((t, i) => (
          <div key={t.name} className="between">
            <div className="row">
              <span className="rank">{i + 1}</span>
              <b>{t.name}</b>
            </div>
            <span className="subtle">{t.quantity} sold</span>
          </div>
        ))
      ) : (
        <Empty>Paid orders will show the most popular dishes here.</Empty>
      )}
    </section>
  );
}
function Home() {
  const q = useApi<Dashboard>("/dashboard");
  if (!q.data)
    return (
      <>
        <Header title="Dashboard">
          <NewOrder />
        </Header>
        <Waiting q={q} />
      </>
    );
  const d = q.data,
    t = d.tables,
    n = t.available + t.occupied + t.reserved;
  return (
    <>
      <Header
        title="Dashboard"
        hint={
          new Date(day() + "T12:00:00").toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          }) + " · IST"
        }
      >
        <Button asChild variant="outline">
          <Link to="/reports">
            <ChartColumn />
            Sales reports
          </Link>
        </Button>
        <NewOrder />
      </Header>
      <Metrics s={d.today} d={d} />
      <div className="insight">
        <Chart days={d.last_seven_days} />
        <section className="card pad stack">
          <div className="between">
            <h2>Table status</h2>
            <Link className="textLink" to="/tables" aria-label="Manage tables">
              <ArrowUpRight />
            </Link>
          </div>
          <div
            className="ring"
            style={{
              background: n
                ? "conic-gradient(#287053 " +
                  (100 * t.available) / n +
                  "%, #ed9d55 0 " +
                  (100 * (t.available + t.occupied)) / n +
                  "%,#a1abc9 0)"
                : "#eee",
            }}
          >
            <div>
              <strong>{n}</strong>Tables
            </div>
          </div>
          {["available", "occupied", "reserved"].map((k) => (
            <div key={k} className="between">
              <span className={"row dot " + k}>{human(k)}</span>
              <b>{t[k]}</b>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="cardHead between">
            <h2>Recent orders</h2>
            <Link to="/orders" className="textLink">
              View all →
            </Link>
          </div>
          <OrderList orders={d.recent_orders.slice(0, 5)} />
        </section>
        <Top s={d.today} />
      </div>
    </>
  );
}
function download(s: Sales) {
  const csv = [
    "Date,Revenue (INR)",
    ...s.daily.map((d) => d.date + "," + d.revenue),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "sales-" + s.start + "-" + s.end + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Reports() {
  const [dates, filter] = useState([day(6), day()]);
  const q = useApi<Sales>(
    "/reports/sales?start=" + dates[0] + "&end=" + dates[1],
  );
  const s = q.data;
  return (
    <>
      <Header
        title="Sales reports"
        hint="Successful payments by date · India Standard Time"
      >
        <Button
          variant="outline"
          disabled={!s}
          onClick={() => s && download(s)}
        >
          <Download />
          Daily CSV
        </Button>
      </Header>
      <form
        className="range"
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          filter([String(values.get("start")), String(values.get("end"))]);
        }}
      >
        <label>
          From
          <input type="date" required name="start" defaultValue={dates[0]} />
        </label>
        <label>
          Through
          <input type="date" required name="end" defaultValue={dates[1]} />
        </label>
        <Button>Apply dates</Button>
      </form>
      {s ? (
        <>
          <Metrics s={s} />
          <div className="insight">
            <Chart days={s.daily} />
            <section className="card pad stack">
              <h2>Payment methods</h2>
              {Object.entries(s.by_method).map(([m, v]) => (
                <div key={m}>
                  <div className="between">
                    {m === "upi" ? "UPI" : human(m)}
                    <strong>{money(v)}</strong>
                  </div>
                  <div className="bar">
                    <div
                      style={{
                        width:
                          ((Number(v) / Number(s.revenue)) * 100 || 0) + "%",
                      }}
                    />
                  </div>
                </div>
              ))}
              <div className="between total">
                Tax collected <b>{money(s.tax)}</b>
              </div>
            </section>
            <Top s={s} />
          </div>
        </>
      ) : (
        <Waiting q={q} />
      )}
    </>
  );
}
export default function Insights({ reports }: { reports?: boolean }) {
  return reports ? <Reports /> : <Home />;
}
