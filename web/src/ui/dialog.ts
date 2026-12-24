import { type RefObject, useEffect } from "react";

/** A page over everything else: it has the focus, what is behind it is out of reach, and closing gives the focus back. */
export function useDialog(page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    const before = document.activeElement;
    const behind = [...(el.parentElement?.children ?? [])].filter(
      (o): o is HTMLElement => o instanceof HTMLElement && o !== el && !o.inert,
    );
    for (const o of behind) o.inert = true;
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    return () => {
      for (const o of behind) o.inert = false;
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, [page]);
}
