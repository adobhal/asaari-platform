#!/bin/bash

# Script to start Docker, wait for it to be ready, then run tests

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "=========================================="
echo "Starting Docker and Running Role Tests"
echo "=========================================="
echo ""

# Check if Docker is already running
if docker info > /dev/null 2>&1; then
  echo -e "${GREEN}✓ Docker is already running${NC}"
else
  echo -e "${YELLOW}⚠ Docker is not running. Attempting to start...${NC}"
  
  # Try to start Docker Desktop on macOS
  if [[ "$OSTYPE" == "darwin"* ]]; then
    open -a Docker 2>/dev/null || echo -e "${RED}✗ Could not start Docker Desktop automatically${NC}"
    echo -e "${YELLOW}Please start Docker Desktop manually and wait for it to be ready${NC}"
  else
    echo -e "${RED}✗ Please start Docker Desktop manually${NC}"
  fi
  
  echo ""
  echo "Waiting for Docker to be ready..."
  
  # Wait up to 60 seconds for Docker to start
  max_attempts=60
  attempt=0
  
  while [ $attempt -lt $max_attempts ]; do
    if docker info > /dev/null 2>&1; then
      echo -e "${GREEN}✓ Docker is ready!${NC}"
      break
    fi
    attempt=$((attempt + 1))
    echo -n "."
    sleep 1
  done
  
  if [ $attempt -eq $max_attempts ]; then
    echo ""
    echo -e "${RED}✗ Docker did not start within 60 seconds${NC}"
    echo "Please start Docker Desktop manually and run this script again"
    exit 1
  fi
fi

echo ""
echo "=========================================="
echo "Starting Docker Containers"
echo "=========================================="
echo ""

# Start docker-compose
cd "$(dirname "$0")"
docker-compose down 2>/dev/null || true
docker-compose up -d

echo ""
echo "Waiting for PostgreSQL to be ready..."
sleep 5

# Wait for PostgreSQL to be ready
max_attempts=30
attempt=0

while [ $attempt -lt $max_attempts ]; do
  if docker-compose exec -T db pg_isready -U multipool > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PostgreSQL is ready!${NC}"
    break
  fi
  attempt=$((attempt + 1))
  echo -n "."
  sleep 1
done

if [ $attempt -eq $max_attempts ]; then
  echo ""
  echo -e "${RED}✗ PostgreSQL did not become ready${NC}"
  exit 1
fi

echo ""
echo "=========================================="
echo "Setting up Database"
echo "=========================================="
echo ""

# Push schema
cd packages/backend
echo "Pushing database schema..."
pnpm prisma db push --skip-generate || {
  echo -e "${RED}✗ Failed to push schema${NC}"
  exit 1
}

echo ""
echo "Seeding database..."
pnpm prisma db seed || {
  echo -e "${RED}✗ Failed to seed database${NC}"
  exit 1
}

echo ""
echo "=========================================="
echo "Running Role Tests"
echo "=========================================="
echo ""

# Run tests
echo "1. Running role permissions test (no DB required)..."
pnpm test --run src/api/__tests__/role-permissions.test.ts

echo ""
echo "2. Running authentication integration tests..."
pnpm test --run src/api/__tests__/auth.integration.test.ts || {
  echo -e "${YELLOW}⚠ Some auth tests may have failed. Check output above.${NC}"
}

echo ""
echo "3. Running RBAC integration tests..."
pnpm test --run src/api/__tests__/rbac.integration.test.ts || {
  echo -e "${YELLOW}⚠ Some RBAC tests may have failed. Check output above.${NC}"
}

echo ""
echo "4. Running end-to-end role tests..."
pnpm test --run src/api/__tests__/end-to-end-role-test.test.ts || {
  echo -e "${YELLOW}⚠ Some end-to-end tests may have failed. Check output above.${NC}"
}

echo ""
echo "=========================================="
echo "Testing Logins via API"
echo "=========================================="
echo ""

# Check if backend is running
cd ../..
if curl -s -f http://localhost:3001/api/v1/health > /dev/null 2>&1; then
  echo "Backend is running. Testing logins..."
  ./test-logins.sh || {
    echo -e "${YELLOW}⚠ Login tests may have failed. Is backend running?${NC}"
  }
else
  echo -e "${YELLOW}⚠ Backend is not running on port 3001${NC}"
  echo "Start backend with: cd packages/backend && pnpm dev"
fi

echo ""
echo "=========================================="
echo "Test Summary"
echo "=========================================="
echo ""
echo -e "${GREEN}✓ Docker containers started${NC}"
echo -e "${GREEN}✓ Database schema pushed${NC}"
echo -e "${GREEN}✓ Database seeded${NC}"
echo -e "${GREEN}✓ Tests completed${NC}"
echo ""
echo "Review the output above for any test failures."
echo ""
