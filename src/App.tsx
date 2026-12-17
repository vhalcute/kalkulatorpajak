import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CalculatorWorkspace } from './components/CalculatorWorkspace';
import { FormulaReference } from './components/FormulaReference';
import { HistoryLedger } from './components/HistoryLedger';
import { ScenarioMatrix } from './components/ScenarioMatrix';
import { activeFirebaseProjectId, auth, googleProvider } from './firebase';
import {
  clearUserCalculationsFromCloud,
  deleteCalculationFromCloud,
  saveCalculationToCloud,
  subscribeUserCalculations,
  uploadLocalCalculationsToCloud,
} from './services/calculationService';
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

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudHistory, setCloudHistory] = useState<SavedCalculation[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<Error | null>(null);

  const [localHistory, setLocalHistory] = useState<SavedCalculation[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  if (cloudError) {
    throw cloudError;
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localHistory));
    } catch {
      // Abaikan jika penyimpanan lokal penuh
    }
  }, [localHistory]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudHistory([]);
        setCloudLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setCloudLoading(true);
    const unsubscribe = subscribeUserCalculations(
      uid,
      (items) => {
        setCloudHistory(items);
        setCloudLoading(false);
      },
      (err) => {
        setCloudLoading(false);
        setCloudError(err);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const activeHistory = uid ? cloudHistory : localHistory;
  const breakdown = useMemo(() => calculateTax(config), [config]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Berhasil masuk dengan Google. Riwayat terhubung ke Firebase.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      if (msg.includes('auth/unauthorized-domain')) {
        notify('Domain belum diizinkan di Firebase Authentication (Authorized domains).');
      } else if (!msg.includes('auth/popup-closed-by-user')) {
        notify('Proses login Google dibatalkan atau gagal.');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      notify('Anda telah keluar dari akun Google.');
    } catch {
      notify('Gagal keluar dari akun.');
    }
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

  const handleSaveToHistory = async () => {
    if (breakdown.inputAmount <= 0) return;

    if (uid) {
      try {
        await saveCalculationToCloud(uid, itemName, breakdown);
        notify('Perhitungan berhasil disimpan ke Firebase Firestore.');
      } catch (err) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    const entry: SavedCalculation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      itemName: itemName.trim(),
      breakdown,
    };
    setLocalHistory((prev) => [entry, ...prev]);
    notify('Tersimpan di peramban. Masuk Google untuk sinkronisasi ke Firebase.');
  };

  const handleUploadLocalToCloud = async () => {
    if (!uid || localHistory.length === 0) return;
    try {
      const count = await uploadLocalCalculationsToCloud(uid, localHistory);
      setLocalHistory([]);
      notify(`${count} riwayat lokal berhasil diunggah ke Firebase.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (uid) {
      try {
        await deleteCalculationFromCloud(id);
        notify('Baris transaksi dihapus dari Firebase.');
      } catch (err) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setLocalHistory((prev) => prev.filter((item) => item.id !== id));
    notify('Baris transaksi dihapus.');
  };

  const handleClearAll = async () => {
    if (uid) {
      try {
        await clearUserCalculationsFromCloud(cloudHistory.map((item) => item.id));
        notify('Seluruh riwayat cloud telah dikosongkan.');
      } catch (err) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setLocalHistory([]);
    notify('Seluruh riwayat lokal telah dikosongkan.');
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
    { id: 'riwayat', label: `Riwayat (${activeHistory.length})` },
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
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={`Masuk sebagai ${user.email || user.displayName || 'Pengguna'}`}
              >
                Keluar ({(user.displayName || user.email || 'Akun').split(' ')[0]})
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={!authReady}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Masuk Google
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
          <div className="text-xs text-slate-500">
            {user ? (
              <span>
                Firebase Cloud Aktif · {user.email}
              </span>
            ) : (
              <span>
                Mode Lokal · Proyek Firebase {activeFirebaseProjectId} siap sinkron
              </span>
            )}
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
            entries={activeHistory}
            isSignedIn={Boolean(user)}
            userEmail={user?.email ?? null}
            cloudLoading={cloudLoading}
            localPendingCount={localHistory.length}
            firebaseProjectId={activeFirebaseProjectId}
            onSignIn={handleSignIn}
            onUploadLocalToCloud={handleUploadLocalToCloud}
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
          <span>PPN 11% · PPh Pasal 22 (1,5%) · PPh Pasal 23 (2%) · Firebase ({activeFirebaseProjectId})</span>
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
