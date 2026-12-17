import { useEffect, useMemo, useState } from 'react';
import { CalculatorWorkspace } from './components/CalculatorWorkspace';
import { FormulaReference } from './components/FormulaReference';
import { HistoryLedger } from './components/HistoryLedger';
import { ScenarioMatrix } from './components/ScenarioMatrix';
import type {
  CalculationMode,
  SavedCalculation,
  TaxConfig,
  TransactionKind,
} from './types/tax';
import {
  DEFAULT_RATES,
  EXAMPLE_SCENARIOS,
  calculateTax,
} from './utils/taxCalculator';

type ActiveTab = 'kalkulator' | 'matriks' | 'riwayat' | 'rumus';

const STORAGE_KEY = 'kalkulator_pajak_pembelian_riwayat_v1';

const INITIAL_CONFIG: TaxConfig = {
  kind: 'barang',
  mode: 'netto',
  amount: 2225000,
  ppnRate: DEFAULT_RATES.ppn,
  pphRate: DEFAULT_RATES.pphBarang,
  grossUpMethod: 'exact',
  roundingMode: 'excel',
  decimalPlaces: 2,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('kalkulator');
  const [config, setConfig] = useState<TaxConfig>(INITIAL_CONFIG);
  const [itemName, setItemName] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  const [history, setHistory] = useState<SavedCalculation[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Abaikan jika penyimpanan lokal penuh
    }
  }, [history]);

  const breakdown = useMemo(() => calculateTax(config), [config]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2400);
  };

  const handleKindChange = (kind: TransactionKind) => {
    setConfig((prev) => ({
      ...prev,
      kind,
      pphRate: kind === 'barang' ? DEFAULT_RATES.pphBarang : DEFAULT_RATES.pphJasa,
    }));
  };

  const handleModeChange = (mode: CalculationMode) => {
    setConfig((prev) => ({
      ...prev,
      mode,
    }));
  };

  const handleConfigChange = (next: Partial<TaxConfig>) => {
    setConfig((prev) => ({ ...prev, ...next }));
  };

  const handleLoadScenario = (scenarioId: string) => {
    const found = EXAMPLE_SCENARIOS.find((s) => s.id === scenarioId);
    if (!found) return;
    setConfig((prev) => ({
      ...prev,
      kind: found.kind,
      mode: found.mode,
      amount: found.amount,
      ppnRate: found.ppnRate,
      pphRate: found.pphRate,
      grossUpMethod: 'exact',
      roundingMode: 'excel',
    }));
    setItemName('');
    setActiveTab('kalkulator');
    notify(`Contoh dimuat: ${found.title}`);
  };

  const handleApplyFromMatrix = (partial: Partial<TaxConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...partial,
      roundingMode: 'excel',
    }));
    setActiveTab('kalkulator');
  };

  const handleSaveToHistory = () => {
    if (breakdown.inputAmount <= 0) return;
    const entry: SavedCalculation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      itemName: itemName.trim(),
      breakdown,
    };
    setHistory((prev) => [entry, ...prev]);
    notify('Perhitungan berhasil disimpan ke riwayat.');
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    notify('Baris transaksi dihapus.');
  };

  const handleClearAll = () => {
    setHistory([]);
    notify('Seluruh riwayat perhitungan telah dikosongkan.');
  };

  const handleLoadHistoryEntry = (loadedConfig: TaxConfig, loadedName: string) => {
    setConfig(loadedConfig);
    setItemName(loadedName);
    setActiveTab('kalkulator');
    notify('Transaksi dimuat kembali ke kalkulator.');
  };

  const handleReset = () => {
    setConfig(INITIAL_CONFIG);
    setItemName('');
    notify('Kalkulator dikembalikan ke contoh awal.');
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'kalkulator', label: 'Kalkulator' },
    { id: 'matriks', label: 'Matriks 4 Contoh' },
    { id: 'riwayat', label: `Riwayat (${history.length})` },
    { id: 'rumus', label: 'Rumus Pajak' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar 3-Zona */}
      <header className="bg-white border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('kalkulator');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Kalkulator Pajak
          </a>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-teal-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {activeTab === 'kalkulator' ? (
              <button
                type="button"
                onClick={handleSaveToHistory}
                disabled={breakdown.inputAmount <= 0}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Simpan Hitungan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('kalkulator')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Kalkulator
              </button>
            )}
          </div>
        </div>

        {/* Navigasi Mobile */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Penghitungan Pajak Pembelian Barang dan Jasa
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Hitung otomatis Harga Bruto, Dasar Pengenaan Pajak (DPP), PPN 11%, PPh Pasal 22 (1,5%) untuk barang, dan PPh Pasal 23 (2%) untuk jasa.
            </p>
          </div>
        </div>

        {activeTab === 'kalkulator' && (
          <CalculatorWorkspace
            config={config}
            breakdown={breakdown}
            itemName={itemName}
            onItemNameChange={setItemName}
            onConfigChange={handleConfigChange}
            onKindChange={handleKindChange}
            onModeChange={handleModeChange}
            onLoadScenario={handleLoadScenario}
            onSaveToHistory={handleSaveToHistory}
            onReset={handleReset}
            onNotify={notify}
          />
        )}

        {activeTab === 'matriks' && (
          <ScenarioMatrix
            ppnRate={config.ppnRate}
            pphBarangRate={
              config.kind === 'barang' ? config.pphRate : DEFAULT_RATES.pphBarang
            }
            pphJasaRate={config.kind === 'jasa' ? config.pphRate : DEFAULT_RATES.pphJasa}
            decimalPlaces={config.decimalPlaces}
            grossUpMethod={config.grossUpMethod}
            onApplyToCalculator={handleApplyFromMatrix}
          />
        )}

        {activeTab === 'riwayat' && (
          <HistoryLedger
            entries={history}
            onDeleteEntry={handleDeleteEntry}
            onClearAll={handleClearAll}
            onLoadEntry={handleLoadHistoryEntry}
            onGoToCalculator={() => setActiveTab('kalkulator')}
            onNotify={notify}
          />
        )}

        {activeTab === 'rumus' && <FormulaReference />}
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Kalkulator Pajak Pembelian Barang &amp; Jasa</span>
          <span>PPN 11% · PPh Pasal 22 (1,5%) · PPh Pasal 23 (2%)</span>
        </div>
      </footer>

      {/* Toast Umpan Balik */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
