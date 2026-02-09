#!/bin/bash

# Start Multi-Pool Securitization Platform
# This script starts Docker services, backend, and frontend

set -e

echo "🚀 Starting Multi-Pool Securitization Platform..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    echo "   Then run this script again."
    exit 1
fi

# Start Docker services (PostgreSQL)
echo "📦 Starting Docker services (PostgreSQL)..."
cd "$(dirname "$0")"
docker-compose up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 3

# Check if database is ready
until docker-compose exec -T db pg_isready -U postgres > /dev/null 2>&1; do
    echo "   Waiting for database..."
    sleep 1
done
echo "✅ Database is ready"
echo ""

# Start backend server
echo "🔧 Starting backend server (port 3001)..."
cd packages/backend
pnpm dev &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
echo ""

# Wait a bit for backend to start
sleep 3

# Start frontend server
echo "🎨 Starting frontend server (port 3000)..."
cd ../frontend
pnpm dev &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
echo ""

# Wait for servers to start
sleep 5

echo "✅ Application is starting!"
echo ""
echo "📍 Access the application at:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3001/api/v1"
echo ""
echo "📊 Test users (from seed):"
echo "   - admin@multipool.com / password123 (Platform Admin)"
echo "   - manager@multipool.com / password123 (Pool Manager)"
echo "   - investor@multipool.com / password123 (Investor)"
echo ""
echo "🛑 To stop the servers:"
echo "   - Press Ctrl+C"
echo "   - Or run: kill $BACKEND_PID $FRONTEND_PID"
echo "   - And: docker-compose down"
echo ""
echo "⏳ Servers are running in the background..."
echo "   Check the terminal output above for any errors."
echo ""

# Keep script running
wait
