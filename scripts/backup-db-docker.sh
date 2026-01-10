#!/bin/bash

# Backup database from running Docker PostgreSQL container
# Usage: ./scripts/backup-db-docker.sh

POSTGRES_CONTAINER="herbalife-manager-postgres-1"
BACKUP_DIR="./prisma/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/herbalife_db.backup_$TIMESTAMP"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Check if PostgreSQL container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${POSTGRES_CONTAINER}$"; then
    echo "❌ PostgreSQL container $POSTGRES_CONTAINER is not running"
    exit 1
fi

# Create backup using pg_dump from the container
echo "📦 Creating database backup from PostgreSQL container..."
docker exec "$POSTGRES_CONTAINER" pg_dump -U herbalife -Fc herbalife_db > "$BACKUP_FILE"

if [ $? -eq 0 ] && [ -f "$BACKUP_FILE" ] && [ -s "$BACKUP_FILE" ]; then
    echo "✅ Database backed up successfully to: $BACKUP_FILE"
    
    # Keep only the last 10 backups
    ls -t "$BACKUP_DIR"/herbalife_db.backup_* 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null
    
    echo ""
    echo "📦 Latest backups:"
    ls -lh "$BACKUP_DIR"/herbalife_db.backup_* 2>/dev/null | tail -5 | awk '{print $9, "(" $5 ")"}'
else
    echo "❌ Backup failed!"
    exit 1
fi

