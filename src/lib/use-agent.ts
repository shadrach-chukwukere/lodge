import { useCallback, useEffect, useState } from "react";
import { getAgent, type AgentProfile } from "./agents";

export function useAgent(id: string) {
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    getAgent(id).then(setAgent).catch(() => setError(true));
  }, [id]);

  useEffect(load, [load]);

  return { agent, error, retry: load };
}
