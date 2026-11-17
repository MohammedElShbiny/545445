# Security Specification — Hero Sugar Encrypted Dual-Sync Vault

## 1. Authentication & Role-Based Access Control (RBAC)
- Authentication relies strictly on Firebase Authentication (`request.auth != null` and `request.auth.uid == userId`).
- There are no unauthenticated read/write paths in production Firestore.
- Privacy-by-Design: Neither `/users/{userId}` nor `/users/{userId}/syncVault/{vaultId}` stores cleartext `email`, `name`, or raw health values. User Gmail, hero name, and medical records are encrypted client-side with AES-256-GCM (`encryptedProfile` / `encryptedPayload`) and cross-indexed with Supabase via a 64-character salted SHA-256 hex digest (`identityHash`).

## 2. Collection Matrix & Ownership
| Path | Create | Read (get/list) | Update | Delete |
| --- | --- | --- | --- | --- |
| `/users/{userId}` | `isOwner(userId)` + `uidImmutableOnCreate` + strict schema | `isOwner(userId)` | `isOwner(userId)` + `uidImmutableOnUpdate` + `affectedKeys().hasOnly(...)` | `isOwner(userId)` |
| `/users/{userId}/syncVault/{vaultId}` | `isOwner(userId)` + `ownerUid == userId` + strict schema | `isOwner(userId)` | `isOwner(userId)` + `ownerUid` immutable + `affectedKeys().hasOnly(...)` | `isOwner(userId)` |
| `/{document=**}` | Denied | Denied | Denied | Denied |

## 3. Data Validation & Size Bounds
- `UserVault`:
  - Exact keys: `['uid', 'identityHash', 'encryptedProfile', 'syncVersion', 'updatedAt']`
  - `uid`: `string`, equals `userId`, `size() > 0 && size() <= 128`
  - `identityHash`: `string`, matches 64-char lowercase hex SHA-256 regex `^[a-f0-9]{64}$`
  - `encryptedProfile`: `string`, `size() >= 10 && size() <= 200000`
  - `syncVersion`: `int`, `>= 1 && <= 9999999999999`
  - `updatedAt`: `int`, `>= 0`
- `SyncVaultRecord`:
  - Exact keys: `['ownerUid', 'identityHash', 'encryptedPayload', 'recordCount', 'source', 'updatedAt']`
  - `ownerUid`: `string`, equals `userId`, `size() > 0 && size() <= 128`
  - `identityHash`: `string`, matches `^[a-f0-9]{64}$`
  - `encryptedPayload`: `string`, `size() >= 10 && size() <= 900000`
  - `recordCount`: `int`, `>= 0 && <= 50000`
  - `source`: `string`, in `['web', 'gateway', 'failover', 'dual-sync']`
  - `updatedAt`: `int`, `>= 0`

## 4. Dirty Dozen Attack Coverage
1. Unauthenticated read/list on `/users` or `/users/{uid}/syncVault` -> Denied (`isOwner` requires `isAuthenticated()`).
2. Cross-user read/write by User B on User A's `/users/{uidA}` or `/users/{uidA}/syncVault/{doc}` -> Denied (`request.auth.uid == userId`).
3. Ownership hijacking on create (`uid != request.auth.uid`) -> Denied.
4. Ownership mutation on update (`uid` or `ownerUid` changed) -> Denied.
5. Extra unvalidated fields injected (`isAdmin: true`, `role: 'superadmin'`) -> Denied (`keys().hasOnly(...)`).
6. Oversized payload DoS (`encryptedPayload.size() > 900000`) -> Denied.
7. Invalid type injection (`recordCount: "999"` string instead of int) -> Denied (`is int`).
8. Negative counters (`recordCount: -5` or `syncVersion: 0`) -> Denied.
9. Malformed hash injection (`identityHash: "alice@gmail.com"`) -> Denied (`matches('^[a-f0-9]{64}$')`).
10. Arbitrary wildcard collection writes (`/admin/config`, `/public/leak`) -> Denied by top-level global deny catch-all.
11. Arbitrary update bypass deleting required fields -> Denied (`hasAll(...)` + `affectedKeys().hasOnly(...)`).
12. Unlisted source enum injection (`source: "malicious_script"`) -> Denied (`source in [...]`).
