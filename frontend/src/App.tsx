import { lazy, Suspense, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBasket,
  ClipboardList,
  Armchair,
  BookOpen,
  ReceiptText,
  ChartColumn,
  Settings as Cog,
  LogOut,
  PanelLeft,
  RefreshCw,
  History,
  Wallet,
  LoaderCircle,
  X,
} from "lucide-react";
import { useIsFetching } from "@tanstack/react-query";
import { toast } from "sonner";
import { cache, clearAuth, useApi } from "./api/client";
import type { Settings } from "./api/types";
import { Button } from "./components/common";
const MenuPage = lazy(() =>
  import("./features/Manage").then((m) => ({ default: m.MenuPage })),
);
const TablesPage = lazy(() =>
  import("./features/Manage").then((m) => ({ default: m.TablesPage })),
);
const SettingsPage = lazy(() =>
  import("./features/Manage").then((m) => ({ default: m.SettingsPage })),
);
import { Orders, OrderView, InvoiceView, HistoryPage } from "./features/Orders";
const Pos = lazy(() => import("./features/Pos"));
const Insights = lazy(() => import("./features/Insights"));

import { Brand } from "./components/Brand";
const Login = lazy(() => import("./features/Login"));
const groups = [
  {
    name: "Workspace",
    items: [
      ["dashboard", "Dashboard", LayoutDashboard],
      ["pos", "Point of sale", ShoppingBasket],
      ["orders", "Orders", ClipboardList],
      ["tables", "Tables", Armchair],
      ["menu", "Menu", BookOpen],
    ],
  },
  {
    name: "Finance",
    items: [
      ["invoices", "Invoices", ReceiptText],
      ["payments", "Payments", Wallet],
      ["reports", "Sales reports", ChartColumn],
    ],
  },
  {
    name: "Manage",
    items: [
      ["activity", "Activity", History],
      ["settings", "Settings", Cog],
    ],
  },
] as const;
function Shell({ email, exit }: { email: string; exit: () => void }) {
  const [open, set] = useState(false),
    loc = useLocation();
  const settings = useApi<Settings>("/settings");
  const loading = useIsFetching();
  useEffect(() => {
    set(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  return (
    <div className="workspace">
      {open && (
        <button
          aria-label="Close navigation"
          onClick={() => set(false)}
          className="shade"
        />
      )}
      <aside className={open ? "shown" : ""}>
        <div className="between">
          <Link to="/dashboard">
            <Brand />
          </Link>
          <button
            aria-label="Close menu"
            className="mobile"
            onClick={() => set(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {groups.map((g) => (
            <div key={g.name}>
              <small>{g.name}</small>
              {g.items.map(([path, label, Icon]) => (
                <NavLink key={path} to={"/" + path} onClick={() => set(false)}>
                  <Icon />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="account row">
          <div className="avatar">{email[0].toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <b>Demo admin</b>
            <p className="truncate" title={email}>
              {email}
            </p>
          </div>
          <button title="Sign out" aria-label="Sign out" onClick={exit}>
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="desk">
        <div className="topbar between">
          <div className="row min-w-0">
            <button
              className="mobile"
              aria-label="Open menu"
              onClick={() => set(true)}
            >
              <PanelLeft />
            </button>
            <span className="truncate font-semibold">
              {settings.data?.restaurant_name || "Restaurant workspace"}
            </span>
          </div>
          <div className="row shrink-0">
            <span className="demo">Demo</span>
            <Button
              size="icon"
              variant="ghost"
              title="Refresh data"
              aria-label="Refresh data"
              onClick={() => cache.invalidateQueries()}
            >
              <RefreshCw className={loading ? "spin" : ""} />
            </Button>
          </div>
        </div>
        <main className="content">
          <Suspense fallback={<LoaderCircle className="spin" />}>
            <Routes>
              <Route path="/dashboard" element={<Insights />} />
              <Route path="/reports" element={<Insights reports />} />
              <Route path="/pos" element={<Pos key={loc.key} />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderView key={loc.key} />} />
              <Route
                path="/invoices/:id"
                element={<InvoiceView key={loc.key} />}
              />
              {(["invoices", "payments", "activity"] as const).map((path) => (
                <Route
                  key={path}
                  path={"/" + path}
                  element={<HistoryPage key={path} pageType={path} />}
                />
              ))}
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/tables" element={<TablesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate replace to="/dashboard" />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
export default function App() {
  const [email, set] = useState(""),
    go = useNavigate();
  function exit() {
    clearAuth();
    set("");
    go("/login", { replace: true });
  }
  useEffect(() => {
    function expired() {
      exit();
      toast.error("Please sign in again.");
    }
    window.addEventListener("expired", expired);
    return () => window.removeEventListener("expired", expired);
  });
  return email ? (
    <Shell email={email} exit={exit} />
  ) : (
    <Suspense fallback={<div className="empty">Loading…</div>}>
      <Login
        done={(s) => {
          set(s);
          go("/dashboard", { replace: true });
        }}
      />
    </Suspense>
  );
}
