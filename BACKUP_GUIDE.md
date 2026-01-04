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

### Automatic Backups
- Created automatically when the Docker container starts
- Stored in `prisma/backups/` with timestamp
- Last 5 automatic backups are kept

### Manual Backups
- Run `./scripts/backup-db-docker.sh` anytime
- Last 10 manual backups are kept
- Recommended before:
  - Schema changes
  - Major updates
  - Before closing laptop for extended periods

### Data Persistence
Your database is stored in `prisma/data/dev.db` which is:
- ✅ Persisted as a Docker volume
- ✅ Survives container restarts
- ✅ Survives container rebuilds
- ✅ Survives laptop shutdowns (volume persists)

## Backup Locations

- **Database**: `prisma/data/dev.db`
- **Backups**: `prisma/backups/dev.db.backup_YYYYMMDD_HHMMSS`
- **Automatic backups**: Created on container start
- **Manual backups**: Created when you run the backup script

## Restore Process

1. Run `./scripts/restore-db.sh`
2. Select the backup number from the list
3. Current database is automatically backed up before restore
4. Restart container if needed: `docker-compose restart`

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

