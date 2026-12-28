export const KOMEKDESK_OPEN_EVENT = "komekdesk:open";

export function openKomekdeskWidget(): void {
  window.dispatchEvent(new Event(KOMEKDESK_OPEN_EVENT));
}
