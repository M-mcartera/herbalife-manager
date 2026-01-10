# Local Development Guide

This guide explains how to run the application locally with live updates (hot reload) for development.

## Prerequisites

- Node.js 20+ installed
- Docker and Docker Compose (for PostgreSQL only)
- npm or yarn

## Quick Start

### Option 1: Local Development with Docker PostgreSQL (Recommended)

This runs PostgreSQL in Docker but the Next.js app locally with hot reload.

1. **Start PostgreSQL only:**
   ```bash
   docker-compose up -d postgres
   ```

2. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```
   The default `.env.example` already has the correct DATABASE_URL for Docker PostgreSQL.

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Generate Prisma Client:**
   ```bash
   npm run db:generate
   ```

5. **Push database schema:**
   ```bash
   npm run db:push
   ```

6. **Initialize database (creates default meal times):**
   ```bash
   npm run db:init
   ```

7. **Start development server with hot reload:**
   ```bash
   npm run dev
   ```

8. **Open your browser:**
   Navigate to `http://localhost:3000`

The app will automatically reload when you make changes to the code!

### Option 2: Full Docker Setup (Production-like)

For testing the production build:

```bash
docker-compose up -d --build
```

This builds and runs everything in Docker. No hot reload, but tests the production setup.

## Development Workflow

### Making Changes

1. Edit any file in `app/`, `components/`, `lib/`, etc.
2. Save the file
3. Next.js will automatically reload the page (Fast Refresh)
4. See your changes instantly!

### Database Changes

If you modify `prisma/schema.prisma`:

1. **Update the schema:**
   ```bash
   npm run db:push
   ```

2. **Regenerate Prisma Client:**
   ```bash
   npm run db:generate
   ```

3. The dev server will automatically restart

### Stopping Services

**Stop Next.js dev server:**
- Press `Ctrl+C` in the terminal running `npm run dev`

**Stop PostgreSQL:**
```bash
docker-compose stop postgres
# Or to remove containers:
docker-compose down
```

## Useful Commands

```bash
# Development server (hot reload)
npm run dev

# Production build
npm run build

# Production server (no hot reload)
npm run start

# Database operations
npm run db:push          # Push schema changes
npm run db:generate      # Generate Prisma Client
npm run db:studio        # Open Prisma Studio (database GUI)
npm run db:init          # Initialize with default data

# Linting
npm run lint
```

## Troubleshooting

### Port 3000 already in use
```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti:3000 | xargs kill -9

# Or change port in package.json:
# "dev": "next dev -p 3001"
```

### Database connection errors
- Make sure PostgreSQL is running: `docker-compose ps`
- Check DATABASE_URL in `.env` matches Docker setup
- Verify PostgreSQL is healthy: `docker-compose logs postgres`

### Prisma errors
```bash
# Regenerate Prisma Client
npm run db:generate

# Reset database (⚠️ deletes all data)
npx prisma migrate reset
npm run db:push
npm run db:init
```

## File Structure

```
herbalife-manager/
├── app/              # Next.js app directory (pages, API routes)
├── components/       # React components
├── lib/              # Utilities (Prisma client, etc.)
├── prisma/           # Database schema and migrations
├── scripts/          # Utility scripts
└── public/           # Static files
```

## Hot Reload Features

- ✅ Component changes reload instantly
- ✅ API route changes reload automatically
- ✅ CSS changes apply without refresh
- ✅ TypeScript errors show in browser
- ✅ Fast Refresh preserves component state

Enjoy developing! 🚀
