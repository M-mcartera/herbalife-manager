#!/bin/bash

# Database backup script
# Creates a timestamped backup of the PostgreSQL database

BACKUP_DIR="./prisma/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/herbalife_db.backup_$TIMESTAMP"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Get DATABASE_URL from environment or use default
if [ -z "$DATABASE_URL" ]; then
    echo "⚠️  DATABASE_URL not set, using default connection"
    DATABASE_URL="postgresql://herbalife:herbalife_password@localhost:5432/herbalife_db"
fi

# Extract connection details from DATABASE_URL
# Format: postgresql://user:password@host:port/database
DB_CONN=$(echo "$DATABASE_URL" | sed -E 's|postgresql://([^:]+):([^@]+)@([^:]+):([^/]+)/(.+)|PGUSER=\1 PGPASSWORD=\2 PGHOST=\3 PGPORT=\4 PGDATABASE=\5|')

# Export connection variables
eval "export $DB_CONN"

# Check if pg_dump is available
if ! command -v pg_dump &> /dev/null; then
    echo "❌ pg_dump not found. Please install PostgreSQL client tools."
    exit 1
fi

# Create backup using pg_dump
echo "📦 Creating database backup..."
pg_dump -Fc -f "$BACKUP_FILE" "$DATABASE_URL"

if [ $? -eq 0 ] && [ -f "$BACKUP_FILE" ]; then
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

