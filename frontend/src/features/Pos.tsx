import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Minus,
  ShoppingBag,
  Trash2,
  Utensils,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Dish } from "@/components/Dish";
import {
  Header,
  Button,
  Waiting,
  Empty,
  SearchBox,
  Confirm,
} from "@/components/common";
import { useApi, send, useAction } from "@/api/client";
import type { Item, Table, Category, Line, Detail } from "@/api/types";
import { money } from "@/lib/utils";

export default function Pos() {
  const [params] = useSearchParams();
  const key = params.get("edit");
  const order = useApi<Detail>("/orders/" + key, !!key);
  const cats = useApi<Category[]>("/categories");
  const products = useApi<Item[]>("/menu-items?available_only=true");
  const tables = useApi<Table[]>("/tables");
  if (key && !order.data) return <Waiting q={order} />;
  if (
    order.data &&
    (order.data.invoice || !["draft", "placed"].includes(order.data.status))
  )
    return <Empty>This order is locked.</Empty>;
  if (!cats.data || !products.data || !tables.data)
    return (
      <Waiting q={!cats.data ? cats : !products.data ? products : tables} />
    );
  return (
    <Register
      original={order.data}
      categories={cats.data.filter((c) => c.is_active)}
      products={products.data}
      tables={tables.data}
      initial={params.get("table") || ""}
    />
  );
}
function Register({
  original,
  categories,
  products,
  tables,
  initial,
}: {
  original?: Detail;
  categories: Category[];
  products: Item[];
  tables: Table[];
  initial: string;
}) {
  const [cart, set] = useState<Line[]>(original?.items || []),
    [q, search] = useState(""),
    [cat, select] = useState(0);
  const [mode, change] = useState(original?.order_type || "dine_in"),
    [table, choose] = useState(String(original?.table_id || initial)),
    [notes, write] = useState(original?.notes || ""),
    [reset, ask] = useState(false);
  const action = useAction(),
    go = useNavigate();
  const [atCart, at] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      at(entry.isIntersecting),
    );
    observer.observe(document.getElementById("basket")!);
    return () => observer.disconnect();
  }, []);
  const dine = mode === "dine_in";
  const filtered = products.filter(
    (p) =>
      (!cat || p.category_id === cat) &&
      p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const count = cart.reduce((n, i) => n + i.quantity, 0),
    total =
      cart.reduce(
        (n, i) => n + Math.round(Number(i.unit_price) * 100) * i.quantity,
        0,
      ) / 100;
  function qty(idx: number, n: number) {
    set(
      cart
        .map((i, j) => (j === idx ? { ...i, quantity: Math.min(999, n) } : i))
        .filter((i) => i.quantity > 0),
    );
  }
  function add(p: Item) {
    const idx = cart.findIndex((line) => line.menu_item_id === p.id);
    if (idx >= 0) qty(idx, cart[idx].quantity + 1);
    else if (cart.length < 100)
      set([
        ...cart,
        {
          menu_item_id: p.id,
          item_name: p.name,
          unit_price: p.price,
          quantity: 1,
        },
      ]);
    else toast.error("Maximum 100 lines per order.");
  }
  useEffect(() => {
    if (!count) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);
  function save() {
    const body = {
      items: cart.map(({ menu_item_id, quantity, special_instructions }) => ({
        menu_item_id,
        quantity,
        special_instructions,
      })),
      notes: notes || null,
    };
    action.mutate(async () => {
      const saved = original
        ? await send<Detail>("/orders/" + original.id, body, "put")
        : await send<Detail>("/orders", {
            ...body,
            order_type: mode,
            table_id: dine ? Number(table) : null,
          });
      go("/orders/" + saved.id, { replace: true });
      toast.success(
        original
          ? "Order updated"
          : "Draft saved. Review and place your order.",
      );
    });
  }
  return (
    <>
      <Header
        title={original ? "Edit order" : "Point of sale"}
        hint={original?.order_number || "Select dishes to start an order."}
      >
        <SearchBox value={q} set={search} placeholder="Search menu" />
      </Header>
      <div className="register">
        <div>
          <div className="chips">
            {[{ id: 0, name: "All dishes" }, ...categories].map((c) => (
              <button
                key={c.id}
                aria-pressed={cat === c.id}
                onClick={() => select(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="products">
            {filtered.map((p) => {
              const line = cart.find((i) => i.menu_item_id === p.id);
              return (
                <button
                  key={p.id}
                  className={"product card " + (line ? "chosen" : "")}
                  aria-label={"Add " + p.name}
                  onClick={() => add(p)}
                  disabled={action.isPending}
                >
                  <div className={"plate shade" + (p.category_id % 5)}>
                    <Dish
                      name={p.name}
                      category={
                        categories.find((c) => c.id === p.category_id)?.name ||
                        ""
                      }
                    />
                    {line && <span className="count">{line.quantity}</span>}
                  </div>
                  <strong>{p.name}</strong>
                  <div className="between">
                    <b>{money(p.price)}</b>
                    <span>
                      <Plus size={17} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {!filtered.length && <Empty>No available dishes match.</Empty>}
        </div>
        {!atCart && (
          <button
            onClick={() => document.getElementById("basket")?.scrollIntoView()}
            className="mobile basketLink"
          >
            {count} {count === 1 ? "item" : "items"} · {money(total)}{" "}
            <ArrowRight size={16} />
          </button>
        )}
        <section id="basket" className="card pad basket stack">
          <div className="between">
            <h2>
              Current order <span className="subtle">({count})</span>
            </h2>
            {count > 0 && (
              <Button
                size="icon"
                variant="ghost"
                aria-label="Clear order"
                onClick={() => ask(true)}
              >
                <Trash2 />
              </Button>
            )}
          </div>
          <div className="tabs mode">
            <button
              disabled={!!original}
              aria-pressed={dine}
              onClick={() => change("dine_in")}
            >
              <Utensils />
              Dine-in
            </button>
            <button
              disabled={!!original}
              aria-pressed={!dine}
              onClick={() => change("takeaway")}
            >
              <ShoppingBag />
              Takeaway
            </button>
          </div>
          {dine && (
            <select
              aria-label="Dining table"
              value={table}
              disabled={!!original}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Select a table</option>
              {tables
                .filter(
                  (t) =>
                    (t.is_active && t.status === "available") ||
                    t.id === original?.table_id,
                )
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.table_number} · {t.capacity} seats
                  </option>
                ))}
            </select>
          )}
          {!cart.length && <Empty>Add a dish from the menu.</Empty>}
          <div className="lines">
            {cart.map((i, index) => (
              <div key={index} className="line">
                <div className="between">
                  <b>{i.item_name}</b>
                  <b>{money(Number(i.unit_price) * i.quantity)}</b>
                </div>
                <div className="between">
                  <input
                    className="instruction"
                    aria-label={"Instructions for " + i.item_name}
                    placeholder="+ Add instructions"
                    maxLength={500}
                    value={i.special_instructions || ""}
                    onChange={(e) =>
                      set(
                        cart.map((l, j) =>
                          j === index
                            ? { ...l, special_instructions: e.target.value }
                            : l,
                        ),
                      )
                    }
                  />
                  <div className="qty">
                    <button
                      aria-label={"Decrease " + i.item_name}
                      onClick={() => qty(index, i.quantity - 1)}
                    >
                      <Minus />
                    </button>
                    {i.quantity}
                    <button
                      aria-label={"Increase " + i.item_name}
                      onClick={() => qty(index, i.quantity + 1)}
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <input
            placeholder="Order note (optional)"
            aria-label="Order notes"
            maxLength={500}
            value={notes}
            onChange={(e) => write(e.target.value)}
          />
          <div className="between total">
            Subtotal <strong>{money(total)}</strong>
          </div>
          <Button
            disabled={action.isPending || !count || (dine && !table)}
            onClick={save}
          >
            {action.isPending
              ? "Saving…"
              : original
                ? "Save changes"
                : "Save & review"}
            <ArrowRight />
          </Button>
        </section>
      </div>
      {reset && (
        <Confirm
          title="Clear this basket?"
          text="This removes the current items from the editor."
          close={() => ask(false)}
          confirm={() => {
            set([]);
            write("");
            ask(false);
          }}
          busy={false}
        />
      )}
    </>
  );
}
