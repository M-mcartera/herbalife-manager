# Deployment Guide

## How Database Migrations Work

The `docker-entrypoint.sh` script automatically runs `prisma db push` every time the container starts. This ensures your database schema is always in sync with your Prisma schema.

### What Happens on Container Start:

1. **Database Backup**: If a database exists, it's automatically backed up before any changes
2. **Schema Sync**: `prisma db push` runs to sync the database schema with the latest changes
3. **Application Start**: Next.js server starts normally

## Deployment Workflow

### On Your Homelab Server:

When you pull a new image and restart the container, the entrypoint will:

1. Check if database exists
2. Create a backup (if database exists)
3. Run `prisma db push` to apply any schema changes
4. Start the application

### Commands to Deploy:

```bash
# Pull the latest image from GitHub Container Registry
docker compose pull

# Restart the container (this triggers the entrypoint script)
docker compose up -d

# Or if you want to see the logs during startup:
docker compose up -d && docker compose logs -f app
```

### Verify Database Migration:

Check the container logs to see if the migration ran:

```bash
docker compose logs app | grep -i "schema\|database\|sync"
```

You should see messages like:
- `✓ Database schema synced successfully`
- `Syncing database schema with latest changes...`

## Troubleshooting

### If Migration Fails:

1. Check the logs: `docker compose logs app`
2. The container will still start, but you might see warnings
3. You can manually run the migration:
   ```bash
   docker compose exec app npx prisma db push
   ```

### Manual Migration (if needed):

```bash
# Enter the container
docker compose exec app sh

# Run migration manually
npx prisma db push

# Exit
exit
```

### View Database Backups:

Backups are stored in `./prisma/backups/` and are automatically created before each schema sync.

## Important Notes

- **Data Safety**: The entrypoint creates backups before running migrations
- **Automatic**: No manual intervention needed - migrations run automatically
- **Idempotent**: Safe to run multiple times - `prisma db push` only applies changes
- **Non-destructive**: Existing data is preserved when adding new tables/columns

