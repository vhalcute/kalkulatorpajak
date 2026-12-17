import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Cloud, Download, Search, Trash2, UploadCloud } from 'lucide-react';
import type { SavedCalculation, TaxConfig, TransactionKind } from '../types/tax';
import {
  exportLedgerCsv,
  formatNumberID,
  formatPercent,
  formatRupiah,
} from '../utils/taxCalculator';

interface HistoryLedgerProps {
  entries: SavedCalculation[];
  isSignedIn: boolean;
  userEmail: string | null;
  cloudLoading: boolean;
  localPendingCount: number;
  firebaseProjectId: string;
  onSignIn: () => void;
  onUploadLocalToCloud: () => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onLoadEntry: (config: TaxConfig, itemName: string) => void;
  onGoToCalculator: () => void;
  onNotify: (message: string) => void;
}

export const HistoryLedger: React.FC<HistoryLedgerProps> = ({
  entries,
  isSignedIn,
  userEmail,
  cloudLoading,
  localPendingCount,
  firebaseProjectId,
  onSignIn,
  onUploadLocalToCloud,
  onDeleteEntry,
  onClearAll,
  onLoadEntry,
  onGoToCalculator,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all');

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (kindFilter !== 'all' && entry.breakdown.kind !== kindFilter) {
        return false;
      }
      if (!q) return true;
      const label = (
        entry.itemName ||
        (entry.breakdown.kind === 'barang' ? 'Pembelian Barang' : 'Pembelian Jasa')
      ).toLowerCase();
      return label.includes(q);
    });
  }, [entries, kindFilter, searchQuery]);

  const totals = useMemo(() => {
    return filteredEntries.reduce(
      (acc, item) => {
        acc.bruto += item.breakdown.hargaIncludePpn;
        acc.dpp += item.breakdown.dpp;
        acc.ppn += item.breakdown.ppn;
        acc.pph += item.breakdown.pph;
        acc.dibayar += item.breakdown.nilaiDibayarAktual;
        return acc;
      },
      { bruto: 0, dpp: 0, ppn: 0, pph: 0, dibayar: 0 }
    );
  }, [filteredEntries]);

  const handleDownloadCsv = () => {
    if (filteredEntries.length === 0) return;
    const csv = exportLedgerCsv(filteredEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `rekap-pajak-pembelian-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('File CSV rekap pajak berhasil diunduh.');
  };

  const syncBar = (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <Cloud className="w-4 h-4 text-teal-700 shrink-0" />
        {isSignedIn ? (
          <>
            <span className="font-medium text-slate-900">Tersinkronisasi ke Firebase Firestore</span>
            <span aria-hidden="true">·</span>
            <span>{userEmail}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{firebaseProjectId}</span>
          </>
        ) : (
          <>
            <span className="font-medium text-slate-900">Penyimpanan Lokal Peramban</span>
            <span aria-hidden="true">·</span>
            <span>Masuk dengan Google untuk menyinkronkan riwayat ke Firebase ({firebaseProjectId})</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {isSignedIn && localPendingCount > 0 && (
          <button
            type="button"
            onClick={onUploadLocalToCloud}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Unggah {localPendingCount} Data Lokal ke Cloud
          </button>
        )}
        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Masuk Google &amp; Sinkronkan
          </button>
        )}
      </div>
    </div>
  );

  if (cloudLoading && entries.length === 0) {
    return (
      <div className="space-y-6">
        {syncBar}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
          <div className="h-4 w-48 bg-slate-200 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="space-y-6">
        {syncBar}
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-base font-semibold text-slate-900">Belum Ada Riwayat Perhitungan</h2>
            <p className="text-sm text-slate-500">
              Simpan hasil perhitungan barang atau jasa dari kalkulator untuk mencatat rekapitulasi DPP, PPN, PPh, dan total nilai dibayar dalam satu daftar.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCalculator}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            Mulai Hitung di Kalkulator
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {syncBar}

      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Rekapitulasi Perhitungan
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {filteredEntries.length} dari {entries.length} transaksi{' '}
            {isSignedIn ? 'tersimpan di Firebase Firestore.' : 'tersimpan di peramban ini.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredEntries.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus Semua
          </button>
        </div>
      </div>

      {/* Ringkasan Total Agregat */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500">Total Bruto</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatRupiah(totals.bruto, 2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Total DPP</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatRupiah(totals.dpp, 2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Total PPN</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatRupiah(totals.ppn, 2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Total PPh</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatRupiah(totals.pph, 2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Total Kas Dibayar</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-teal-800 mt-1">
            {formatRupiah(totals.dibayar, 2)}
          </div>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari keterangan transaksi..."
              className="w-full pl-9 pr-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'barang', label: 'Barang' },
                { id: 'jasa', label: 'Jasa' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  kindFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Keterangan &amp; Jenis</th>
                <th className="py-3 px-4 text-right">Harga Bruto</th>
                <th className="py-3 px-4 text-right">DPP</th>
                <th className="py-3 px-4 text-right">PPN</th>
                <th className="py-3 px-4 text-right">PPh</th>
                <th className="py-3 px-4 text-right">Nilai Dibayar</th>
                <th className="py-3 px-4 text-right w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredEntries.map((entry) => {
                const b = entry.breakdown;
                const d = b.decimalPlaces ?? 0;
                const title =
                  entry.itemName.trim() ||
                  (b.kind === 'barang' ? 'Pembelian Barang' : 'Pembelian Jasa');
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        <span>{b.kind === 'barang' ? 'Barang (PPh 22)' : 'Jasa (PPh 23)'}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          {b.mode === 'netto' ? 'Basis Nilai Dibayar' : 'Basis Harga Bruto'}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          PPN {formatPercent(b.ppnRate)}% / PPh {formatPercent(b.pphRate)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatNumberID(b.hargaIncludePpn, d)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatNumberID(b.dpp, d)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatNumberID(b.ppn, d)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatNumberID(b.pph, d)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatNumberID(b.nilaiDibayarAktual, d)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onLoadEntry(
                              {
                                kind: b.kind,
                                mode: b.mode,
                                amount: b.inputAmount,
                                ppnRate: b.ppnRate,
                                pphRate: b.pphRate,
                                grossUpMethod: b.grossUpMethod,
                                roundingMode: b.roundingMode,
                                decimalPlaces: d,
                              },
                              entry.itemName
                            )
                          }
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors cursor-pointer"
                          title="Muat ulang ke kalkulator"
                          aria-label="Muat ulang ke kalkulator"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Hapus baris"
                          aria-label="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    Tidak ada transaksi yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
