/** Desktop admin sidebar collapse preference. Shared by the blocking layout script and the client layout. */
export const ADMIN_SIDEBAR_COLLAPSED_KEY = "tsplits-admin-sidebar-collapsed";

export const ADMIN_SIDEBAR_COLLAPSED_ATTR = "data-admin-sidebar";

export const ADMIN_SIDEBAR_COLLAPSED_VALUE = "collapsed";

/** Inline script: apply the saved collapsed rail before first paint. */
export const ADMIN_SIDEBAR_BOOT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(ADMIN_SIDEBAR_COLLAPSED_KEY)})==="1"){document.documentElement.setAttribute(${JSON.stringify(ADMIN_SIDEBAR_COLLAPSED_ATTR)},${JSON.stringify(ADMIN_SIDEBAR_COLLAPSED_VALUE)});}}catch(e){}})();`;

const listeners = new Set<() => void>();

export function readAdminSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(ADMIN_SIDEBAR_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function subscribeAdminSidebarCollapsed(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === ADMIN_SIDEBAR_COLLAPSED_KEY || event.key === null) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeAdminSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(ADMIN_SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (typeof document !== "undefined") {
    if (collapsed) {
      document.documentElement.setAttribute(ADMIN_SIDEBAR_COLLAPSED_ATTR, ADMIN_SIDEBAR_COLLAPSED_VALUE);
    } else {
      document.documentElement.removeAttribute(ADMIN_SIDEBAR_COLLAPSED_ATTR);
    }
  }
  listeners.forEach((listener) => listener());
}
