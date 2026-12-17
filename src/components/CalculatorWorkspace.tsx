import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CalculationMode,
  DecimalPrecision,
  GrossUpMethod,
  RoundingMode,
  TaxBreakdown,
  TaxConfig,
  TransactionKind,
} from '../types/tax';
import {
  EXAMPLE_SCENARIOS,
  buildSummaryText,
  formatNumberID,
  formatPercent,
  formatRupiah,
  parseNumericInput,
} from '../utils/taxCalculator';

interface CalculatorWorkspaceProps {
  config: TaxConfig;
  breakdown: TaxBreakdown;
  itemName: string;
  onItemNameChange: (name: string) => void;
  onConfigChange: (next: Partial<TaxConfig>) => void;
  onKindChange: (kind: TransactionKind) => void;
  onModeChange: (mode: CalculationMode) => void;
  onLoadScenario: (scenarioId: string) => void;
  onSaveToHistory: () => void;
  onReset: () => void;
  onNotify: (message: string) => void;
}

export const CalculatorWorkspace: React.FC<CalculatorWorkspaceProps> = ({
  config,
  breakdown,
  itemName,
  onItemNameChange,
  onConfigChange,
  onKindChange,
  onModeChange,
  onLoadScenario,
  onSaveToHistory,
  onReset,
  onNotify,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const d = breakdown.decimalPlaces;

  const handleCopyValue = async (key: string, numericValue: number, label: string) => {
    try {
      const textToCopy = d === 2 ? numericValue.toFixed(2) : String(Math.round(numericValue));
      await navigator.clipboard.writeText(textToCopy);
      setCopiedKey(key);
      onNotify(`${label} disalin: ${formatRupiah(numericValue, d)}`);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      onNotify('Gagal menyalin ke clipboard.');
    }
  };

  const handleCopySummary = async () => {
    try {
      const text = buildSummaryText(itemName, breakdown);
      await navigator.clipboard.writeText(text);
      onNotify('Ringkasan perhitungan berhasil disalin.');
    } catch {
      onNotify('Gagal menyalin ringkasan.');
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseNumericInput(e.target.value);
    onConfigChange({ amount: parsed });
  };

  const activeInputLabel =
    config.mode === 'netto'
      ? 'Nilai yang Dibayarkan (Bersih Diterima)'
      : 'Harga Bruto (Include PPN)';

  const activeModeFormulaHint =
    config.mode === 'netto'
      ? config.grossUpMethod === 'exact'
        ? `DPP = Nilai Dibayar ÷ (1 − ${formatPercent(config.pphRate)}%)`
        : `DPP = Nilai Dibayar × (1 + ${formatPercent(config.pphRate)}%)`
      : `DPP = Harga Bruto ÷ (1 + ${formatPercent(config.ppnRate)}%)`;

  const rows: Array<{
    key: string;
    label: string;
    hint: string;
    value: number;
    rowType: 'standard' | 'highlight-net';
  }> = [
    {
      key: 'bruto',
      label: 'Harga (include PPN)',
      hint: config.mode === 'bruto' ? 'Nominal input' : `DPP + PPN ${formatPercent(config.ppnRate)}%`,
      value: breakdown.hargaIncludePpn,
      rowType: 'standard',
    },
    {
      key: 'dpp',
      label: 'Dasar Pengenaan Pajak',
      hint: activeModeFormulaHint,
      value: breakdown.dpp,
      rowType: 'standard',
    },
    {
      key: 'ppn',
      label: `PPN ${formatPercent(config.ppnRate)}%`,
      hint: `DPP × ${formatPercent(config.ppnRate)}%`,
      value: breakdown.ppn,
      rowType: 'standard',
    },
    {
      key: 'pph',
      label: breakdown.pphLabel,
      hint: `DPP × ${formatPercent(config.pphRate)}% (${config.kind === 'barang' ? 'Barang' : 'Jasa'})`,
      value: breakdown.pph,
      rowType: 'standard',
    },
    {
      key: 'nilai-dibayar',
      label: 'Nilai Dibayar',
      hint:
        config.mode === 'netto'
          ? 'Nominal target yang dibayarkan'
          : `DPP − ${breakdown.pphLabel}`,
      value: breakdown.nilaiDibayarTarget,
      rowType: 'highlight-net',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Input & Konfigurasi */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6 no-print">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Parameter Transaksi</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih jenis pengadaan, basis nominal, dan ketelitian desimal.
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 py-1.5 px-2.5 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Kembalikan ke pengaturan awal"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Segmented Control: Jenis Transaksi */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            Jenis Pembelian
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onKindChange('barang')}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.kind === 'barang'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Barang · PPh 22
            </button>
            <button
              type="button"
              onClick={() => onKindChange('jasa')}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.kind === 'jasa'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Jasa · PPh 23
            </button>
          </div>
        </div>

        {/* Segmented Control: Basis Perhitungan */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            Nilai yang Diketahui
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onModeChange('netto')}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.mode === 'netto'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Nilai Dibayarkan
            </button>
            <button
              type="button"
              onClick={() => onModeChange('bruto')}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.mode === 'bruto'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Harga Bruto
            </button>
          </div>
        </div>

        {/* Input Nominal Utama */}
        <div className="space-y-2">
          <label htmlFor="nominal-input" className="block text-xs font-medium text-slate-700">
            {activeInputLabel}
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-sm font-mono font-medium text-slate-500 select-none">
              Rp
            </span>
            <input
              id="nominal-input"
              type="text"
              inputMode="numeric"
              value={config.amount > 0 ? formatNumberID(config.amount, 0) : ''}
              onChange={handleAmountChange}
              placeholder="0"
              className="w-full pl-11 pr-4 py-3 text-lg font-mono font-semibold tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
            />
          </div>
        </div>

        {/* Ketelitian Desimal (0,01 vs Bulat) */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            Ketelitian Angka Hasil
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 2, label: 'Presisi 0,01 (2 Desimal)' },
                { id: 0, label: 'Rupiah Bulat (0 Desimal)' },
              ] as Array<{ id: DecimalPrecision; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onConfigChange({ decimalPlaces: opt.id })}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.decimalPlaces === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Preset 4 Contoh dari Gambar */}
        <div className="space-y-2 pt-1">
          <span className="block text-xs font-medium text-slate-500">
            Muat Contoh Perhitungan
          </span>
          <div className="grid grid-cols-2 gap-2">
            {EXAMPLE_SCENARIOS.map((preset) => {
              const isSelected =
                config.kind === preset.kind &&
                config.mode === preset.mode &&
                config.amount === preset.amount;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onLoadScenario(preset.id)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-teal-700 bg-teal-50/60 text-teal-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-medium truncate">
                    {preset.kind === 'barang' ? 'Barang' : 'Jasa'} ·{' '}
                    {preset.mode === 'netto' ? 'Netto' : 'Bruto'}
                  </div>
                  <div className="font-mono tabular-nums text-slate-600 mt-0.5">
                    {formatRupiah(preset.amount, 0)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Keterangan Item */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <label htmlFor="item-name-input" className="block text-xs font-medium text-slate-700">
            Keterangan Transaksi (Opsional)
          </label>
          <input
            id="item-name-input"
            type="text"
            value={itemName}
            onChange={(e) => onItemNameChange(e.target.value)}
            placeholder="Contoh: Pengadaan ATK / Jasa Servis AC"
            className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        {/* Pengaturan Tarif & Metode */}
        <div className="pt-3 border-t border-slate-100 space-y-4">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-medium text-slate-700 hover:text-slate-900 py-1 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              Pengaturan Tarif &amp; Rumus Gross-Up
            </span>
            <span className="text-slate-500 font-mono tabular-nums">
              PPN {formatPercent(config.ppnRate)}% · PPh {formatPercent(config.pphRate)}%
            </span>
          </button>

          {showAdvanced && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="ppn-rate" className="block text-xs font-medium text-slate-600">
                    Tarif PPN (%)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="ppn-rate"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={config.ppnRate}
                      onChange={(e) =>
                        onConfigChange({ ppnRate: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() => onConfigChange({ ppnRate: 11 })}
                      className={`px-2.5 py-1.5 text-xs font-mono rounded-lg border cursor-pointer ${
                        config.ppnRate === 11
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      11%
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pph-rate" className="block text-xs font-medium text-slate-600">
                    Tarif {config.kind === 'barang' ? 'PPh 22' : 'PPh 23'} (%)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="pph-rate"
                      type="number"
                      step="0.1"
                      min="0"
                      max="50"
                      value={config.pphRate}
                      onChange={(e) =>
                        onConfigChange({ pphRate: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onConfigChange({ pphRate: config.kind === 'barang' ? 1.5 : 2 })
                      }
                      className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Default
                    </button>
                  </div>
                </div>
              </div>

              {config.mode === 'netto' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-600">
                    Rumus Hitung DPP dari Nilai Dibayarkan
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'exact', label: 'Presisi ÷ (1 − PPh)' },
                        { id: 'standard', label: 'Lama × (1 + PPh)' },
                      ] as Array<{ id: GrossUpMethod; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConfigChange({ grossUpMethod: opt.id })}
                        className={`py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          config.grossUpMethod === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-600">
                  Metode Pembulatan PPN &amp; Bruto
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'excel', label: 'Presisi Excel' },
                      { id: 'per_row', label: 'Dari DPP Terbulat' },
                    ] as Array<{ id: RoundingMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onConfigChange({ roundingMode: opt.id })}
                      className={`py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        config.roundingMode === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Kolom Kanan: Rincian Perhitungan Pajak */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{config.kind === 'barang' ? 'Pembelian Barang' : 'Pembelian Jasa'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {config.mode === 'netto'
                  ? 'Diketahui Nilai yang Dibayarkan'
                  : 'Diketahui Harga Bruto'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{d === 2 ? 'Ketelitian 0,01' : 'Rupiah Bulat'}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-1">
              {itemName.trim() ? itemName.trim() : 'Rincian Penghitungan Pajak'}
            </h2>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-500">Nilai Dibayar ke Rekanan</div>
            <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
              {formatRupiah(breakdown.nilaiDibayarTarget, d)}
            </div>
          </div>
        </div>

        {/* Tabel Rincian ala Lembar Kerja Akuntansi */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Komponen</th>
                <th className="py-2.5 px-4 text-right">Nominal (Rp)</th>
                <th className="py-2.5 px-3 w-12 text-center no-print">Salin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rows.map((row) => {
                const isNetHighlight = row.rowType === 'highlight-net';
                return (
                  <tr
                    key={row.key}
                    className={
                      isNetHighlight
                        ? 'bg-amber-100/80 font-semibold text-slate-900'
                        : 'hover:bg-slate-50/70 text-slate-800'
                    }
                  >
                    <td className="py-3 px-4">
                      <div className={isNetHighlight ? 'font-semibold text-slate-900' : 'font-medium'}>
                        {row.label}
                      </div>
                      <div className="text-xs text-slate-500 font-normal mt-0.5">{row.hint}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-base font-semibold text-slate-900">
                      {formatNumberID(row.value, d)}
                    </td>
                    <td className="py-3 px-3 text-center no-print">
                      <button
                        type="button"
                        onClick={() => handleCopyValue(row.key, row.value, row.label)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-colors cursor-pointer"
                        title={`Salin ${row.label}`}
                        aria-label={`Salin ${row.label}`}
                      >
                        {copiedKey === row.key ? (
                          <Check className="w-4 h-4 text-teal-700" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* Baris Cek Aktual (kolom hijau pada gambar contoh) */}
              <tr className="bg-emerald-50/90 text-slate-900">
                <td className="py-3 px-4">
                  <div className="font-medium text-emerald-950">
                    Cek Aktual (DPP − {breakdown.pphLabel})
                  </div>
                  <div className="text-xs text-emerald-800/80 mt-0.5">
                    {breakdown.selisihPembulatan === 0
                      ? 'Sesuai 100% dengan Nilai Dibayar'
                      : `Selisih ${formatRupiah(Math.abs(breakdown.selisihPembulatan), d)} karena rumus × (1 + ${formatPercent(config.pphRate)}%)`}
                  </div>
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-base font-semibold text-emerald-950">
                  {formatNumberID(breakdown.nilaiDibayarAktual, d)}
                </td>
                <td className="py-3 px-3 text-center no-print">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyValue('cek-aktual', breakdown.nilaiDibayarAktual, 'Cek Aktual')
                    }
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100/80 transition-colors cursor-pointer"
                    title="Salin Cek Aktual"
                    aria-label="Salin Cek Aktual"
                  >
                    {copiedKey === 'cek-aktual' ? (
                      <Check className="w-4 h-4 text-teal-700" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Ringkasan Alokasi Pembayaran */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <div className="text-xs text-slate-500">Total Tagihan Bruto</div>
            <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
              {formatRupiah(breakdown.hargaIncludePpn, d)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Pajak Dipungut (PPN + PPh)</div>
            <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-1">
              {formatRupiah(breakdown.ppn + breakdown.pph, d)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Kas Bersih ke Penyedia</div>
            <div className="text-sm font-mono font-semibold tabular-nums text-teal-800 mt-1">
              {formatRupiah(breakdown.nilaiDibayarAktual, d)}
            </div>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveToHistory}
              disabled={breakdown.inputAmount <= 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              Simpan ke Riwayat
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Salin Ringkasan
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak
          </button>
        </div>
      </section>
    </div>
  );
};
