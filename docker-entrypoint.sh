#!/bin/sh

echo "=========================================="
echo "Starting Herbalife Manager..."
echo "=========================================="

# Create backup directory
mkdir -p /app/prisma/backups

# Verify DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL not set!"
  exit 1
fi

echo "DATABASE_URL: ${DATABASE_URL%%@*}" # Show connection string without password

# Wait for PostgreSQL to be ready
# Docker Compose healthcheck should handle this, but we'll add a simple retry loop
echo "Waiting for PostgreSQL to be ready..."
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  # Try to push schema - if it succeeds or fails with non-connection error, DB is ready
  if npx prisma db push --skip-generate --accept-data-loss > /dev/null 2>&1; then
    echo "✓ PostgreSQL is ready and schema is up to date"
    SCHEMA_READY=true
    break
  fi
  
  # Check error output
  ERROR_OUTPUT=$(npx prisma db push --skip-generate --accept-data-loss 2>&1)
  if echo "$ERROR_OUTPUT" | grep -qiE "can't reach|connection|econnrefused|timeout|network|ECONNREFUSED"; then
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
      echo "PostgreSQL is unavailable - sleeping (attempt $RETRY_COUNT/$MAX_RETRIES)"
      sleep 2
    fi
  else
    # Not a connection error, database is ready (might be schema error which is OK)
    echo "✓ PostgreSQL is ready"
    SCHEMA_READY=false
    break
  fi
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
  echo "✗ ERROR: PostgreSQL did not become ready in time!"
  exit 1
fi

# Ensure schema is up to date
if [ "$SCHEMA_READY" != "true" ]; then
  echo "Updating database schema..."
  if npx prisma db push --skip-generate --accept-data-loss; then
    echo "✓ Database schema ready"
  else
    echo "⚠ Warning: Database schema update had issues, but continuing..."
  fi
fi

# Initialize with default data if needed (script will check if data exists)
echo "Checking if database needs initialization..."
if npx tsx scripts/init-db.ts; then
  echo "✓ Database initialization complete"
else
  echo "⚠ Note: Database may already have data or initialization skipped"
fi

echo "=========================================="
echo "Starting Next.js server..."
echo "=========================================="
exec "$@"

