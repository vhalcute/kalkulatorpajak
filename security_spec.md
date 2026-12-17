# Security Specification — Kalkulator Pajak Pembelian

## 1. Data Invariants
1. Every document in `/calculations/{calculationId}` must belong to a verified authenticated user (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. `calculationId` must match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.
3. All numeric tax fields (`inputAmount`, `ppnRate`, `pphRate`, `hargaIncludePpn`, `dpp`, `ppn`, `pph`, `nilaiDibayarTarget`, `nilaiDibayarAktual`, `selisihPembulatan`, `decimalPlaces`) must be valid numbers within bounded ranges.
4. `createdAt` must equal `request.time` on creation and remain immutable on updates. `updatedAt` must equal `request.time` on both creation and updates.
5. Shadow fields (unlisted keys) are strictly rejected via `keys().hasAll(...) && keys().hasOnly(...)`.
6. List queries are strictly enforced on the server side (`resource.data.ownerId == request.auth.uid`).

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated create/read/delete to `/calculations/calc-1`.
2. Unverified email (`email_verified: false`) attempting write to `/calculations/calc-1`.
3. Identity spoofing: `ownerId` set to another user's UID (`"victim-uid"`).
4. Shadow field injection: valid payload + `"isAdmin": true`.
5. Missing required field: omitting `"pphLabel"` or `"dpp"`.
6. Oversized `itemName` (> 120 chars) causing resource/storage abuse.
7. Invalid document ID (`"../admin"` or 200-char string).
8. Negative numeric poisoning (`dpp: -500000` or `ppnRate: 999`).
9. Invalid enum value (`kind: "properti"` instead of `"barang"` / `"jasa"`).
10. Client-forged timestamp (`createdAt` != `request.time`).
11. Cross-user read/list/delete: authenticated user B reading or deleting user A's document.
12. Unauthorized update mutating immutable fields (`ownerId` or `createdAt` or `dpp`).
