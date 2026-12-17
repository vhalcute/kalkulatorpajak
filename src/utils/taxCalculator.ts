import type {
  DecimalPrecision,
  ExampleScenario,
  SavedCalculation,
  TaxBreakdown,
  TaxConfig,
} from '../types/tax';

export const DEFAULT_RATES = {
  ppn: 11,
  pphBarang: 1.5,
  pphJasa: 2,
} as const;

export const EXAMPLE_SCENARIOS: ExampleScenario[] = [
  {
    id: 'barang-netto',
    title: 'Pembelian Barang · Nilai Dibayar',
    subtitle: 'Diketahui nilai yang dibayarkan Rp 2.225.000',
    kind: 'barang',
    mode: 'netto',
    amount: 2225000,
    ppnRate: 11,
    pphRate: 1.5,
  },
  {
    id: 'jasa-netto',
    title: 'Pembelian Jasa · Nilai Dibayar',
    subtitle: 'Diketahui nilai yang dibayarkan Rp 1.150.000',
    kind: 'jasa',
    mode: 'netto',
    amount: 1150000,
    ppnRate: 11,
    pphRate: 2,
  },
  {
    id: 'barang-bruto',
    title: 'Pembelian Barang · Harga Bruto',
    subtitle: 'Diketahui harga bruto (include PPN) Rp 2.507.000',
    kind: 'barang',
    mode: 'bruto',
    amount: 2507000,
    ppnRate: 11,
    pphRate: 1.5,
  },
  {
    id: 'jasa-bruto',
    title: 'Pembelian Jasa · Harga Bruto',
    subtitle: 'Diketahui harga bruto (include PPN) Rp 1.296.000',
    kind: 'jasa',
    mode: 'bruto',
    amount: 1296000,
    ppnRate: 11,
    pphRate: 2,
  },
];

function roundTo(value: number, decimals: DecimalPrecision): number {
  const factor = decimals === 2 ? 100 : 1;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateTax(config: TaxConfig): TaxBreakdown {
  const safeAmount = Number.isFinite(config.amount) && config.amount > 0 ? config.amount : 0;
  const decimals: DecimalPrecision = config.decimalPlaces ?? 2;
  const ppnDec = Math.max(0, config.ppnRate) / 100;
  const pphDec = Math.max(0, config.pphRate) / 100;
  const pphArticle = config.kind === 'barang' ? 'PPh ps 22' : 'PPh ps 23';
  const rateText = formatPercent(config.pphRate);
  const pphLabel = `${pphArticle} ${rateText}%`;

  let dppRaw = 0;
  let ppnRaw = 0;
  let brutoRaw = 0;
  let pphRaw = 0;
  let targetNetRaw = 0;
  let actualNetRaw = 0;

  if (config.mode === 'netto') {
    targetNetRaw = safeAmount;
    if (config.grossUpMethod === 'exact' && pphDec < 1) {
      dppRaw = safeAmount / (1 - pphDec);
      ppnRaw = dppRaw * ppnDec;
      brutoRaw = dppRaw + ppnRaw;
      pphRaw = dppRaw * pphDec;
      actualNetRaw = safeAmount;
    } else {
      dppRaw = safeAmount * (1 + pphDec);
      ppnRaw = dppRaw * ppnDec;
      brutoRaw = dppRaw + ppnRaw;
      pphRaw = dppRaw * pphDec;
      actualNetRaw = dppRaw - pphRaw;
    }
  } else {
    brutoRaw = safeAmount;
    dppRaw = brutoRaw / (1 + ppnDec);
    ppnRaw = dppRaw * ppnDec;
    pphRaw = dppRaw * pphDec;
    actualNetRaw = dppRaw - pphRaw;
    targetNetRaw = actualNetRaw;
  }

  if (config.mode === 'netto' && config.grossUpMethod === 'exact') {
    const nilaiDibayarTarget = roundTo(targetNetRaw, decimals);
    const dpp = roundTo(dppRaw, decimals);
    // Menjamin Cek Aktual (DPP - PPh) selalu tepat sama dengan Nilai Dibayar tanpa selisih pembulatan 0,01
    const pph = roundTo(dpp - nilaiDibayarTarget, decimals);
    const ppn =
      config.roundingMode === 'per_row'
        ? roundTo(dpp * ppnDec, decimals)
        : roundTo(ppnRaw, decimals);
    const hargaIncludePpn =
      config.roundingMode === 'per_row'
        ? roundTo(dpp + ppn, decimals)
        : roundTo(brutoRaw, decimals);
    const nilaiDibayarAktual = roundTo(dpp - pph, decimals);

    return {
      kind: config.kind,
      mode: config.mode,
      inputAmount: safeAmount,
      ppnRate: config.ppnRate,
      pphRate: config.pphRate,
      grossUpMethod: config.grossUpMethod,
      roundingMode: config.roundingMode,
      decimalPlaces: decimals,
      hargaIncludePpn,
      dpp,
      ppn,
      pph,
      nilaiDibayarTarget,
      nilaiDibayarAktual,
      selisihPembulatan: 0,
      pphLabel,
    };
  }

  if (config.roundingMode === 'per_row') {
    const dpp = roundTo(dppRaw, decimals);
    const ppn = roundTo(dpp * ppnDec, decimals);
    const hargaIncludePpn =
      config.mode === 'bruto' ? roundTo(brutoRaw, decimals) : roundTo(dpp + ppn, decimals);
    const pph = roundTo(dpp * pphDec, decimals);
    const nilaiDibayarAktual = roundTo(dpp - pph, decimals);
    const nilaiDibayarTarget =
      config.mode === 'netto' ? roundTo(targetNetRaw, decimals) : nilaiDibayarAktual;
    const selisihPembulatan = roundTo(nilaiDibayarTarget - nilaiDibayarAktual, decimals);

    return {
      kind: config.kind,
      mode: config.mode,
      inputAmount: safeAmount,
      ppnRate: config.ppnRate,
      pphRate: config.pphRate,
      grossUpMethod: config.grossUpMethod,
      roundingMode: config.roundingMode,
      decimalPlaces: decimals,
      hargaIncludePpn,
      dpp,
      ppn,
      pph,
      nilaiDibayarTarget,
      nilaiDibayarAktual,
      selisihPembulatan,
      pphLabel,
    };
  }

  const hargaIncludePpn = roundTo(brutoRaw, decimals);
  const dpp = roundTo(dppRaw, decimals);
  const ppn = roundTo(ppnRaw, decimals);
  const pph = roundTo(pphRaw, decimals);
  const nilaiDibayarTarget = roundTo(targetNetRaw, decimals);
  const nilaiDibayarAktual = roundTo(actualNetRaw, decimals);
  const selisihPembulatan = roundTo(nilaiDibayarTarget - nilaiDibayarAktual, decimals);

  return {
    kind: config.kind,
    mode: config.mode,
    inputAmount: safeAmount,
    ppnRate: config.ppnRate,
    pphRate: config.pphRate,
    grossUpMethod: config.grossUpMethod,
    roundingMode: config.roundingMode,
    decimalPlaces: decimals,
    hargaIncludePpn,
    dpp,
    ppn,
    pph,
    nilaiDibayarTarget,
    nilaiDibayarAktual,
    selisihPembulatan,
    pphLabel,
  };
}

export function formatNumberID(value: number, decimals: DecimalPrecision = 0): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatRupiah(value: number, decimals: DecimalPrecision = 0): string {
  return `Rp ${formatNumberID(value, decimals)}`;
}

export function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toString().replace('.', ',');
}

export function parseNumericInput(raw: string): number {
  const digitsOnly = raw.replace(/[^\d]/g, '');
  if (!digitsOnly) return 0;
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function buildSummaryText(itemName: string, b: TaxBreakdown): string {
  const d = b.decimalPlaces ?? 0;
  const title = itemName.trim()
    ? itemName.trim()
    : `Pembelian ${b.kind === 'barang' ? 'Barang' : 'Jasa'}`;
  const modeText =
    b.mode === 'netto'
      ? 'Berdasarkan Nilai yang Dibayarkan'
      : 'Berdasarkan Harga Bruto (Include PPN)';

  const lines = [
    `${title} (${modeText})`,
    `Harga (include PPN) : ${formatRupiah(b.hargaIncludePpn, d)}`,
    `Dasar Pengenaan Pajak : ${formatRupiah(b.dpp, d)}`,
    `PPN ${formatPercent(b.ppnRate)}% : ${formatRupiah(b.ppn, d)}`,
    `${b.pphLabel} : ${formatRupiah(b.pph, d)}`,
    `Nilai Dibayar : ${formatRupiah(b.nilaiDibayarTarget, d)}`,
  ];

  if (b.mode === 'netto' && b.nilaiDibayarAktual !== b.nilaiDibayarTarget) {
    lines.push(`Verifikasi Aktual (DPP - PPh) : ${formatRupiah(b.nilaiDibayarAktual, d)}`);
  }

  return lines.join('\n');
}

export function exportLedgerCsv(entries: SavedCalculation[]): string {
  const headers = [
    'Tanggal',
    'Keterangan',
    'Jenis',
    'Basis Input',
    'Harga Include PPN',
    'DPP',
    'Tarif PPN (%)',
    'PPN',
    'Tarif PPh (%)',
    'PPh',
    'Nilai Dibayar',
    'Cek Aktual',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = entries.map((entry) => {
    const b = entry.breakdown;
    return [
      new Date(entry.createdAt).toLocaleString('id-ID'),
      entry.itemName || (b.kind === 'barang' ? 'Pembelian Barang' : 'Pembelian Jasa'),
      b.kind === 'barang' ? 'Barang (PPh 22)' : 'Jasa (PPh 23)',
      b.mode === 'netto' ? 'Nilai Dibayarkan' : 'Harga Bruto',
      b.hargaIncludePpn,
      b.dpp,
      b.ppnRate,
      b.ppn,
      b.pphRate,
      b.pph,
      b.nilaiDibayarTarget,
      b.nilaiDibayarAktual,
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
