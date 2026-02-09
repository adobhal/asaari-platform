#!/bin/bash

echo "🚀 Starting Multi-Pool Platform..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Start PostgreSQL
echo "📦 Starting PostgreSQL..."
docker-compose up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 3

# Check if database exists, if not run migrations
echo "🗄️  Setting up database..."
cd packages/backend

# Check if migrations need to be run
if [ ! -d "prisma/migrations" ] || [ -z "$(ls -A prisma/migrations 2>/dev/null)" ]; then
    echo "📝 Running database migrations..."
    pnpm db:migrate --name init <<< "init" || echo "Migration may already exist"
else
    echo "✅ Migrations already exist"
fi

# Check if we need to seed
echo "🌱 Seeding database..."
pnpm db:seed || echo "Seed may have already run"

echo ""
echo "✅ Setup complete!"
echo ""
echo "Now start the servers:"
echo ""
echo "Terminal 1 - Backend:"
echo "  cd packages/backend && pnpm dev"
echo ""
echo "Terminal 2 - Frontend:"
echo "  cd packages/frontend && pnpm dev"
echo ""
echo "Then open: http://localhost:3000"
echo ""
