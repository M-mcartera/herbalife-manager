#!/bin/sh

echo "=========================================="
echo "Starting Herbalife Manager..."
echo "=========================================="

# Create backup directory
mkdir -p /app/prisma/backups

# Ensure the data directory exists and is writable
mkdir -p /app/prisma/data
chmod 777 /app/prisma/data 2>/dev/null || true

# Verify DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "WARNING: DATABASE_URL not set, using default"
  export DATABASE_URL="file:/app/prisma/data/dev.db"
fi

echo "DATABASE_URL: $DATABASE_URL"

# Check if database exists in the correct location
if [ ! -f "/app/prisma/data/dev.db" ]; then
  echo "Database not found, initializing..."
  
  # Check if database exists in wrong location and move it
  if [ -f "/app/prisma/prisma/data/dev.db" ]; then
    echo "Moving database from incorrect location..."
    mv /app/prisma/prisma/data/dev.db /app/prisma/data/dev.db 2>/dev/null || true
    rm -rf /app/prisma/prisma 2>/dev/null || true
  fi
  
  # Initialize database if it still doesn't exist
  if [ ! -f "/app/prisma/data/dev.db" ]; then
    echo "Creating new database..."
    if npx prisma db push --skip-generate; then
      echo "✓ Database schema created"
      if npx tsx scripts/init-db.ts; then
        echo "✓ Database initialized with default data"
      else
        echo "⚠ Warning: Database initialization script failed, but continuing..."
      fi
    else
      echo "✗ ERROR: Failed to create database schema!"
      exit 1
    fi
  else
    echo "✓ Database found after moving"
  fi
else
  echo "Existing database found"
  
  # Backup existing database before any potential schema changes
  echo "Creating database backup..."
  TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
  if cp /app/prisma/data/dev.db /app/prisma/backups/dev.db.backup_$TIMESTAMP 2>/dev/null; then
    echo "✓ Backup created: dev.db.backup_$TIMESTAMP"
    # Keep only last 10 backups
    ls -t /app/prisma/backups/dev.db.backup_* 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null || true
  else
    echo "⚠ Warning: Could not create backup, but continuing..."
  fi
  
  # Always sync database schema to ensure it's up to date
  echo "Syncing database schema with latest changes..."
  if npx prisma db push --skip-generate --accept-data-loss; then
    echo "✓ Database schema synced successfully"
  else
    echo "⚠ Warning: Database schema sync had issues, but continuing..."
    echo "  This might be normal if there are no schema changes."
  fi
fi

echo "=========================================="
echo "Starting Next.js server..."
echo "=========================================="
exec "$@"

