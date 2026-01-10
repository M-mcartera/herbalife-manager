#!/bin/bash

# Database restore script
# Restores the database from a PostgreSQL backup file

BACKUP_DIR="./prisma/backups"

# Check if backup directory exists
if [ ! -d "$BACKUP_DIR" ]; then
    echo "❌ Backup directory not found: $BACKUP_DIR"
    exit 1
fi

# Get DATABASE_URL from environment or use default
if [ -z "$DATABASE_URL" ]; then
    echo "⚠️  DATABASE_URL not set, using default connection"
    DATABASE_URL="postgresql://herbalife:herbalife_password@localhost:5432/herbalife_db"
fi

# Check if pg_restore is available
if ! command -v pg_restore &> /dev/null; then
    echo "❌ pg_restore not found. Please install PostgreSQL client tools."
    exit 1
fi

# List available backups
echo "Available backups:"
ls -lh "$BACKUP_DIR"/herbalife_db.backup_* 2>/dev/null | nl

if [ $? -ne 0 ]; then
    echo "❌ No backups found in $BACKUP_DIR"
    exit 1
fi

# Ask user to select backup
echo ""
read -p "Enter backup number to restore (or 'latest' for most recent): " choice

if [ "$choice" == "latest" ]; then
    BACKUP_FILE=$(ls -t "$BACKUP_DIR"/herbalife_db.backup_* 2>/dev/null | head -1)
else
    BACKUP_FILE=$(ls -t "$BACKUP_DIR"/herbalife_db.backup_* 2>/dev/null | sed -n "${choice}p")
fi

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Invalid backup selection"
    exit 1
fi

echo "Selected backup: $BACKUP_FILE"

# Create backup of current database before restoring
echo "📦 Creating backup of current database before restore..."
CURRENT_BACKUP="$BACKUP_DIR/herbalife_db.before_restore_$(date +"%Y%m%d_%H%M%S")"
if command -v pg_dump &> /dev/null; then
    pg_dump -Fc -f "$CURRENT_BACKUP" "$DATABASE_URL" 2>/dev/null && echo "✓ Current database backed up to: $CURRENT_BACKUP" || echo "⚠️  Could not backup current database, but continuing..."
else
    echo "⚠️  pg_dump not available, skipping current database backup"
fi

# Confirm restore
echo ""
read -p "⚠️  WARNING: This will replace the current database. Continue? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

# Restore database
echo "📦 Restoring database from backup..."
pg_restore -d "$DATABASE_URL" --clean --if-exists "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "✅ Database restored successfully from: $BACKUP_FILE"
    echo "⚠️  You may need to restart the Docker container for changes to take effect"
else
    echo "❌ Restore failed!"
    exit 1
fi

