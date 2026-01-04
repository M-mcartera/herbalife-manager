# Herbalife Manager

A simple web application to manage your Herbalife products, recipes, and meal planning. Built with Next.js, TypeScript, Prisma, and Docker.

## Features

- **Product Management**: Track your Herbalife product stock
- **Recipe Management**: Create and manage recipes using your products
- **Meal Planning**: Plan your meals for the week with a calendar view
- **Meal Times**: Configure up to 5 meal times per day
- **Admin Dashboard**: Simple login-protected admin interface

## Quick Start with Docker

1. **Clone and navigate to the project:**

   ```bash
   cd herbalife-manager
   ```

2. **Build and start the Docker container:**

   ```bash
   docker-compose up -d --build
   ```

3. **Access the application:**

   - Open your browser and go to `http://localhost:3000` (or `http://<your-server-ip>:3000` from other devices on your network)
   - Default admin credentials:
     - Username: `admin`
     - Password: `admin`
     - **⚠️ Important: Change the password after first login!**

4. **Stop the application:**
   ```bash
   docker-compose down
   ```

## Local Development Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Set up environment variables:**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and update the `DATABASE_URL` and `NEXTAUTH_SECRET` if needed.

3. **Initialize the database:**

   ```bash
   npm run db:push
   npm run db:init
   ```

4. **Start the development server:**

   ```bash
   npm run dev
   ```

5. **Open your browser:**
   Navigate to `http://localhost:3000`

## Usage

### Setting Up Meal Times

1. Go to the Admin Dashboard (click "Admin" button or navigate to `/admin`)
2. Login with your admin credentials
3. Go to the "Meal Times" tab
4. Add 5 meal times (e.g., 08:00, 11:00, 14:00, 17:00, 20:00)
5. You can edit or delete meal times as needed

### Managing Products

1. In the Admin Dashboard, go to the "Products" tab
2. Click "Add Product" to add new Herbalife products
3. Enter product name, description, quantity, and unit
4. Edit or delete products as needed

### Creating Recipes

1. In the Admin Dashboard, go to the "Recipes" tab
2. Click "Add Recipe" to create a new recipe
3. Enter recipe name and description
4. Add products to the recipe with quantities
5. Save the recipe

### Planning Meals

1. In the Admin Dashboard, go to the "Meals" tab
2. Select a date
3. Click "Add Meal" to assign a recipe to a meal time
4. You can also add notes to each meal
5. View your weekly meal plan on the home page

### Viewing Your Week

- The home page shows a calendar view of the current week
- Each day displays meals scheduled for each meal time
- Navigate between weeks using the date selector (if implemented)

## Database

The application uses SQLite for simplicity. The database file is stored in `prisma/data/dev.db` and is persisted via Docker volumes.

### Database Backup & Restore

Your database is automatically backed up when the container starts. Backups are stored in `prisma/backups/`.

**Quick Backup:**

```bash
./scripts/backup-db-docker.sh
```

**Quick Restore:**

```bash
./scripts/restore-db.sh
```

**Data Persistence:**

- ✅ Data persists when you stop/restart the container
- ✅ Data persists when you rebuild the container
- ✅ Data persists when you close your laptop (volume exists on disk)
- ✅ Automatic backups created on container start (last 5 kept)

See [BACKUP_GUIDE.md](./BACKUP_GUIDE.md) for detailed backup instructions.

## Docker Network Access

To access the application from other devices on your home network:

1. Find your server's IP address:

   ```bash
   # On Linux/Mac
   ifconfig
   # On Windows
   ipconfig
   ```

2. Access the application from other devices:

   - `http://<your-server-ip>:3000`

3. Make sure your firewall allows port 3000:
   ```bash
   # On Linux (ufw)
   sudo ufw allow 3000
   ```

## Security Notes

- Change the default admin password immediately after first login
- Update `NEXTAUTH_SECRET` in `docker-compose.yml` for production use
- The application uses simple cookie-based authentication - consider upgrading for production

## Project Structure

```
herbalife-manager/
├── app/                 # Next.js app directory
│   ├── api/            # API routes
│   ├── admin/          # Admin dashboard page
│   └── page.tsx        # Home page
├── components/         # React components
├── lib/                # Utility functions
├── prisma/             # Prisma schema and database
├── scripts/            # Database initialization scripts
├── Dockerfile          # Docker configuration
├── docker-compose.yml  # Docker Compose configuration
└── package.json        # Dependencies
```

## Troubleshooting

### Database not initializing

- Check that the `prisma/data` directory exists and is writable
- Run `docker-compose logs` to see error messages
- Try removing the volume and rebuilding: `docker-compose down -v && docker-compose up -d --build`

### Lost database data

- Check `prisma/backups/` for automatic backups
- Use `./scripts/restore-db.sh` to restore from a backup
- If backups don't exist, check if the volume was accidentally removed

### Can't access from other devices

- Check that port 3000 is open in your firewall
- Verify the server IP address is correct
- Ensure Docker is binding to `0.0.0.0` (default)

## License

MIT
