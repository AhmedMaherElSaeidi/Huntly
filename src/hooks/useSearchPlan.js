import { useMemo } from "react";
import { useAppStore } from "../store/useAppStore";
import { effectivePositions } from "../lib/positions";
import { buildSearchPlan, planStats } from "../lib/searchPlan";

export function useSearchPlan() {
  const search = useAppStore((s) => s.search), cv = useAppStore((s) => s.cv);
  return useMemo(() => {
    const positions = effectivePositions(search, cv?.text);
    const groups = buildSearchPlan(search, positions);
    return { positions, groups, ...planStats(groups) };
  }, [search, cv]);
}
