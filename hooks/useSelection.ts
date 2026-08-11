"use client";

import { useCallback, useMemo, useState } from "react";

export function useSelection() {
  const [ids, setIds] = useState<Set<string>>(new Set());

  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const set = useCallback((next: string[]) => {
    setIds(new Set(next));
  }, []);

  const clear = useCallback(() => setIds(new Set()), []);

  const removeMany = useCallback((remove: string[]) => {
    if (remove.length === 0) return;
    setIds((prev) => {
      const next = new Set(prev);
      for (const id of remove) next.delete(id);
      return next;
    });
  }, []);

  const has = useCallback((id: string) => ids.has(id), [ids]);

  const count = useMemo(() => ids.size, [ids]);

  return { ids, count, has, toggle, set, clear, removeMany };
}