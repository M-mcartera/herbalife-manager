#!/bin/bash

# Backup database from running Docker container
# Usage: ./scripts/backup-db-docker.sh

CONTAINER_NAME="herbalife-manager-app-1"
BACKUP_DIR="./prisma/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/dev.db.backup_$TIMESTAMP"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Try to backup from volume directly first (most reliable)
DB_PATH="./prisma/data/dev.db"
if [ -f "$DB_PATH" ]; then
    echo "📦 Copying database from local volume..."
    cp "$DB_PATH" "$BACKUP_FILE"
elif docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    # Try to copy from container
    echo "📦 Copying database from container..."
    docker cp "${CONTAINER_NAME}:/app/prisma/data/dev.db" "$BACKUP_FILE" 2>/dev/null || {
        echo "⚠️  Could not copy from container, trying alternative locations..."
        # Try alternative locations
        docker cp "${CONTAINER_NAME}:/app/prisma/dev.db" "$BACKUP_FILE" 2>/dev/null || {
            echo "❌ Could not find database in container"
            exit 1
        }
    }
else
    echo "❌ Container $CONTAINER_NAME is not running and database not found locally"
    exit 1
fi

if [ $? -eq 0 ] && [ -f "$BACKUP_FILE" ]; then
    echo "✅ Database backed up successfully to: $BACKUP_FILE"
    
    # Keep only the last 10 backups
    ls -t "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null
    
    echo ""
    echo "📦 Latest backups:"
    ls -lh "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | tail -5 | awk '{print $9, "(" $5 ")"}'
else
    echo "❌ Backup failed!"
    exit 1
fi

