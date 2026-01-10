# Homelab PostgreSQL Setup Guide

This guide will help you set up PostgreSQL on your homelab and migrate your existing SQLite data.

## Step 1: Set Up PostgreSQL on Your Homelab

### Option A: Using Docker Compose (Recommended)

Create a `docker-compose.yml` file on your homelab server:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: herbalife-postgres
    environment:
      - POSTGRES_USER=herbalife
      - POSTGRES_PASSWORD=your-secure-password-here
      - POSTGRES_DB=herbalife_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    ports:
      - "5432:5432" # Only expose if you need external access
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U herbalife"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

**Security Note**: If your homelab is on the same network, you can expose port 5432. For better security, consider:

- Using a VPN to access your homelab
- Using SSH tunneling
- Restricting PostgreSQL to listen only on internal network interfaces

### Option B: Native PostgreSQL Installation

On Ubuntu/Debian:

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

Create database and user:

```bash
sudo -u postgres psql
```

Then in PostgreSQL:

```sql
CREATE DATABASE herbalife_db;
CREATE USER herbalife WITH PASSWORD 'your-secure-password-here';
GRANT ALL PRIVILEGES ON DATABASE herbalife_db TO herbalife;
\q
```

Configure PostgreSQL to accept connections (edit `/etc/postgresql/*/main/postgresql.conf`):

```
listen_addresses = '*'  # or specific IP
```

Edit `/etc/postgresql/*/main/pg_hba.conf`:

```
host    herbalife_db    herbalife    0.0.0.0/0    md5
```

Restart PostgreSQL:

```bash
sudo systemctl restart postgresql
```

## Step 2: Update Docker Compose Configuration

1. **Find your homelab IP address**:

   ```bash
   # On your homelab server
   hostname -I
   # Or
   ip addr show
   ```

2. **Update `docker-compose.yml`** on your local PC:

   ```yaml
   environment:
     - DATABASE_URL=postgresql://herbalife:your-password@192.168.1.100:5432/herbalife_db
   ```

   Replace `192.168.1.100` with your homelab IP address.

3. **Update `docker-compose.prod.yml`** similarly if you're deploying to the homelab.

## Step 3: Migrate Your SQLite Data

### Prerequisites

Make sure you have:

- Your existing SQLite database at `prisma/data/dev.db`
- Node.js and npm installed locally (not in Docker)
- PostgreSQL server accessible from your local machine

### Migration Steps

1. **Install dependencies** (if not already installed):

   ```bash
   npm install
   ```

2. **Ensure PostgreSQL schema is created**:

   ```bash
   # Set your PostgreSQL connection string
   export DATABASE_URL_POSTGRES=postgresql://herbalife:your-password@your-homelab-ip:5432/herbalife_db

   # Create the schema
   npx prisma db push
   ```

3. **Run the migration script**:

   ```bash
   # Make sure DATABASE_URL_POSTGRES is set
   export DATABASE_URL_POSTGRES=postgresql://herbalife:your-password@your-homelab-ip:5432/herbalife_db

   # Run migration
   npx tsx scripts/migrate-sqlite-to-postgres.ts
   ```

4. **Verify the migration**:

   ```bash
   # Connect to PostgreSQL and check data
   psql -h your-homelab-ip -U herbalife -d herbalife_db
   ```

   Then in PostgreSQL:

   ```sql
   SELECT COUNT(*) FROM "User";
   SELECT COUNT(*) FROM "Product";
   SELECT COUNT(*) FROM "Recipe";
   SELECT COUNT(*) FROM "Meal";
   -- etc.
   ```

## Step 4: Update Application Configuration

1. **Update `docker-compose.yml`** with your homelab PostgreSQL connection string
2. **Rebuild and restart**:

   ```bash
   docker-compose down
   docker-compose up -d --build
   ```

3. **Check logs** to ensure connection is successful:
   ```bash
   docker-compose logs app
   ```

## Step 5: Verify Everything Works

1. Access the application at `http://localhost:3000`
2. Login with your existing credentials
3. Verify all your data is present:
   - Products
   - Recipes
   - Meal plans
   - Weight entries
   - Water intake records

## Troubleshooting

### Connection Refused

- Check PostgreSQL is running: `docker ps` or `systemctl status postgresql`
- Verify firewall allows port 5432
- Check PostgreSQL is listening on the correct interface
- Verify DATABASE_URL is correct

### Authentication Failed

- Double-check username and password
- Verify user has proper permissions
- Check `pg_hba.conf` configuration

### Migration Errors

- Ensure SQLite database exists at `prisma/data/dev.db`
- Verify PostgreSQL schema is created before migration
- Check that all required tables exist in PostgreSQL
- Review migration script output for specific errors

### Network Issues

If you can't connect directly:

- Use SSH tunnel: `ssh -L 5432:localhost:5432 user@homelab-ip`
- Then use `localhost:5432` in DATABASE_URL
- Or set up a VPN to your homelab network

## Security Recommendations

1. **Change default passwords** immediately
2. **Use strong passwords** for database users
3. **Restrict network access** - only allow connections from trusted IPs
4. **Use SSL/TLS** for database connections in production
5. **Regular backups** - set up automated backups of PostgreSQL
6. **Firewall rules** - only expose necessary ports

## Backup Strategy

Since your database is now on the homelab, update your backup scripts:

```bash
# Backup from homelab PostgreSQL
pg_dump -h your-homelab-ip -U herbalife -Fc herbalife_db > backup.dump

# Or use the updated backup script
./scripts/backup-db.sh
```

Make sure to update `backup-db.sh` with your homelab connection details.
