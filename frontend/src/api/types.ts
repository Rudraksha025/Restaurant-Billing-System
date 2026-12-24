export type Entity = { id: number };
export type Category = Entity & {
  name: string;
  description: string | null;
  is_active: boolean;
};
export type Item = Entity & {
  name: string;
  price: string;
  category_id: number;
  description: string | null;
  is_available: boolean;
};
export type Table = Entity & {
  table_number: string;
  is_active: boolean;
  capacity: number;
  status: string;
  active_order_id: number | null;
};
export type Line = {
  menu_item_id: number;
  item_name: string;
  unit_price: string;
  quantity: number;
  special_instructions?: string | null;
  line_total?: string;
};
export type Order = Entity & {
  order_number: string;
  order_type: "dine_in" | "takeaway";
  status: string;
  created_at: string;
  table_id: number | null;
  notes?: string;
  invoice_id?: number;
  invoice_status?: string;
};
export type Amounts = {
  subtotal: string;
  discount_amount: string;
  grand_total: string;
  tax_amount: string;
  tax_rate: string;
};
export type Invoice = Entity &
  Amounts & {
    order_id: number;
    invoice_number: string;
    issued_at: string;
    status: string;
  };
export type Detail = Order & {
  items: Line[];
  subtotal: string;
  invoice: Invoice | null;
};
export type Bill = Invoice & {
  order: Order;
  items: Line[];
  payments: Payment[];
  restaurant: Settings;
};
export type Payment = Entity & {
  paid_at: string;
  invoice_id: number;
  payment_method: string;
  amount: string;
  reference_number?: string;
  status: string;
};
export type EventRow = Entity & {
  created_at: string;
  entity_type: string;
  entity_id: number;
  action: string;
};
export type Settings = Entity & {
  restaurant_name: string;
  phone: string | null;
  address: string | null;
  tax_rate: string;
  currency: string;
};
export type Day = { date: string; revenue: string };
export type Sales = {
  start: string;
  end: string;
  revenue: string;
  average_bill: string;
  paid_orders: number;
  discounts: string;
  tax: string;
  top_items: { name: string; quantity: number }[];
  daily: Day[];
  by_method: Record<string, string>;
};
export type Dashboard = {
  today: Sales;
  last_seven_days: Day[];
  tables: Record<string, number>;
  open_orders: number;
  unpaid_invoices: number;
  recent_orders: Order[];
};
