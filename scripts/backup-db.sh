#!/bin/bash

# Database backup script
# Creates a timestamped backup of the SQLite database

BACKUP_DIR="./prisma/backups"
DB_PATH="./prisma/data/dev.db"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/dev.db.backup_$TIMESTAMP"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
    echo "Database file not found at $DB_PATH"
    exit 1
fi

# Create backup
cp "$DB_PATH" "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "✅ Database backed up successfully to: $BACKUP_FILE"
    
    # Keep only the last 10 backups
    ls -t "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null
    
    echo "📦 Backup complete. Latest backups:"
    ls -lh "$BACKUP_DIR"/dev.db.backup_* 2>/dev/null | tail -5
else
    echo "❌ Backup failed!"
    exit 1
fi

