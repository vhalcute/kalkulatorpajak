import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type {
  CalculationMode,
  DecimalPrecision,
  GrossUpMethod,
  TaxConfig,
  TransactionKind,
} from '../types/tax';
import {
  calculateTax,
  formatNumberID,
  formatPercent,
  parseNumericInput,
} from '../utils/taxCalculator';

interface ScenarioMatrixProps {
  ppnRate: number;
  pphBarangRate: number;
  pphJasaRate: number;
  decimalPlaces: DecimalPrecision;
  grossUpMethod: GrossUpMethod;
  onApplyToCalculator: (partial: Partial<TaxConfig>) => void;
}

interface CellState {
  barangNetto: number;
  jasaNetto: number;
  barangBruto: number;
  jasaBruto: number;
}

export const ScenarioMatrix: React.FC<ScenarioMatrixProps> = ({
  ppnRate,
  pphBarangRate,
  pphJasaRate,
  decimalPlaces: initialDecimals,
  grossUpMethod: initialGrossUp,
  onApplyToCalculator,
}) => {
  const [inputs, setInputs] = useState<CellState>({
    barangNetto: 2225000,
    jasaNetto: 1150000,
    barangBruto: 2507000,
    jasaBruto: 1296000,
  });
  const [decimals, setDecimals] = useState<DecimalPrecision>(initialDecimals);
  const [grossUp, setGrossUp] = useState<GrossUpMethod>(initialGrossUp);

  const handleResetExamples = () => {
    setInputs({
      barangNetto: 2225000,
      jasaNetto: 1150000,
      barangBruto: 2507000,
      jasaBruto: 1296000,
    });
  };

  const quadrants: Array<{
    key: keyof CellState;
    heading: string;
    kind: TransactionKind;
    mode: CalculationMode;
    pphRate: number;
    inputLabel: string;
  }> = [
    {
      key: 'barangNetto',
      heading: 'Jika yang diketahui nilai yang dibayarkan (Barang)',
      kind: 'barang',
      mode: 'netto',
      pphRate: pphBarangRate,
      inputLabel: 'Input Nilai Dibayar',
    },
    {
      key: 'jasaNetto',
      heading: 'Jika yang diketahui nilai yang dibayarkan (Jasa)',
      kind: 'jasa',
      mode: 'netto',
      pphRate: pphJasaRate,
      inputLabel: 'Input Nilai Dibayar',
    },
    {
      key: 'barangBruto',
      heading: 'Jika yang diketahui harga bruto (Barang)',
      kind: 'barang',
      mode: 'bruto',
      pphRate: pphBarangRate,
      inputLabel: 'Input Harga Bruto',
    },
    {
      key: 'jasaBruto',
      heading: 'Jika yang diketahui harga bruto (Jasa)',
      kind: 'jasa',
      mode: 'bruto',
      pphRate: pphJasaRate,
      inputLabel: 'Input Harga Bruto',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Matriks Perbandingan 4 Skenario
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Dengan rumus presisi ÷ (1 − PPh) dan ketelitian 0,01, nilai Cek Aktual (hijau) tepat sama dengan Nilai Dibayar (kuning).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setDecimals(2)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                decimals === 2
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              0,01 (2 Desimal)
            </button>
            <button
              type="button"
              onClick={() => setDecimals(0)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                decimals === 0
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bulat (Rp)
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setGrossUp('exact')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                grossUp === 'exact'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Presisi ÷ (1 − PPh)
            </button>
            <button
              type="button"
              onClick={() => setGrossUp('standard')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                grossUp === 'standard'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lama × (1 + PPh)
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetExamples}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Angka Contoh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {quadrants.map((q) => {
          const amount = inputs[q.key];
          const res = calculateTax({
            kind: q.kind,
            mode: q.mode,
            amount,
            ppnRate,
            pphRate: q.pphRate,
            grossUpMethod: grossUp,
            roundingMode: 'excel',
            decimalPlaces: decimals,
          });

          return (
            <div
              key={q.key}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {q.kind === 'barang' ? 'Barang · PPh ps 22' : 'Jasa · PPh ps 23'} · PPN{' '}
                    {formatPercent(ppnRate)}%
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{q.heading}</h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onApplyToCalculator({
                      kind: q.kind,
                      mode: q.mode,
                      amount,
                      ppnRate,
                      pphRate: q.pphRate,
                      grossUpMethod: grossUp,
                      decimalPlaces: decimals,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 py-1 px-2 rounded-md hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Buka di Kalkulator
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor={`matrix-${q.key}`}
                  className="text-xs font-medium text-slate-600 whitespace-nowrap"
                >
                  {q.inputLabel}:
                </label>
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    id={`matrix-${q.key}`}
                    type="text"
                    inputMode="numeric"
                    value={amount > 0 ? formatNumberID(amount, 0) : ''}
                    onChange={(e) =>
                      setInputs((prev) => ({
                        ...prev,
                        [q.key]: parseNumericInput(e.target.value),
                      }))
                    }
                    className="w-full pl-9 pr-3 py-1.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm border-collapse">
                  <tbody className="divide-y divide-slate-200">
                    <tr className="bg-white">
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 w-40 border-r border-slate-200">
                        {formatNumberID(res.hargaIncludePpn, decimals)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">Harga (include PPN)</td>
                      <td className="py-2 px-3 w-36 text-right text-xs text-slate-400" />
                    </tr>
                    <tr className="bg-white">
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 border-r border-slate-200">
                        {formatNumberID(res.dpp, decimals)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">Dasar Pengenaan Pajak</td>
                      <td className="py-2 px-3 text-right text-xs text-slate-400" />
                    </tr>
                    <tr className="bg-white">
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 border-r border-slate-200">
                        {formatNumberID(res.ppn, decimals)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        PPN {formatPercent(res.ppnRate)}%
                      </td>
                      <td className="py-2 px-3 text-right text-xs text-slate-400" />
                    </tr>
                    <tr className="bg-white">
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900 border-r border-slate-200">
                        {formatNumberID(res.pph, decimals)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">{res.pphLabel}</td>
                      <td className="py-2 px-3 text-right text-xs font-medium text-slate-600">
                        {q.kind}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 bg-amber-100 border-r border-slate-200">
                        {formatNumberID(res.nilaiDibayarTarget, decimals)}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900 bg-amber-100 border-r border-slate-200">
                        Nilai Dibayar
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-emerald-950 bg-emerald-100">
                        {formatNumberID(res.nilaiDibayarAktual, decimals)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
