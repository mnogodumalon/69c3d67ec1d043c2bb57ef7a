import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichProdukte, enrichEinkaeufe, enrichVerbrauch, enrichBudget } from '@/lib/enrich';
import type { EnrichedEinkaeufe, EnrichedVerbrauch } from '@/types/enriched';
import type { Einkaeufe, Verbrauch, Budget } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { IconAlertCircle, IconPlus, IconPencil, IconTrash, IconShoppingCart, IconFlame, IconChartBar, IconPackage, IconCalendar, IconTrendingUp, IconTrendingDown } from '@tabler/icons-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EinkaeufeDialog } from '@/components/dialogs/EinkaeufeDialog';
import { VerbrauchDialog } from '@/components/dialogs/VerbrauchDialog';
import { BudgetDialog } from '@/components/dialogs/BudgetDialog';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// --- Month helpers ---
function getMonthKey(dateStr: string | undefined): string {
  if (!dateStr) return '';
  return dateStr.slice(0, 7); // YYYY-MM
}
function formatMonthLabel(key: string): string {
  if (!key) return '';
  const [year, month] = key.split('-');
  const d = new Date(Number(year), Number(month) - 1, 1);
  return d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
}
function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function DashboardOverview() {
  const {
    kategorien, produkte, einkaeufe, verbrauch, budget,
    kategorienMap, produkteMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedProdukte = enrichProdukte(produkte, { kategorienMap });
  const enrichedEinkaeufe = enrichEinkaeufe(einkaeufe, { produkteMap });
  const enrichedVerbrauch = enrichVerbrauch(verbrauch, { produkteMap });
  const enrichedBudget = enrichBudget(budget, { kategorienMap });

  // All hooks before early returns!
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey());
  const [activeTab, setActiveTab] = useState<'einkaeufe' | 'verbrauch'>('einkaeufe');

  // Dialogs
  const [einkaufDialog, setEinkaufDialog] = useState<{ open: boolean; record?: EnrichedEinkaeufe }>({ open: false });
  const [verbrauchDialog, setVerbrauchDialog] = useState<{ open: boolean; record?: EnrichedVerbrauch }>({ open: false });
  const [budgetDialog, setBudgetDialog] = useState<{ open: boolean; record?: Budget }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'einkauf' | 'verbrauch'; id: string } | null>(null);

  // All available months from data
  const availableMonths = useMemo(() => {
    const keys = new Set<string>();
    einkaeufe.forEach(e => { const k = getMonthKey(e.fields.einkauf_datum); if (k) keys.add(k); });
    verbrauch.forEach(v => { const k = getMonthKey(v.fields.verbrauch_datum); if (k) keys.add(k); });
    budget.forEach(b => { const k = getMonthKey(b.fields.budget_monat); if (k) keys.add(k); });
    keys.add(currentMonthKey());
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [einkaeufe, verbrauch, budget]);

  // Filter to selected month
  const monthEinkaeufe = useMemo(() =>
    enrichedEinkaeufe.filter(e => getMonthKey(e.fields.einkauf_datum) === selectedMonth),
    [enrichedEinkaeufe, selectedMonth]
  );
  const monthVerbrauch = useMemo(() =>
    enrichedVerbrauch.filter(v => getMonthKey(v.fields.verbrauch_datum) === selectedMonth),
    [enrichedVerbrauch, selectedMonth]
  );
  const monthBudget = useMemo(() =>
    enrichedBudget.filter(b => getMonthKey(b.fields.budget_monat) === selectedMonth),
    [enrichedBudget, selectedMonth]
  );

  // KPIs
  const totalSpent = useMemo(() =>
    monthEinkaeufe.reduce((sum, e) => sum + (e.fields.einkauf_gesamtpreis ?? (e.fields.einkauf_menge ?? 0) * (e.fields.einkauf_preis_einheit ?? 0)), 0),
    [monthEinkaeufe]
  );
  const totalBudget = useMemo(() =>
    monthBudget.reduce((sum, b) => sum + (b.fields.budget_betrag ?? 0), 0),
    [monthBudget]
  );
  const totalVerbrauch = useMemo(() =>
    monthVerbrauch.reduce((sum, v) => sum + (v.fields.verbrauch_menge ?? 0), 0),
    [monthVerbrauch]
  );

  // Category budget vs spend chart
  const categoryChartData = useMemo(() => {
    // Build spend per kategorie (via einkauf_produkt -> produkt -> kategorie)
    const spendPerKat: Record<string, number> = {};
    monthEinkaeufe.forEach(e => {
      const prod = enrichedProdukte.find(p => {
        // match by produkt_name
        return p.fields.produkt_name === e.einkauf_produktName;
      });
      const katName = prod?.produkt_kategorieName ?? 'Sonstige';
      spendPerKat[katName] = (spendPerKat[katName] ?? 0) + (e.fields.einkauf_gesamtpreis ?? (e.fields.einkauf_menge ?? 0) * (e.fields.einkauf_preis_einheit ?? 0));
    });

    // Budget per category
    const budgetPerKat: Record<string, number> = {};
    monthBudget.forEach(b => {
      const katName = b.budget_kategorieName ?? 'Sonstige';
      budgetPerKat[katName] = (budgetPerKat[katName] ?? 0) + (b.fields.budget_betrag ?? 0);
    });

    // Merge
    const allKats = new Set([...Object.keys(spendPerKat), ...Object.keys(budgetPerKat)]);
    return Array.from(allKats).map(name => ({
      name: name.length > 14 ? name.slice(0, 12) + '…' : name,
      fullName: name,
      ausgaben: Math.round((spendPerKat[name] ?? 0) * 100) / 100,
      budget: Math.round((budgetPerKat[name] ?? 0) * 100) / 100,
    })).sort((a, b) => b.ausgaben - a.ausgaben);
  }, [monthEinkaeufe, monthBudget, enrichedProdukte]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const budgetDiff = totalBudget - totalSpent;
  const budgetPct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;
  const overBudget = totalBudget > 0 && totalSpent > totalBudget;

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'einkauf') {
      await LivingAppsService.deleteEinkaeufeEntry(deleteTarget.id);
    } else {
      await LivingAppsService.deleteVerbrauchEntry(deleteTarget.id);
    }
    setDeleteTarget(null);
    fetchAll();
  }

  return (
    <div className="space-y-6">
      {/* Month selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconCalendar size={18} className="text-primary shrink-0" />
          <h2 className="text-lg font-semibold text-foreground">Monatliche Übersicht</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="text-sm border border-border rounded-lg px-3 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {availableMonths.map(m => (
              <option key={m} value={m}>{formatMonthLabel(m)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-card rounded-2xl p-4 border border-border overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <IconShoppingCart size={16} className="text-primary shrink-0" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Ausgaben</span>
          </div>
          <div className="text-2xl font-bold text-foreground truncate">{formatCurrency(totalSpent)}</div>
          <div className="text-xs text-muted-foreground mt-1">{monthEinkaeufe.length} Einkäufe</div>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <IconChartBar size={16} className="text-primary shrink-0" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Budget</span>
          </div>
          <div className="text-2xl font-bold text-foreground truncate">{formatCurrency(totalBudget)}</div>
          <div className="text-xs text-muted-foreground mt-1">{monthBudget.length} Kategorien</div>
        </div>
        <div className={`bg-card rounded-2xl p-4 border overflow-hidden ${overBudget ? 'border-destructive/40' : 'border-border'}`}>
          <div className="flex items-center gap-2 mb-1">
            {overBudget
              ? <IconTrendingUp size={16} className="text-destructive shrink-0" />
              : <IconTrendingDown size={16} className="text-green-600 shrink-0" />
            }
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Differenz</span>
          </div>
          <div className={`text-2xl font-bold truncate ${overBudget ? 'text-destructive' : 'text-green-600'}`}>
            {totalBudget > 0 ? (overBudget ? '-' : '+') + formatCurrency(Math.abs(budgetDiff)) : '—'}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {totalBudget > 0 ? `${Math.round(budgetPct)}% genutzt` : 'Kein Budget'}
          </div>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <IconFlame size={16} className="text-orange-500 shrink-0" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Verbrauch</span>
          </div>
          <div className="text-2xl font-bold text-foreground truncate">{totalVerbrauch % 1 === 0 ? totalVerbrauch : totalVerbrauch.toFixed(1)}</div>
          <div className="text-xs text-muted-foreground mt-1">{monthVerbrauch.length} Einträge</div>
        </div>
      </div>

      {/* Budget progress bar */}
      {totalBudget > 0 && (
        <div className="bg-card rounded-2xl p-4 border border-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-foreground">Budget-Auslastung {formatMonthLabel(selectedMonth)}</span>
            <span className={`text-sm font-semibold ${overBudget ? 'text-destructive' : 'text-green-600'}`}>
              {Math.round(budgetPct)}%
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${overBudget ? 'bg-destructive' : budgetPct > 80 ? 'bg-amber-500' : 'bg-primary'}`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>{formatCurrency(totalSpent)} ausgegeben</span>
            <span>{formatCurrency(totalBudget)} geplant</span>
          </div>
        </div>
      )}

      {/* Category chart */}
      {categoryChartData.length > 0 && (
        <div className="bg-card rounded-2xl p-4 border border-border">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-foreground">Ausgaben vs. Budget nach Kategorie</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBudgetDialog({ open: true })}
              className="gap-1.5"
            >
              <IconPlus size={14} className="shrink-0" />
              <span className="hidden sm:inline">Budget</span>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryChartData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }} barGap={4}>
                <XAxis dataKey="name" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} tickFormatter={v => `${v}€`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                  formatter={(val: number, name: string) => [formatCurrency(val), name === 'ausgaben' ? 'Ausgaben' : 'Budget']}
                  labelFormatter={(_: unknown, payload: { payload?: { fullName?: string } }[]) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Bar dataKey="budget" name="Budget" radius={[4, 4, 0, 0]} fill="var(--muted)" />
                <Bar dataKey="ausgaben" name="Ausgaben" radius={[4, 4, 0, 0]}>
                  {categoryChartData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={entry.ausgaben > entry.budget && entry.budget > 0 ? 'var(--destructive)' : 'var(--primary)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tab: Einkäufe / Verbrauch */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        {/* Tab header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-0 gap-2 flex-wrap">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('einkaeufe')}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${activeTab === 'einkaeufe' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            >
              Einkäufe ({monthEinkaeufe.length})
            </button>
            <button
              onClick={() => setActiveTab('verbrauch')}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${activeTab === 'verbrauch' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            >
              Verbrauch ({monthVerbrauch.length})
            </button>
          </div>
          <div>
            {activeTab === 'einkaeufe' ? (
              <Button size="sm" onClick={() => setEinkaufDialog({ open: true })} className="gap-1.5">
                <IconPlus size={14} className="shrink-0" />
                <span className="hidden sm:inline">Einkauf</span>
              </Button>
            ) : (
              <Button size="sm" onClick={() => setVerbrauchDialog({ open: true })} className="gap-1.5">
                <IconPlus size={14} className="shrink-0" />
                <span className="hidden sm:inline">Verbrauch</span>
              </Button>
            )}
          </div>
        </div>

        {/* Einkaeufe list */}
        {activeTab === 'einkaeufe' && (
          <div className="mt-3">
            {monthEinkaeufe.length === 0 ? (
              <EmptyState icon={<IconShoppingCart size={40} stroke={1.5} />} label="Keine Einkäufe in diesem Monat" action={<Button size="sm" onClick={() => setEinkaufDialog({ open: true })}><IconPlus size={14} className="mr-1.5" />Einkauf hinzufügen</Button>} />
            ) : (
              <div className="divide-y divide-border">
                {[...monthEinkaeufe].sort((a, b) => (b.fields.einkauf_datum ?? '').localeCompare(a.fields.einkauf_datum ?? '')).map(e => {
                  const total = e.fields.einkauf_gesamtpreis ?? (e.fields.einkauf_menge ?? 0) * (e.fields.einkauf_preis_einheit ?? 0);
                  return (
                    <div key={e.record_id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40 transition-colors">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <IconShoppingCart size={15} className="text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-foreground truncate">{e.einkauf_produktName || 'Unbekannt'}</span>
                          {e.fields.einkauf_geschaeft && (
                            <span className="text-xs text-muted-foreground truncate">{e.fields.einkauf_geschaeft}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {e.fields.einkauf_datum && (
                            <span className="text-xs text-muted-foreground">{formatDate(e.fields.einkauf_datum)}</span>
                          )}
                          {e.fields.einkauf_menge != null && (
                            <span className="text-xs text-muted-foreground">{e.fields.einkauf_menge}x</span>
                          )}
                          {e.fields.einkauf_bezahlmethode && (
                            <span className="text-xs bg-muted px-1.5 py-0.5 rounded-md">{e.fields.einkauf_bezahlmethode.label}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold text-foreground">{formatCurrency(total)}</div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => setEinkaufDialog({ open: true, record: e })}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <IconPencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ type: 'einkauf', id: e.record_id })}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Verbrauch list */}
        {activeTab === 'verbrauch' && (
          <div className="mt-3">
            {monthVerbrauch.length === 0 ? (
              <EmptyState icon={<IconFlame size={40} stroke={1.5} />} label="Kein Verbrauch in diesem Monat" action={<Button size="sm" onClick={() => setVerbrauchDialog({ open: true })}><IconPlus size={14} className="mr-1.5" />Verbrauch hinzufügen</Button>} />
            ) : (
              <div className="divide-y divide-border">
                {[...monthVerbrauch].sort((a, b) => (b.fields.verbrauch_datum ?? '').localeCompare(a.fields.verbrauch_datum ?? '')).map(v => (
                  <div key={v.record_id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
                      <IconFlame size={15} className="text-orange-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground truncate">{v.verbrauch_produktName || 'Unbekannt'}</span>
                        {v.fields.verbrauch_zweck && (
                          <span className="text-xs bg-muted px-1.5 py-0.5 rounded-md">{v.fields.verbrauch_zweck.label}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {v.fields.verbrauch_datum && (
                          <span className="text-xs text-muted-foreground">{formatDate(v.fields.verbrauch_datum)}</span>
                        )}
                        {v.fields.verbrauch_menge != null && (
                          <span className="text-xs text-muted-foreground">Menge: {v.fields.verbrauch_menge}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => setVerbrauchDialog({ open: true, record: v })}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                      >
                        <IconPencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ type: 'verbrauch', id: v.record_id })}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="h-4" />
      </div>

      {/* Produkte Bestand summary */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <IconPackage size={16} className="text-primary shrink-0" />
            <span className="text-sm font-semibold text-foreground">Produkte ({enrichedProdukte.length})</span>
          </div>
        </div>
        {enrichedProdukte.length === 0 ? (
          <EmptyState icon={<IconPackage size={40} stroke={1.5} />} label="Noch keine Produkte angelegt" />
        ) : (
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-3 px-4" style={{ minWidth: 'max-content' }}>
              {enrichedProdukte.slice(0, 12).map(p => (
                <div key={p.record_id} className="bg-muted/50 rounded-xl px-3 py-2 min-w-[120px] max-w-[160px]">
                  <div className="text-sm font-medium text-foreground truncate">{p.fields.produkt_name}</div>
                  <div className="text-xs text-muted-foreground truncate mt-0.5">{p.produkt_kategorieName || '—'}</div>
                  {p.fields.produkt_einheit && (
                    <div className="text-xs text-primary mt-1">{p.fields.produkt_einheit.label}</div>
                  )}
                </div>
              ))}
              {enrichedProdukte.length > 12 && (
                <div className="bg-muted/30 rounded-xl px-3 py-2 min-w-[80px] flex items-center justify-center">
                  <span className="text-xs text-muted-foreground">+{enrichedProdukte.length - 12} mehr</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <EinkaeufeDialog
        open={einkaufDialog.open}
        onClose={() => setEinkaufDialog({ open: false })}
        onSubmit={async (fields: Einkaeufe['fields']) => {
          if (einkaufDialog.record) {
            await LivingAppsService.updateEinkaeufeEntry(einkaufDialog.record.record_id, fields);
          } else {
            // Pre-fill month date if not set
            if (!fields.einkauf_datum) {
              fields = { ...fields, einkauf_datum: selectedMonth + '-01' };
            }
            await LivingAppsService.createEinkaeufeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={einkaufDialog.record?.fields}
        produkteList={produkte}
        enablePhotoScan={AI_PHOTO_SCAN['Einkaeufe']}
      />

      <VerbrauchDialog
        open={verbrauchDialog.open}
        onClose={() => setVerbrauchDialog({ open: false })}
        onSubmit={async (fields: Verbrauch['fields']) => {
          if (verbrauchDialog.record) {
            await LivingAppsService.updateVerbrauchEntry(verbrauchDialog.record.record_id, fields);
          } else {
            if (!fields.verbrauch_datum) {
              fields = { ...fields, verbrauch_datum: selectedMonth + '-01' };
            }
            await LivingAppsService.createVerbrauchEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={verbrauchDialog.record?.fields}
        produkteList={produkte}
        enablePhotoScan={AI_PHOTO_SCAN['Verbrauch']}
      />

      <BudgetDialog
        open={budgetDialog.open}
        onClose={() => setBudgetDialog({ open: false })}
        onSubmit={async (fields: Budget['fields']) => {
          if (budgetDialog.record) {
            await LivingAppsService.updateBudgetEntry(budgetDialog.record.record_id, fields);
          } else {
            if (!fields.budget_monat) {
              fields = { ...fields, budget_monat: selectedMonth + '-01' };
            } else if (!fields.budget_kategorie && kategorien.length > 0) {
              fields = { ...fields, budget_kategorie: createRecordUrl(APP_IDS.KATEGORIEN, kategorien[0].record_id) };
            }
            await LivingAppsService.createBudgetEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={budgetDialog.record?.fields}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Budget']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description="Möchten Sie diesen Eintrag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function EmptyState({ icon, label, action }: { icon: React.ReactNode; label: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
      {icon}
      <p className="text-sm">{label}</p>
      {action}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
