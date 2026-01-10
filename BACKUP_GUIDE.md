# Database Backup Guide

## Quick Backup

```bash
./scripts/backup-db-docker.sh
```

## Quick Restore

```bash
./scripts/restore-db.sh
```

## How It Works

### Manual Backups

- Run `./scripts/backup-db-docker.sh` anytime
- Uses PostgreSQL's `pg_dump` to create compressed backups
- Last 10 manual backups are kept
- Recommended before:
  - Schema changes
  - Major updates
  - Before closing laptop for extended periods
  - Before any database modifications

### Data Persistence

Your PostgreSQL database is stored in a Docker volume `postgres_data` which is:

- ✅ Persisted as a Docker volume
- ✅ Survives container restarts
- ✅ Survives container rebuilds
- ✅ Survives laptop shutdowns (volume persists)
- ✅ Located at Docker's volume storage location

## Backup Locations

- **Database**: PostgreSQL running in Docker container
- **Backups**: `prisma/backups/herbalife_db.backup_YYYYMMDD_HHMMSS`
- **Backup Format**: PostgreSQL custom format (compressed, requires pg_restore)
- **Manual backups**: Created when you run the backup script

## Restore Process

1. Run `./scripts/restore-db.sh`
2. Select the backup number from the list (or type 'latest' for most recent)
3. Confirm the restore (current database is automatically backed up before restore)
4. The script uses `pg_restore` to restore the PostgreSQL backup
5. Restart container if needed: `docker-compose restart app`

## Before Schema Changes

Before running database migrations or schema updates:

1. **Create a backup**:

   ```bash
   ./scripts/backup-db-docker.sh
   ```

2. **Verify backup exists**:

   ```bash
   ls -lh prisma/backups/
   ```

3. **Then proceed with schema changes**

## Emergency Recovery

If your database is corrupted or lost:

1. Stop the container: `docker-compose down`
2. List backups: `ls -lh prisma/backups/`
3. Restore: `./scripts/restore-db.sh`
4. Start container: `docker-compose up -d`
