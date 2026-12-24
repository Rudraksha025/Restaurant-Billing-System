import axios from "axios";
import { QueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

const baseURL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");
const http = axios.create({ baseURL, timeout: 40000 });
export const cache = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 20000, refetchOnWindowFocus: false, retry: false },
    mutations: { retry: false },
  },
});
export function clearAuth() {
  delete http.defaults.headers.common.Authorization;
  cache.clear();
}
export async function login(email: string, password: string) {
  const url = new URL(baseURL, location.origin);
  if (
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    throw new Error("Use HTTPS for the deployed API.");
  if (!/^[\x00-\x7F]+$/.test(email + password))
    throw new Error("Use ASCII demo credentials for HTTP Basic.");
  const { data } = await http.post("/auth/login", { email, password });
  if (!data.success) throw new Error("Sign-in failed.");
  http.defaults.headers.common.Authorization =
    "Basic " + btoa(email + ":" + password);
  return data.email as string;
}
http.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== "/auth/login")
      window.dispatchEvent(new Event("expired"));
    const d = error.response?.data?.detail;
    const message = Array.isArray(d)
      ? d.map((e) => e.loc.slice(1).join(".") + " " + e.msg).join(", ")
      : typeof d === "string"
        ? d
        : !error.response
          ? "Cannot reach the API. Check the server and refresh before retrying."
          : "Request failed. Refresh to check the latest status.";
    throw new Error(message);
  },
);
export function useApi<T>(path: string, enabled = true) {
  return useQuery<T>({
    queryKey: [path],
    enabled,
    queryFn: async ({ signal }) => {
      const response = await http.get<T>(path, { signal });
      if (typeof response.data === "string")
        throw new Error("Expected JSON. Check VITE_API_BASE_URL.");
      return response.data;
    },
  });
}
export async function send<T>(path: string, body?: unknown, method = "post") {
  return (await http.request<T>({ method, url: path, data: body })).data;
}
export function useAction() {
  return useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSettled: () => {
      void cache.invalidateQueries();
    },
    onError: (e) => toast.error(e.message),
  });
}
export async function printBill(id: number) {
  const win = window.open("", "_blank");
  if (!win) {
    toast.error("Allow pop-ups to print the receipt.");
    return;
  }
  win.opener = null;
  try {
    const { data } = await http.get<string>("/invoices/" + id + "/receipt", {
      responseType: "text",
    });
    const doc = new DOMParser().parseFromString(data, "text/html");
    if (!doc.querySelector("table")) throw new Error("Receipt unavailable");
    const page = win.document;
    page.title = "Receipt " + id;
    const style = page.createElement("style");
    style.textContent = doc.querySelector("style")?.textContent || "";
    page.head.append(style);
    const copy = (node: Node, parent: Node) => {
      if (node.nodeType === 3)
        parent.appendChild(page.createTextNode(node.textContent || ""));
      if (
        node instanceof Element &&
        /^(SMALL|H1|P|BR|TABLE|THEAD|TBODY|TFOOT|TR|TH|TD)$/.test(node.tagName)
      ) {
        const el = page.createElement(node.localName);
        if (node.hasAttribute("colspan")) el.setAttribute("colspan", "3");
        parent.appendChild(el);
        node.childNodes.forEach((child) => copy(child, el));
      }
    };
    doc.body.childNodes.forEach((child) => copy(child, page.body));
    win.focus();
    win.print();
  } catch (e) {
    win.close();
    toast.error((e as Error).message);
  }
}
