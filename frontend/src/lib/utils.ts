import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...v: ClassValue[]) => twMerge(clsx(v));
const fmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
export const money = (v: string | number) =>
  fmt.format(Number(v)).replace(/\.00$/, "");
export const human = (v: string) =>
  v.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase());
export const when = (v: string) =>
  new Date(v).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
export const day = (back = 0) =>
  new Date(Date.now() + 19800000 - back * 86400000).toISOString().slice(0, 10);
export const pretty = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
