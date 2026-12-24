import * as Dialog from "@radix-ui/react-dialog";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LoaderCircle,
  RefreshCw,
  Search,
  ArrowLeft,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { human } from "@/lib/utils";
export { Button };
export function Modal({
  title,
  close,
  children,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v && !busy) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content aria-describedby={undefined} className="modal">
          <div className="between">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button
                disabled={busy}
                variant="ghost"
                size="icon"
                aria-label="Close"
              >
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Header({
  title,
  hint,
  children,
  back,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
  back?: string;
}) {
  return (
    <header className="between wrap">
      <div>
        {back && (
          <Link to={back} className="back">
            <ArrowLeft size={15} /> Back
          </Link>
        )}
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
      </div>
      <div className="row wrap">{children}</div>
    </header>
  );
}
type Q = { error: Error | null; refetch: () => unknown };
export function Waiting({ q }: { q: Q }) {
  return (
    <div className="empty" role="status">
      {q.error ? (
        <>
          <p>{q.error.message}</p>
          <Button variant="outline" onClick={() => q.refetch()}>
            <RefreshCw /> Retry
          </Button>
        </>
      ) : (
        <>
          <LoaderCircle className="spin" />
          Loading…
        </>
      )}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      {children}
    </div>
  );
}
export function Tag({ value }: { value: string }) {
  return <span className={"tag " + value}>{human(value)}</span>;
}
export function SearchBox({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
      />
    </div>
  );
}
export function Grid({
  cols,
  rows,
  empty = "No records yet.",
}: {
  cols: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Empty>{empty}</Empty>}
    </div>
  );
}
export function Pager({
  page,
  next,
  set,
}: {
  page: number;
  next: boolean;
  set: (p: number) => void;
}) {
  return (
    <div className="row pager">
      <Button
        size="icon"
        variant="outline"
        aria-label="Previous page"
        disabled={!page}
        onClick={() => set(page - 1)}
      >
        <ChevronLeft />
      </Button>
      Page {page + 1}
      <Button
        size="icon"
        variant="outline"
        aria-label="Next page"
        disabled={!next}
        onClick={() => set(page + 1)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
export function Tabs({
  items,
  value,
  set,
}: {
  items: string[];
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map((t) => (
        <button
          key={t}
          aria-pressed={value === t}
          type="button"
          onClick={() => set(t)}
        >
          {human(t)}
        </button>
      ))}
    </div>
  );
}
export function Confirm({
  title,
  text,
  close,
  confirm,
  busy,
}: {
  title: string;
  text: string;
  close: () => void;
  confirm: () => void;
  busy: boolean;
}) {
  return (
    <Modal title={title} close={close} busy={busy}>
      <p>{text}</p>
      <div className="end">
        <Button variant="outline" onClick={close} disabled={busy}>
          Go back
        </Button>
        <Button onClick={confirm} disabled={busy}>
          {busy ? "Working…" : "Confirm"}
        </Button>
      </div>
    </Modal>
  );
}
