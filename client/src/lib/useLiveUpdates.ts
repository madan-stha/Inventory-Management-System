import { useEffect } from "react";
import { useAppDispatch } from "@/app/redux";
import { api, tabId } from "@/state/api";

const CONNECT_MS = 10_000;
const POLL_MS = 15_000;
// Changes that arrive together cause one refresh.
const GATHER_MS = 200;

/** Everything other people can change. Only what's on screen is fetched. */
const liveTags = [
  "DashboardMetrics",
  "Products",
  "Product",
  "Movements",
  "Categories",
  "Suppliers",
  "PurchaseOrders",
  "Expenses",
] as const;

/**
 * Refresh the page when someone else changes something. Listens to the API's
 * events; where they don't get through, asks every few seconds instead.
 * Hidden tabs do neither, and catch up when they're shown again.
 */
export const useLiveUpdates = (isSignedIn: boolean) => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!isSignedIn) return;
    let source: EventSource | undefined;
    let connecting: ReturnType<typeof setTimeout> | undefined;
    let gathering: ReturnType<typeof setTimeout> | undefined;
    let polling: ReturnType<typeof setInterval> | undefined;

    const refresh = () => {
      dispatch(api.util.invalidateTags([...liveTags]));
    };
    const stopPolling = () => {
      clearTimeout(connecting);
      clearInterval(polling);
      connecting = polling = undefined;
    };
    const startPolling = () => {
      polling ??= setInterval(() => {
        refresh();
        if (source?.readyState === EventSource.CLOSED) connect();
      }, POLL_MS);
    };
    const connect = () => {
      source?.close();
      source = new EventSource(`/api/live?tab=${tabId}`);
      connecting ??= setTimeout(startPolling, CONNECT_MS);
      source.addEventListener("ready", stopPolling);
      source.addEventListener("change", () => {
        gathering ??= setTimeout(() => {
          gathering = undefined;
          refresh();
        }, GATHER_MS);
      });
      // The browser reconnects by itself, unless the server refused.
      source.addEventListener("error", () => {
        connecting ??= setTimeout(startPolling, CONNECT_MS);
      });
    };
    const disconnect = () => {
      source?.close();
      stopPolling();
      clearTimeout(gathering);
      gathering = undefined;
    };
    const handleVisibility = () => {
      if (document.hidden) return disconnect();
      refresh();
      connect();
    };

    if (!document.hidden) connect();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      disconnect();
    };
  }, [isSignedIn, dispatch]);
};
