import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Pencil,
  Printer,
  Banknote,
  CreditCard,
  Smartphone,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { useApi, send, useAction, printBill } from "@/api/client";
import type {
  Order,
  Invoice,
  Payment,
  EventRow,
  Detail,
  Bill,
  Line,
  Amounts,
  Table,
} from "@/api/types";
import {
  Grid,
  Pager,
  Button,
  Header,
  Waiting,
  Tag,
  Tabs,
  Confirm,
} from "@/components/common";
import { human, money, when } from "@/lib/utils";
const size = 15;
function params(page: number, filter = "all") {
  return (
    "?limit=" +
    (size + 1) +
    "&offset=" +
    page * size +
    (filter === "all" ? "" : "&status=" + filter)
  );
}
export function NewOrder() {
  return (
    <Button asChild>
      <Link to="/pos">
        <Plus />
        New order
      </Link>
    </Button>
  );
}
export function OrderList({ orders }: { orders: Order[] }) {
  const tables = useApi<Table[]>("/tables");
  return (
    <Grid
      cols={["Order", "Service", "Time", "Status", ""]}
      empty="Your first order will appear here."
      rows={orders.map((o) => [
        <Link className="textLink" to={"/orders/" + o.id}>
          {o.order_number}
        </Link>,
        o.table_id
          ? "Dine-in · " +
            (tables.data?.find((t) => t.id === o.table_id)?.table_number ||
              "#" + o.table_id)
          : "Takeaway",
        when(o.created_at),
        <Tag value={o.invoice_status === "unpaid" ? "unpaid" : o.status} />,
        <Button asChild variant="outline" size="sm">
          <Link to={"/orders/" + o.id}>
            View
            <ArrowRight />
          </Link>
        </Button>,
      ])}
    />
  );
}
export function Orders() {
  const [page, set] = useState(0),
    [status, filter] = useState("all");
  const q = useApi<Order[]>("/orders" + params(page, status));
  return (
    <>
      <Header
        title="Orders"
        hint="Review drafts, place orders and start billing."
      >
        <NewOrder />
      </Header>
      <Tabs
        items={["all", "draft", "placed", "completed", "cancelled"]}
        value={status}
        set={(v) => {
          filter(v);
          set(0);
        }}
      />
      <section className="card mt-5">
        {q.data ? (
          <>
            <OrderList orders={q.data.slice(0, size)} />
            <Pager page={page} set={set} next={q.data.length > size} />
          </>
        ) : (
          <Waiting q={q} />
        )}
      </section>
    </>
  );
}
export function HistoryPage({
  pageType,
}: {
  pageType: "invoices" | "payments" | "activity";
}) {
  const [page, set] = useState(0),
    [status, filter] = useState("all");
  const inv = pageType === "invoices",
    pay = pageType === "payments";
  const q = useApi<Invoice[] | Payment[] | EventRow[]>(
    "/" +
      (pageType === "activity" ? "audit-logs" : pageType) +
      params(page, status),
  );
  const rows = q.data?.slice(0, size);
  return (
    <>
      <Header
        title={human(pageType)}
        hint={
          inv
            ? "Review bills, record payments and print receipts."
            : pay
              ? "Recorded demo payments in INR."
              : "Recent changes recorded by the restaurant API."
        }
      />
      {inv && (
        <Tabs
          items={["all", "paid", "unpaid"]}
          value={status}
          set={(v) => {
            filter(v);
            set(0);
          }}
        />
      )}
      <section className="card mt-5">
        {rows && q.data ? (
          <>
            {inv ? (
              <Grid
                cols={["Invoice", "Issued", "Total", "Status", ""]}
                rows={(rows as Invoice[]).map((i) => [
                  <Link className="textLink" to={"/invoices/" + i.id}>
                    {i.invoice_number}
                  </Link>,
                  when(i.issued_at),
                  money(i.grand_total),
                  <Tag value={i.status} />,
                  <Button asChild variant="outline" size="sm">
                    <Link to={"/invoices/" + i.id}>
                      {i.status === "paid" ? "Receipt" : "Collect payment"}
                    </Link>
                  </Button>,
                ])}
              />
            ) : pay ? (
              <Grid
                cols={[
                  "Invoice",
                  "Paid at",
                  "Method",
                  "Amount",
                  "Reference",
                  "Status",
                ]}
                rows={(rows as Payment[]).map((p) => [
                  <Link className="textLink" to={"/invoices/" + p.invoice_id}>
                    Invoice #{p.invoice_id}
                  </Link>,
                  when(p.paid_at),
                  p.payment_method.toUpperCase(),
                  money(p.amount),
                  p.reference_number || "—",
                  <Tag value={p.status} />,
                ])}
              />
            ) : (
              <Grid
                cols={["Time", "Action", "Record", "ID"]}
                rows={(rows as EventRow[]).map((r) => [
                  when(r.created_at),
                  human(r.action),
                  human(r.entity_type),
                  r.entity_id,
                ])}
              />
            )}
            <Pager page={page} set={set} next={q.data.length > size} />
          </>
        ) : (
          <Waiting q={q} />
        )}
      </section>
    </>
  );
}
function Lines({ items, notes }: { items: Line[]; notes?: string }) {
  return (
    <section className="card">
      <div className="cardHead">
        <h2>Order items</h2>
      </div>
      <Grid
        cols={["Dish", "Qty", "Rate", "Amount"]}
        rows={items.map((i) => [
          <>
            <b>{i.item_name}</b>
            {i.special_instructions && <p>{i.special_instructions}</p>}
          </>,
          i.quantity,
          money(i.unit_price),
          money(i.line_total || 0),
        ])}
      />
      {notes && (
        <div className="pad">
          <b>Note</b>
          <p>{notes}</p>
        </div>
      )}
    </section>
  );
}
function Totals({ bill: b }: { bill: Amounts }) {
  return (
    <div className="totals stack">
      <div className="between">
        Subtotal <b>{money(b.subtotal)}</b>
      </div>
      <div className="between">
        Discount <b>− {money(b.discount_amount)}</b>
      </div>
      <div className="between">
        Tax ({Number(b.tax_rate)}%) <b>{money(b.tax_amount)}</b>
      </div>
      <div className="between total">
        Total <b>{money(b.grand_total)}</b>
      </div>
    </div>
  );
}
export function OrderView() {
  const { id } = useParams(),
    go = useNavigate();
  const path = "/orders/" + id,
    q = useApi<Detail>(path),
    tables = useApi<Table[]>("/tables");
  const action = useAction(),
    busy = action.isPending;
  const [discount, set] = useState("0"),
    [preview, show] = useState<Amounts>(),
    [confirm, ask] = useState("");
  if (!q.data) return <Waiting q={q} />;
  const order = q.data,
    inv = order.invoice;
  const open = !inv && ["draft", "placed"].includes(order.status);
  const payload = { discount_amount: discount || "0" };
  function execute() {
    action.mutate(async () => {
      if (confirm === "invoice") {
        const i = await send<Invoice>(path + "/invoice", payload);
        go("/invoices/" + i.id);
        toast.success("Invoice issued");
      } else {
        await send(path + "/" + confirm);
        toast.success(confirm === "place" ? "Order placed" : "Order cancelled");
      }
      ask("");
    });
  }
  return (
    <>
      <Header
        back="/orders"
        title={"Order #" + order.id}
        hint={order.order_number + " · " + when(order.created_at)}
      >
        <Tag value={order.status} />
        {open && (
          <Button asChild variant="outline">
            <Link to={"/pos?edit=" + id}>
              <Pencil />
              Edit order
            </Link>
          </Button>
        )}
      </Header>
      <div className="split">
        <div className="stack">
          <section className="card pad between">
            <b>
              {order.table_id
                ? "Dine-in · " +
                  (tables.data?.find((t) => t.id === order.table_id)
                    ?.table_number || "Table #" + order.table_id)
                : "Takeaway"}
            </b>
            <span>{order.items.reduce((s, i) => s + i.quantity, 0)} items</span>
          </section>
          <Lines items={order.items} notes={order.notes} />
        </div>
        <section className="card stack pad">
          <h2>Billing</h2>
          {inv ? (
            <>
              <Totals bill={inv} />
              <Button asChild>
                <Link to={"/invoices/" + inv.id}>
                  {inv.status === "paid" ? "View receipt" : "Collect payment"}
                </Link>
              </Button>
            </>
          ) : open ? (
            <>
              {!preview && (
                <div className="between total">
                  Subtotal <strong>{money(order.subtotal)}</strong>
                </div>
              )}
              {order.status === "draft" ? (
                <>
                  <p>Place this draft before generating an invoice.</p>
                  <Button disabled={busy} onClick={() => ask("place")}>
                    Place order
                  </Button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    action.mutate(async () =>
                      show(await send<Amounts>(path + "/preview", payload)),
                    );
                  }}
                >
                  <label>
                    Discount (₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={busy}
                      value={discount}
                      onChange={(e) => {
                        set(e.target.value);
                        show(undefined);
                      }}
                    />
                  </label>
                  {preview ? (
                    <>
                      <Totals bill={preview} />
                      <Button
                        disabled={busy}
                        type="button"
                        onClick={() => ask("invoice")}
                      >
                        Issue invoice
                      </Button>
                    </>
                  ) : (
                    <Button disabled={busy}>
                      {busy ? "Calculating…" : "Preview bill"}
                    </Button>
                  )}
                </form>
              )}
              <Button
                variant="ghost"
                disabled={busy}
                className="red"
                onClick={() => ask("cancel")}
              >
                Cancel order
              </Button>
            </>
          ) : (
            <p>This order is closed.</p>
          )}
        </section>
      </div>
      {confirm && (
        <Confirm
          title={
            confirm === "invoice"
              ? "Issue invoice?"
              : human(confirm) + " order?"
          }
          text={
            confirm === "invoice"
              ? "The server will calculate the final total and lock this order against changes."
              : confirm === "place"
                ? "Confirm the items and move this order to billing."
                : "This closes the order and releases its table."
          }
          close={() => ask("")}
          confirm={execute}
          busy={busy}
        />
      )}
    </>
  );
}
export function InvoiceView() {
  const { id } = useParams(),
    q = useApi<Bill>("/invoices/" + id);
  const [method, set] = useState("cash"),
    [ref, write] = useState(""),
    [confirm, ask] = useState(false),
    [recorded, done] = useState(false);
  const action = useAction();
  if (!q.data) return <Waiting q={q} />;
  const b = q.data,
    paid = b.status === "paid" || recorded;
  return (
    <>
      <Header
        title={"Invoice #" + id}
        hint={b.invoice_number + " · " + when(b.issued_at)}
        back="/invoices"
      >
        <Tag value={paid ? "paid" : "unpaid"} />
        <Button
          variant="outline"
          onClick={() => printBill(b.id)}
          disabled={recorded && b.status !== "paid"}
        >
          <Printer />
          Print receipt
        </Button>
      </Header>
      <div className="split">
        <div className="stack">
          <div className="card pad">
            <h2>{b.restaurant.restaurant_name}</h2>
            <p>{b.restaurant.address}</p>
            <Link to={"/orders/" + b.order_id} className="textLink">
              {b.order.order_number}
            </Link>
          </div>
          <Lines items={b.items} notes={b.order.notes} />
        </div>
        <section className="card stack pad">
          <h2>Bill summary</h2>
          <Totals bill={b} />
          {paid ? (
            <>
              <div className="notice">
                <CheckCircle2 />
                Payment recorded {b.payments[0]?.payment_method.toUpperCase()}
              </div>
              <NewOrder />
            </>
          ) : (
            <>
              <div className="tabs method">
                {(
                  [
                    ["cash", Banknote],
                    ["card", CreditCard],
                    ["upi", Smartphone],
                  ] as const
                ).map(([m, Icon]) => (
                  <button
                    aria-pressed={method === m}
                    onClick={() => set(m)}
                    key={m}
                  >
                    <Icon />
                    {m === "upi" ? "UPI" : human(m)}
                  </button>
                ))}
              </div>
              {method !== "cash" && (
                <label>
                  Demo reference (optional)
                  <input
                    maxLength={100}
                    value={ref}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
              )}
              <Button disabled={action.isPending} onClick={() => ask(true)}>
                Record {money(b.grand_total)}
              </Button>
              <p>Demo only. No funds will be transferred.</p>
            </>
          )}
        </section>
      </div>
      {confirm && (
        <Confirm
          title="Record full payment?"
          text={
            money(b.grand_total) +
            " by " +
            method.toUpperCase() +
            ". This will close the order."
          }
          busy={action.isPending}
          close={() => ask(false)}
          confirm={() =>
            action.mutate(async () => {
              await send("/invoices/" + id + "/pay", {
                payment_method: method,
                amount: b.grand_total,
                reference_number: method === "cash" ? null : ref || null,
              });
              done(true);
              ask(false);
              toast.success("Payment recorded");
            })
          }
        />
      )}
    </>
  );
}
