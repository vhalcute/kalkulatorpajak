import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { SavedCalculation, TaxBreakdown } from '../types/tax';

const COLLECTION_NAME = 'calculations';
const MAX_ITEM_NAME_LENGTH = 120;
const MAX_PPH_LABEL_LENGTH = 40;

interface FirestoreCalculationDoc {
  ownerId: string;
  itemName: string;
  kind: 'barang' | 'jasa';
  mode: 'netto' | 'bruto';
  grossUpMethod: 'exact' | 'standard';
  roundingMode: 'excel' | 'per_row';
  decimalPlaces: 0 | 2;
  inputAmount: number;
  ppnRate: number;
  pphRate: number;
  hargaIncludePpn: number;
  dpp: number;
  ppn: number;
  pph: number;
  nilaiDibayarTarget: number;
  nilaiDibayarAktual: number;
  selisihPembulatan: number;
  pphLabel: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function sanitizePayload(
  uid: string,
  itemName: string,
  b: TaxBreakdown
): Omit<FirestoreCalculationDoc, 'createdAt' | 'updatedAt'> {
  return {
    ownerId: uid.slice(0, 128),
    itemName: itemName.trim().slice(0, MAX_ITEM_NAME_LENGTH),
    kind: b.kind === 'jasa' ? 'jasa' : 'barang',
    mode: b.mode === 'bruto' ? 'bruto' : 'netto',
    grossUpMethod: b.grossUpMethod === 'standard' ? 'standard' : 'exact',
    roundingMode: b.roundingMode === 'per_row' ? 'per_row' : 'excel',
    decimalPlaces: b.decimalPlaces === 0 ? 0 : 2,
    inputAmount: clampNumber(b.inputAmount, 0, 1000000000000),
    ppnRate: clampNumber(b.ppnRate, 0, 100),
    pphRate: clampNumber(b.pphRate, 0, 100),
    hargaIncludePpn: clampNumber(b.hargaIncludePpn, 0, 2000000000000),
    dpp: clampNumber(b.dpp, 0, 2000000000000),
    ppn: clampNumber(b.ppn, 0, 1000000000000),
    pph: clampNumber(b.pph, 0, 1000000000000),
    nilaiDibayarTarget: clampNumber(b.nilaiDibayarTarget, 0, 2000000000000),
    nilaiDibayarAktual: clampNumber(b.nilaiDibayarAktual, 0, 2000000000000),
    selisihPembulatan: clampNumber(b.selisihPembulatan, -1000000000, 1000000000),
    pphLabel: (b.pphLabel || 'PPh').slice(0, MAX_PPH_LABEL_LENGTH),
  };
}

export function subscribeUserCalculations(
  uid: string,
  onData: (items: SavedCalculation[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedCalculation[] = snapshot.docs.map((snap) => {
        const data = snap.data() as FirestoreCalculationDoc;
        const createdAtIso =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();

        return {
          id: snap.id,
          createdAt: createdAtIso,
          itemName: data.itemName || '',
          breakdown: {
            kind: data.kind,
            mode: data.mode,
            inputAmount: data.inputAmount,
            ppnRate: data.ppnRate,
            pphRate: data.pphRate,
            grossUpMethod: data.grossUpMethod,
            roundingMode: data.roundingMode,
            decimalPlaces: data.decimalPlaces,
            hargaIncludePpn: data.hargaIncludePpn,
            dpp: data.dpp,
            ppn: data.ppn,
            pph: data.pph,
            nilaiDibayarTarget: data.nilaiDibayarTarget,
            nilaiDibayarAktual: data.nilaiDibayarAktual,
            selisihPembulatan: data.selisihPembulatan,
            pphLabel: data.pphLabel,
          },
        };
      });

      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCalculationToCloud(
  uid: string,
  itemName: string,
  breakdown: TaxBreakdown
): Promise<string> {
  const docId = `calc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `${COLLECTION_NAME}/${docId}`;
  const payload = {
    ...sanitizePayload(uid, itemName, breakdown),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COLLECTION_NAME, docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function uploadLocalCalculationsToCloud(
  uid: string,
  entries: SavedCalculation[]
): Promise<number> {
  if (entries.length === 0) return 0;
  const slice = entries.slice(0, 100);
  const batch = writeBatch(db);

  slice.forEach((entry, index) => {
    const safeId = `mig_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, COLLECTION_NAME, safeId);
    batch.set(ref, {
      ...sanitizePayload(uid, entry.itemName, entry.breakdown),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return slice.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}

export async function deleteCalculationFromCloud(docId: string): Promise<void> {
  const docPath = `${COLLECTION_NAME}/${docId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function clearUserCalculationsFromCloud(docIds: string[]): Promise<void> {
  if (docIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    docIds.slice(0, 450).forEach((id) => {
      batch.delete(doc(db, COLLECTION_NAME, id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, COLLECTION_NAME);
  }
}
