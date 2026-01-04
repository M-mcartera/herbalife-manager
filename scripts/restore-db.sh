#!/bin/bash

# Database restore script
# Restores the database from a backup file

BACKUP_DIR="./prisma/backups"
DB_PATH="./prisma/data/dev.db"

# Check if backup directory exists
if [ ! -d "$BACKUP_DIR" ]; then
    echo "❌ Backup directory not found: $BACKUP_DIR"
    exit 1
fi

# List available backups
echo "Available backups:"
ls -lh "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | nl

if [ $? -ne 0 ]; then
    echo "❌ No backups found in $BACKUP_DIR"
    exit 1
fi

# Ask user to select backup
echo ""
read -p "Enter backup number to restore (or 'latest' for most recent): " choice

if [ "$choice" == "latest" ]; then
    BACKUP_FILE=$(ls -t "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | head -1)
else
    BACKUP_FILE=$(ls -t "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | sed -n "${choice}p")
fi

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Invalid backup selection"
    exit 1
fi

echo "Selected backup: $BACKUP_FILE"

# Create backup of current database before restoring
if [ -f "$DB_PATH" ]; then
    CURRENT_BACKUP="$BACKUP_DIR/dev.db.before_restore_$(date +"%Y%m%d_%H%M%S")"
    cp "$DB_PATH" "$CURRENT_BACKUP"
    echo "📦 Current database backed up to: $CURRENT_BACKUP"
fi

# Restore database
cp "$BACKUP_FILE" "$DB_PATH"

if [ $? -eq 0 ]; then
    echo "✅ Database restored successfully from: $BACKUP_FILE"
    echo "⚠️  You may need to restart the Docker container for changes to take effect"
else
    echo "❌ Restore failed!"
    exit 1
fi

