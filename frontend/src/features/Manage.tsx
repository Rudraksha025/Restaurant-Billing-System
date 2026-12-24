import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Users, Armchair, Check } from "lucide-react";
import { toast } from "sonner";
import { useApi, send, useAction } from "@/api/client";
import type { Category, Item, Settings, Table } from "@/api/types";
import {
  Header,
  Button,
  Waiting,
  Empty,
  Tag,
  Tabs,
  Modal,
  Grid,
  SearchBox,
} from "@/components/common";
import { money } from "@/lib/utils";

type Edit =
  | { type: "item"; obj?: Item }
  | { type: "category"; obj?: Category }
  | { type: "table"; obj?: Table };
function Editor({
  edit,
  cats = [],
  close,
}: {
  edit: Edit;
  cats?: Category[];
  close: () => void;
}) {
  const action = useAction();
  const { type, obj } = edit;
  const path =
    { item: "/menu-items", category: "/categories", table: "/tables" }[type] +
    (obj ? "/" + obj.id : "");
  return (
    <Modal
      title={(obj ? "Edit " : "Add ") + type}
      close={close}
      busy={action.isPending}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const get = (k: string) => String(fd.get(k) || "").trim();
          const common = {
            name: get("name"),
            description: get("description") || null,
          };
          const data =
            type === "table"
              ? {
                  table_number: get("table_number"),
                  capacity: Number(get("capacity")),
                  reserved: fd.has("reserved"),
                  is_active: fd.has("active"),
                }
              : type === "category"
                ? { ...common, is_active: fd.has("active") }
                : {
                    ...common,
                    price: get("price"),
                    category_id: Number(get("category_id")),
                    is_available: fd.has("active"),
                  };
          action.mutate(async () => {
            await send(path, data, obj ? "put" : "post");
            toast.success("Changes saved");
            close();
          });
        }}
      >
        {edit.type === "table" ? (
          <>
            <label>
              Table number
              <input
                required
                maxLength={20}
                name="table_number"
                defaultValue={edit.obj?.table_number}
              />
            </label>
            <label>
              Seats
              <input
                type="number"
                min="1"
                max="1000"
                required
                name="capacity"
                defaultValue={edit.obj?.capacity || 4}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="reserved"
                defaultChecked={edit.obj?.status === "reserved"}
              />
              Reserved
            </label>
          </>
        ) : (
          <>
            <label>
              Name
              <input
                required
                maxLength={type === "item" ? 150 : 100}
                name="name"
                defaultValue={edit.obj?.name}
              />
            </label>
            {edit.type === "item" && (
              <>
                <label>
                  Category
                  <select
                    required
                    name="category_id"
                    defaultValue={edit.obj?.category_id || ""}
                  >
                    <option value="" disabled>
                      Choose category
                    </option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {!c.is_active ? " (inactive)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Price (₹)
                  <input
                    name="price"
                    type="number"
                    min=".01"
                    step=".01"
                    required
                    defaultValue={edit.obj?.price}
                  />
                </label>
              </>
            )}
            <label>
              Description
              <textarea
                maxLength={500}
                name="description"
                defaultValue={edit.obj?.description || ""}
              />
            </label>
          </>
        )}
        <label className="check">
          <input
            type="checkbox"
            name="active"
            defaultChecked={
              (edit.type === "item"
                ? edit.obj?.is_available
                : edit.obj?.is_active) ?? true
            }
          />
          {type === "item" ? "Available for orders" : "Active"}
        </label>
        <Button disabled={action.isPending}>
          {action.isPending ? "Saving…" : "Save " + type}
        </Button>
      </form>
    </Modal>
  );
}
export function MenuPage() {
  const [tab, change] = useState("items"),
    [text, set] = useState(""),
    [cat, choose] = useState(""),
    [edit, show] = useState<Edit>();
  const items = useApi<Item[]>("/menu-items"),
    cats = useApi<Category[]>("/categories");
  if (!items.data || !cats.data)
    return <Waiting q={!items.data ? items : cats} />;
  const match = (name: string) =>
    name.toLowerCase().includes(text.toLowerCase());
  const list = items.data.filter(
    (i) => match(i.name) && (!cat || i.category_id === +cat),
  );
  const name = (id: number) => cats.data.find((c) => c.id === id);
  const mode = tab === "items";
  return (
    <>
      <Header title="Menu" hint="Manage dishes, prices and availability.">
        <Button onClick={() => show({ type: mode ? "item" : "category" })}>
          <Plus />
          Add {mode ? "item" : "category"}
        </Button>
      </Header>
      <div className="between wrap mb-5">
        <Tabs
          items={["items", "categories"]}
          value={tab}
          set={(t) => {
            change(t);
            set("");
          }}
        />
        <div className="row wrap">
          <SearchBox value={text} set={set} placeholder={"Search " + tab} />
          {mode && (
            <select
              aria-label="Category filter"
              value={cat}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All categories</option>
              {cats.data.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <section className="card">
        {mode ? (
          <Grid
            cols={["Dish", "Category", "Price", "Status", ""]}
            rows={list.map((i) => [
              <b>{i.name}</b>,
              name(i.category_id)?.name,
              money(i.price),
              <Tag
                value={
                  i.is_available && name(i.category_id)?.is_active
                    ? "available"
                    : "inactive"
                }
              />,
              <Button
                size="sm"
                variant="outline"
                onClick={() => show({ type: "item", obj: i })}
              >
                <Pencil />
                Edit
              </Button>,
            ])}
          />
        ) : (
          <Grid
            cols={["Category", "Items", "Status", ""]}
            rows={cats.data
              .filter((c) => match(c.name))
              .map((c) => [
                <b>{c.name}</b>,
                items.data.filter((i) => i.category_id === c.id).length,
                <Tag value={c.is_active ? "active" : "inactive"} />,
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => show({ type: "category", obj: c })}
                >
                  <Pencil />
                  Edit
                </Button>,
              ])}
          />
        )}
      </section>
      {edit && (
        <Editor edit={edit} cats={cats.data} close={() => show(undefined)} />
      )}
    </>
  );
}
export function TablesPage() {
  const [edit, show] = useState<Edit>(),
    [tab, set] = useState("all");
  const tables = useApi<Table[]>("/tables");
  if (!tables.data) return <Waiting q={tables} />;
  const list = tables.data.filter(
    (t) => tab === "all" || tab === (t.is_active ? t.status : "inactive"),
  );
  return (
    <>
      <Header
        title="Tables"
        hint="Start a dine-in order or reopen an occupied table."
      >
        <Button onClick={() => show({ type: "table" })}>
          <Plus />
          Add table
        </Button>
      </Header>
      <Tabs
        items={["all", "available", "occupied", "reserved", "inactive"]}
        value={tab}
        set={set}
      />
      <div className="tableGrid">
        {list.map((t) => (
          <section key={t.id} className="card pad stack">
            <div className="between">
              <Tag value={t.is_active ? t.status : "inactive"} />
              <span className="row subtle">
                <Users size={16} />
                {t.capacity} seats
              </span>
            </div>
            <div className="tableName">
              <Armchair size={32} />
              {t.table_number}
            </div>
            <div className="row">
              {t.active_order_id ? (
                <Button asChild className="grow">
                  <Link to={"/orders/" + t.active_order_id}>Open order</Link>
                </Button>
              ) : (
                <>
                  {t.status === "available" && t.is_active && (
                    <Button className="grow" variant="outline" asChild>
                      <Link to={"/pos?table=" + t.id}>New order</Link>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    aria-label={"Edit " + t.table_number}
                    onClick={() => show({ type: "table", obj: t })}
                  >
                    <Pencil />
                    {(!t.is_active || t.status !== "available") && " Edit"}
                  </Button>
                </>
              )}
            </div>
          </section>
        ))}
      </div>
      {!list.length && <Empty>No tables in this view.</Empty>}
      {edit && <Editor edit={edit} close={() => show(undefined)} />}
    </>
  );
}
export function SettingsPage() {
  const s = useApi<Settings>("/settings");
  const action = useAction();
  if (!s.data) return <Waiting q={s} />;
  return (
    <>
      <Header
        title="Settings"
        hint="Update the restaurant details printed on receipts."
      />
      <section className="card pad max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            action.mutate(async () => {
              await send("/settings", data, "put");
              toast.success("Settings saved");
            });
          }}
        >
          <label>
            Restaurant name
            <input
              required
              maxLength={150}
              name="restaurant_name"
              defaultValue={s.data.restaurant_name}
            />
          </label>
          <label>
            Address
            <textarea
              name="address"
              maxLength={500}
              defaultValue={s.data.address || ""}
            />
          </label>
          <label>
            Phone
            <input
              type="tel"
              name="phone"
              maxLength={20}
              defaultValue={s.data.phone || ""}
            />
          </label>
          <div className="duo">
            <label>
              Tax rate (%)
              <input
                required
                type="number"
                min="0"
                max="100"
                step=".01"
                name="tax_rate"
                defaultValue={s.data.tax_rate}
              />
            </label>
            <label>
              Currency
              <input disabled value="INR (₹)" />
            </label>
          </div>
          <p>
            Tax applies after discounts. A new rate applies to future invoices.
          </p>
          <div>
            <Button disabled={action.isPending}>
              <Check />
              {action.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
