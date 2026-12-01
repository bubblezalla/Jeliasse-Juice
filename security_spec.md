# Security Specification — Jeliasse Juice Kasir & Pemesanan

## 1. Data Invariants
- Every document in `/pesanan/{orderId}` must have a valid alphanumeric/hyphen/underscore document ID (`<= 128` chars), `customerUid == request.auth.uid`, `status == 'baru'` on creation, and `waktu == request.time` (server timestamp).
- `nama_pemesan` is bounded to `1..80` chars; `items` is a non-empty list (`1..20` entries) where items contain only `menu`, `jumlah`, and `subtotal`.
- Only verified kasir/admin (`jeyyieweylin@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`) may list all orders and transition `status` from `'baru'` to `'selesai'` (terminal state locked).
- Regular customers may only read/list their own orders (`resource.data.customerUid == request.auth.uid`) and cannot modify or delete orders after submission.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write on `/pesanan`.
2. Signed-in user with `email_verified: false` creating or listing `/pesanan`.
3. Create `/pesanan` with `customerUid` spoofed to another user's UID.
4. Create `/pesanan` with `status: 'selesai'` bypassing `'baru'`.
5. Create `/pesanan` with client-forged `waktu` timestamp (`!= request.time`).
6. Create `/pesanan` with shadow/ghost field `isAdmin: true` or `discount: 999999`.
7. Create `/pesanan` with `nama_pemesan` exceeding 80 chars (1MB resource exhaustion payload).
8. Create `/pesanan` with empty `items: []` or > 20 items.
9. Create `/pesanan` with oversized document ID (> 128 chars or invalid characters).
10. Non-admin customer attempting `list` across `/pesanan` without matching `customerUid`.
11. Non-admin customer attempting `update` on an order's `status` or `total`.
12. Admin attempting to revert a terminal `'selesai'` order back to `'baru'` or alter `total`/`items`.
