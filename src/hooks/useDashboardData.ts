import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kategorien, Produkte, Einkaeufe, Verbrauch, Budget } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [produkte, setProdukte] = useState<Produkte[]>([]);
  const [einkaeufe, setEinkaeufe] = useState<Einkaeufe[]>([]);
  const [verbrauch, setVerbrauch] = useState<Verbrauch[]>([]);
  const [budget, setBudget] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kategorienData, produkteData, einkaeufeData, verbrauchData, budgetData] = await Promise.all([
        LivingAppsService.getKategorien(),
        LivingAppsService.getProdukte(),
        LivingAppsService.getEinkaeufe(),
        LivingAppsService.getVerbrauch(),
        LivingAppsService.getBudget(),
      ]);
      setKategorien(kategorienData);
      setProdukte(produkteData);
      setEinkaeufe(einkaeufeData);
      setVerbrauch(verbrauchData);
      setBudget(budgetData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kategorienData, produkteData, einkaeufeData, verbrauchData, budgetData] = await Promise.all([
          LivingAppsService.getKategorien(),
          LivingAppsService.getProdukte(),
          LivingAppsService.getEinkaeufe(),
          LivingAppsService.getVerbrauch(),
          LivingAppsService.getBudget(),
        ]);
        setKategorien(kategorienData);
        setProdukte(produkteData);
        setEinkaeufe(einkaeufeData);
        setVerbrauch(verbrauchData);
        setBudget(budgetData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  const produkteMap = useMemo(() => {
    const m = new Map<string, Produkte>();
    produkte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [produkte]);

  return { kategorien, setKategorien, produkte, setProdukte, einkaeufe, setEinkaeufe, verbrauch, setVerbrauch, budget, setBudget, loading, error, fetchAll, kategorienMap, produkteMap };
}