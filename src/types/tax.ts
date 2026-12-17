export type TransactionKind = 'barang' | 'jasa';

export type CalculationMode = 'netto' | 'bruto';

export type GrossUpMethod = 'standard' | 'exact';

export type RoundingMode = 'excel' | 'per_row';

export type DecimalPrecision = 0 | 2;

export interface TaxConfig {
  kind: TransactionKind;
  mode: CalculationMode;
  amount: number;
  ppnRate: number;
  pphRate: number;
  grossUpMethod: GrossUpMethod;
  roundingMode: RoundingMode;
  decimalPlaces: DecimalPrecision;
}

export interface TaxBreakdown {
  kind: TransactionKind;
  mode: CalculationMode;
  inputAmount: number;
  ppnRate: number;
  pphRate: number;
  grossUpMethod: GrossUpMethod;
  roundingMode: RoundingMode;
  decimalPlaces: DecimalPrecision;
  hargaIncludePpn: number;
  dpp: number;
  ppn: number;
  pph: number;
  nilaiDibayarTarget: number;
  nilaiDibayarAktual: number;
  selisihPembulatan: number;
  pphLabel: string;
}

export interface SavedCalculation {
  id: string;
  createdAt: string;
  itemName: string;
  breakdown: TaxBreakdown;
}

export interface ExampleScenario {
  id: string;
  title: string;
  subtitle: string;
  kind: TransactionKind;
  mode: CalculationMode;
  amount: number;
  ppnRate: number;
  pphRate: number;
}
