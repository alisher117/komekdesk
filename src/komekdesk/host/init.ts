import { initPool, setNotifier } from "../core";
import { komekdeskNotifier } from "./notifier-adapter";

const url = process.env.KOMEKDESK_DATABASE_URL ?? process.env.DATABASE_URL;

const flags = globalThis as { __komekdeskWarned?: boolean };

if (url) {
  initPool(url);
} else if (!flags.__komekdeskWarned) {
  console.warn(
    "[komekdesk] No database URL found. Set KOMEKDESK_DATABASE_URL (or DATABASE_URL).",
  );
}

setNotifier(komekdeskNotifier);

export const KOMEKDESK_DB_URL = url ?? "";
