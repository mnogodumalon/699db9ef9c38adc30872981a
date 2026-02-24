import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { ArtikelEinstellen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatCurrency, displayLookup, lookupKey } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ArtikelEinstellenDialog } from '@/components/dialogs/ArtikelEinstellenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import {
  AlertCircle, Plus, Search, Package, Tag, Euro, Trash2, Pencil,
  ShoppingBag, Layers, TrendingUp, MapPin, Phone, Mail
} from 'lucide-react';

const KATEGORIE_LABELS: Record<string, string> = {
  elektronik: 'Elektronik',
  moebel: 'Möbel',
  kleidung: 'Kleidung',
  sport_freizeit: 'Sport & Freizeit',
  haushalt: 'Haushalt',
  garten: 'Garten',
  fahrzeuge: 'Fahrzeuge',
  buecher_medien: 'Bücher & Medien',
  spielzeug: 'Spielzeug',
  sonstiges: 'Sonstiges',
};

const ZUSTAND_COLORS: Record<string, string> = {
  neu: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  wie_neu: 'bg-teal-100 text-teal-800 border-teal-200',
  sehr_gut: 'bg-blue-100 text-blue-800 border-blue-200',
  gut: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  akzeptabel: 'bg-amber-100 text-amber-800 border-amber-200',
  defekt: 'bg-red-100 text-red-800 border-red-200',
};

const KATEGORIE_COLORS: Record<string, string> = {
  elektronik: 'bg-violet-50 border-violet-200',
  moebel: 'bg-amber-50 border-amber-200',
  kleidung: 'bg-pink-50 border-pink-200',
  sport_freizeit: 'bg-green-50 border-green-200',
  haushalt: 'bg-orange-50 border-orange-200',
  garten: 'bg-lime-50 border-lime-200',
  fahrzeuge: 'bg-slate-50 border-slate-200',
  buecher_medien: 'bg-cyan-50 border-cyan-200',
  spielzeug: 'bg-rose-50 border-rose-200',
  sonstiges: 'bg-gray-50 border-gray-200',
};

export default function DashboardOverview() {
  const [search, setSearch] = useState('');
  const [filterKategorie, setFilterKategorie] = useState<string>('all');
  const [filterZustand, setFilterZustand] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<ArtikelEinstellen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArtikelEinstellen | null>(null);
  const [detailRecord, setDetailRecord] = useState<ArtikelEinstellen | null>(null);

  const { artikelEinstellen, loading, error, fetchAll } = useDashboardData();

  const stats = useMemo(() => {
    const total = artikelEinstellen.length;
    const totalWert = artikelEinstellen.reduce((sum, a) => sum + (a.fields.preis ?? 0), 0);
    const kategorien = new Set(artikelEinstellen.map(a => lookupKey(a.fields.kategorie)).filter(Boolean)).size;
    const neuArtikel = artikelEinstellen.filter(a => {
      const key = lookupKey(a.fields.zustand);
      return key === 'neu' || key === 'wie_neu';
    }).length;
    return { total, totalWert, kategorien, neuArtikel };
  }, [artikelEinstellen]);

  const filtered = useMemo(() => {
    return artikelEinstellen.filter(a => {
      const katKey = lookupKey(a.fields.kategorie) ?? '';
      const zustandKey = lookupKey(a.fields.zustand) ?? '';
      const matchSearch = !search ||
        (a.fields.artikelname ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (a.fields.beschreibung ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (a.fields.ort ?? '').toLowerCase().includes(search.toLowerCase());
      const matchKat = filterKategorie === 'all' || katKey === filterKategorie;
      const matchZustand = filterZustand === 'all' || zustandKey === filterZustand;
      return matchSearch && matchKat && matchZustand;
    });
  }, [artikelEinstellen, search, filterKategorie, filterZustand]);

  const kategorienInUse = useMemo(() => {
    const keys = new Set(artikelEinstellen.map(a => lookupKey(a.fields.kategorie)).filter(Boolean) as string[]);
    return Array.from(keys);
  }, [artikelEinstellen]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteArtikelEinstellenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    if (detailRecord?.record_id === deleteTarget.record_id) setDetailRecord(null);
    fetchAll();
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Marktplatz</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{stats.total} Artikel insgesamt</p>
        </div>
        <Button
          onClick={() => { setEditRecord(null); setDialogOpen(true); }}
          className="gap-2 shrink-0"
        >
          <Plus size={16} />
          Artikel einstellen
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Artikel"
          value={String(stats.total)}
          description="Insgesamt eingestellt"
          icon={<ShoppingBag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Gesamtwert"
          value={formatCurrency(stats.totalWert)}
          description="Aller Artikel"
          icon={<Euro size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kategorien"
          value={String(stats.kategorien)}
          description="Verschiedene Bereiche"
          icon={<Layers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Neu / Wie neu"
          value={String(stats.neuArtikel)}
          description="Top-Zustand Artikel"
          icon={<TrendingUp size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Artikel suchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterKategorie('all')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors border ${
              filterKategorie === 'all'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-muted-foreground border-border hover:border-primary/50'
            }`}
          >
            Alle
          </button>
          {kategorienInUse.map(k => (
            <button
              key={k}
              onClick={() => setFilterKategorie(filterKategorie === k ? 'all' : k)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors border ${
                filterKategorie === k
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:border-primary/50'
              }`}
            >
              {KATEGORIE_LABELS[k] ?? k}
            </button>
          ))}
        </div>
        <select
          value={filterZustand}
          onChange={e => setFilterZustand(e.target.value)}
          className="px-3 py-1.5 rounded-lg text-sm border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Alle Zustände</option>
          <option value="neu">Neu</option>
          <option value="wie_neu">Wie neu</option>
          <option value="sehr_gut">Sehr gut</option>
          <option value="gut">Gut</option>
          <option value="akzeptabel">Akzeptabel</option>
          <option value="defekt">Defekt</option>
        </select>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Package size={24} className="text-muted-foreground" />
          </div>
          <div className="text-center">
            <h3 className="font-semibold text-foreground mb-1">Keine Artikel gefunden</h3>
            <p className="text-sm text-muted-foreground">
              {artikelEinstellen.length === 0
                ? 'Noch keine Artikel eingestellt. Legen Sie den ersten an!'
                : 'Keine Artikel passen zu Ihrer Suche.'}
            </p>
          </div>
          {artikelEinstellen.length === 0 && (
            <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} className="gap-2">
              <Plus size={15} />
              Ersten Artikel einstellen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(artikel => {
            const katKey = lookupKey(artikel.fields.kategorie) ?? 'sonstiges';
            const zustandKey = lookupKey(artikel.fields.zustand) ?? '';
            const cardBg = KATEGORIE_COLORS[katKey] ?? 'bg-gray-50 border-gray-200';
            const zustandColor = ZUSTAND_COLORS[zustandKey] ?? 'bg-gray-100 text-gray-700 border-gray-200';
            const isDetail = detailRecord?.record_id === artikel.record_id;

            return (
              <div
                key={artikel.record_id}
                className={`relative rounded-2xl border ${cardBg} p-4 cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 group ${isDetail ? 'ring-2 ring-primary' : ''}`}
                onClick={() => setDetailRecord(isDetail ? null : artikel)}
              >
                {/* Foto placeholder / foto */}
                {artikel.fields.fotos ? (
                  <div className="w-full h-40 rounded-xl overflow-hidden mb-3 bg-muted">
                    <img
                      src={artikel.fields.fotos}
                      alt={artikel.fields.artikelname ?? 'Artikel'}
                      className="w-full h-full object-cover"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-40 rounded-xl bg-white/60 flex items-center justify-center mb-3 border border-white/40">
                    <Package size={32} className="text-muted-foreground/40" />
                  </div>
                )}

                {/* Zustand badge */}
                {zustandKey && (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${zustandColor} mb-2`}>
                    {displayLookup(artikel.fields.zustand)}
                  </span>
                )}

                {/* Title */}
                <h3 className="font-semibold text-foreground text-sm leading-tight line-clamp-2 mb-1">
                  {artikel.fields.artikelname ?? '—'}
                </h3>

                {/* Kategorie */}
                {katKey && (
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <Tag size={11} />
                    {KATEGORIE_LABELS[katKey] ?? displayLookup(artikel.fields.kategorie)}
                  </p>
                )}

                {/* Preis */}
                <div className="mt-auto">
                  <p className="text-lg font-bold text-foreground">
                    {artikel.fields.preis != null ? formatCurrency(artikel.fields.preis) : 'Preis auf Anfrage'}
                  </p>
                </div>

                {/* Seller info — expanded detail */}
                {isDetail && (
                  <div className="mt-3 pt-3 border-t border-black/10 space-y-1.5" onClick={e => e.stopPropagation()}>
                    {artikel.fields.beschreibung && (
                      <p className="text-xs text-muted-foreground line-clamp-3">{artikel.fields.beschreibung}</p>
                    )}
                    {(artikel.fields.vorname || artikel.fields.nachname) && (
                      <p className="text-xs font-medium text-foreground">
                        {[artikel.fields.vorname, artikel.fields.nachname].filter(Boolean).join(' ')}
                      </p>
                    )}
                    {artikel.fields.email && (
                      <a href={`mailto:${artikel.fields.email}`} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                        <Mail size={11} />
                        {artikel.fields.email}
                      </a>
                    )}
                    {artikel.fields.telefon && (
                      <a href={`tel:${artikel.fields.telefon}`} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                        <Phone size={11} />
                        {artikel.fields.telefon}
                      </a>
                    )}
                    {(artikel.fields.ort || artikel.fields.plz) && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin size={11} />
                        {[artikel.fields.plz, artikel.fields.ort].filter(Boolean).join(' ')}
                      </p>
                    )}
                  </div>
                )}

                {/* Actions — visible on hover or when detail open */}
                <div
                  className={`flex gap-2 mt-3 transition-opacity ${isDetail ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                  onClick={e => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-7 text-xs gap-1"
                    onClick={() => { setEditRecord(artikel); setDialogOpen(true); }}
                  >
                    <Pencil size={11} />
                    Bearbeiten
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10 border-destructive/30"
                    onClick={() => setDeleteTarget(artikel)}
                  >
                    <Trash2 size={11} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <ArtikelEinstellenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateArtikelEinstellenEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createArtikelEinstellenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['ArtikelEinstellen']}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Artikel löschen"
        description={`"${deleteTarget?.fields.artikelname ?? 'Dieser Artikel'}" wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
