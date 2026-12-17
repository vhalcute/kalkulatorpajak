import React from 'react';

export const FormulaReference: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Rumus &amp; Ketentuan Tarif Pajak Pembelian
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Penjelasan langkah perhitungan untuk pembelian barang (PPh Pasal 22) dan jasa (PPh Pasal 23) sesuai lembar kerja contoh.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <div className="text-xs text-slate-500">Skenario 01</div>
            <h3 className="text-base font-semibold text-slate-900 mt-0.5">
              Diketahui Nilai yang Dibayarkan (Neto)
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Digunakan saat nilai bersih yang diterima rekanan sudah disepakati (misalnya Rp 2.225.000 untuk barang atau Rp 1.150.000 untuk jasa), lalu perlu mencari DPP, PPN, PPh, dan Harga Bruto-nya.
          </p>
          <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">DPP (Rumus Contoh)</span>
              <span className="font-mono text-slate-900 text-right">
                Nilai Dibayar × (1 + Tarif PPh)
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">DPP (Gross-Up Presisi)</span>
              <span className="font-mono text-slate-900 text-right">
                Nilai Dibayar ÷ (1 − Tarif PPh)
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">PPN (11%)</span>
              <span className="font-mono text-slate-900 text-right">DPP × 11%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Harga (include PPN)</span>
              <span className="font-mono text-slate-900 text-right">DPP + PPN</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">PPh (22 / 23)</span>
              <span className="font-mono text-slate-900 text-right">DPP × Tarif PPh</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Cek Aktual</span>
              <span className="font-mono text-slate-900 text-right">DPP − PPh</span>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <div className="text-xs text-slate-500">Skenario 02</div>
            <h3 className="text-base font-semibold text-slate-900 mt-0.5">
              Diketahui Harga Bruto (Include PPN)
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Digunakan saat nilai pada faktur atau nota sudah termasuk PPN (misalnya Rp 2.507.000 untuk barang atau Rp 1.296.000 untuk jasa), lalu dipecah menjadi DPP, PPN, PPh, dan Nilai Dibayar.
          </p>
          <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Dasar Pengenaan Pajak (DPP)</span>
              <span className="font-mono text-slate-900 text-right">
                Harga Bruto ÷ (1 + Tarif PPN)
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">PPN (11%)</span>
              <span className="font-mono text-slate-900 text-right">DPP × 11%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">PPh Pasal 22 (Barang)</span>
              <span className="font-mono text-slate-900 text-right">DPP × 1,5%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">PPh Pasal 23 (Jasa)</span>
              <span className="font-mono text-slate-900 text-right">DPP × 2%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Nilai Dibayar</span>
              <span className="font-mono text-slate-900 text-right">
                Harga Bruto − PPN − PPh
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Mengapa Rumus Presisi ÷ (1 − Tarif PPh) dan Ketelitian 0,01 Membuat Cek Aktual Sama Persis
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Pada rumus lama <span className="font-mono text-slate-900">DPP = Nilai Dibayar × (1 + Tarif PPh)</span>,
          angka <span className="font-medium text-slate-900">Cek Aktual (DPP − PPh)</span> menyisakan
          selisih pembulatan (misalnya{' '}
          <span className="font-mono tabular-nums text-slate-900">2.224.499</span> vs{' '}
          <span className="font-mono tabular-nums text-slate-900">2.225.000</span>). Dengan
          rumus presisi{' '}
          <span className="font-mono text-slate-900">DPP = Nilai Dibayar ÷ (1 − Tarif PPh)</span>{' '}
          serta ketelitian <span className="font-mono text-slate-900">0,01</span> (2 desimal),
          contoh barang <span className="font-mono tabular-nums text-slate-900">2.225.000,00</span>{' '}
          menghasilkan DPP <span className="font-mono tabular-nums text-slate-900">2.258.883,25</span>{' '}
          dan PPh <span className="font-mono tabular-nums text-slate-900">33.883,25</span> sehingga{' '}
          <span className="font-medium text-slate-900">Cek Aktual</span> tepat{' '}
          <span className="font-mono tabular-nums text-slate-900">2.225.000,00</span> tanpa
          selisih sepeser pun.
        </p>
      </section>
    </div>
  );
};
