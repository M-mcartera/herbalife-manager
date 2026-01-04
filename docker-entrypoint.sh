#!/bin/sh
set -e

echo "Starting Herbalife Manager..."

# Create backup directory
mkdir -p /app/prisma/backups

# Ensure the data directory exists and is writable
mkdir -p /app/prisma/data
chmod 777 /app/prisma/data 2>/dev/null || true

# Check if database exists in the correct location
if [ ! -f "/app/prisma/data/dev.db" ]; then
  # Check if database exists in wrong location and move it
  if [ -f "/app/prisma/prisma/data/dev.db" ]; then
    echo "Moving database from incorrect location..."
    mv /app/prisma/prisma/data/dev.db /app/prisma/data/dev.db 2>/dev/null || true
    rm -rf /app/prisma/prisma 2>/dev/null || true
  fi
  
  # Initialize database if it still doesn't exist
  if [ ! -f "/app/prisma/data/dev.db" ]; then
    echo "Initializing database..."
    npx prisma db push --skip-generate
    npx tsx scripts/init-db.ts
    echo "Database initialized successfully!"
  fi
else
  # Backup existing database before any potential schema changes
  echo "Creating database backup..."
  TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
  cp /app/prisma/data/dev.db /app/prisma/backups/dev.db.backup_$TIMESTAMP 2>/dev/null || true
  # Keep only last 5 backups
  ls -t /app/prisma/backups/dev.db.backup_* 2>/dev/null | tail -n +6 | xargs rm -f 2>/dev/null || true
fi

# Start the application
echo "Starting Next.js server..."
exec "$@"

