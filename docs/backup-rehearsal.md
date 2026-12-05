# MongoDB Backup & Restore Rehearsal Runbook

This runbook documents the safe sequence for rehearsing MongoDB backups and restores before any production cutover. **Never** run rehearsal restores against a live database, and **never** commit connection strings or credentials to the repository.

## 1. Local Isolated Rehearsal (Synthetic Data)

1. **Confirm binaries:** Verify `mongod`, `mongodump`, and `mongorestore` versions. If Database Tools are not installed globally, extract the official MongoDB Database Tools archive (SHA-256 verified) into a temporary directory outside the repository.
2. **Start a disposable `mongod`:**
   - Create a fresh temporary `--dbpath` directory.
   - Bind only to loopback (`--bind_ip 127.0.0.1`) on an unused port (for example, `27117`).
   - Never connect to or alter an existing Windows service or live database.
3. **Seed synthetic data:** Insert test documents into a disposable source database (e.g. `rti_rehearsal_source`).
4. **Dump:**
   ```bash
   mongodump --uri="mongodb://127.0.0.1:27117/rti_rehearsal_source" --out="<TEMP_BACKUP_DIR>"
   ```
5. **Restore into a differently named database (no `--drop`):**
   ```bash
   mongorestore --uri="mongodb://127.0.0.1:27117" --nsFrom="rti_rehearsal_source.*" --nsTo="rti_rehearsal_restored.*" "<TEMP_BACKUP_DIR>"
   ```
6. **Verify:** Compare collection names, document counts, indexes, and representative field values between `rti_rehearsal_source` and `rti_rehearsal_restored`.
7. **Clean up:** Shut down only the isolated `mongod` process and remove temporary data/backup directories.

## 2. Safe Production Cutover Sequence (Pending Dedicated Test URI & Maintenance Plan)

1. **Maintenance window:** Announce downtime and stop writes to the live application.
2. **Backup to a verified target:** Run `mongodump` (or trigger an Atlas snapshot) using the production URI from a secure operator shell (never stored in repo files):
   ```bash
   mongodump --uri="$MONGODB_URI" --out="backup-YYYY-MM-DD"
   ```
3. **Restore into a separate test database first:** Rehearse restoring the dump into a dedicated, non-production test database/cluster (avoiding `--drop` on any shared target).
4. **Compare counts & verify integrity:**
   - Compare collection names and document counts (`users`, `applications`, `authorities`, `departments`, `appeals`, `notifications`, `auditlogs`, and GridFS `fs.files` / `fs.chunks`).
   - Verify critical indexes (`departments` `{ authority: 1, name: 1 }` unique index, `ratelimits` TTL index, `applications.reference` unique index).
   - Verify GridFS file chunks and sample PDF/attachment downloads.
5. **Plan cutover & rollback:** Only after test-DB verification passes, proceed with the production migration and keep the verified backup ready for rollback per `goal.md` Section 5.5.
