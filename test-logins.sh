#!/bin/bash

# Test Login Script for All User Roles
# This script tests login functionality for all user types

set -e

BASE_URL="${API_URL:-http://localhost:3001/api/v1}"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "Testing Login for All User Roles"
echo "=========================================="
echo ""

# Test users from seed data
declare -A USERS=(
  ["PLATFORM_ADMIN"]="admin@multipool.com:password123"
  ["POOL_MANAGER"]="manager@multipool.com:password123"
  ["ORIGINATOR"]="originator@multipool.com:password123"
  ["FUND_MANAGER"]="fundmanager@multipool.com:password123"
  ["INVESTOR"]="investor@multipool.com:password123"
)

# Test login for each role
test_login() {
  local role=$1
  local credentials=$2
  local email=$(echo $credentials | cut -d: -f1)
  local password=$(echo $credentials | cut -d: -f2)

  echo -n "Testing ${role} login... "
  
  response=$(curl -s -w "\n%{http_code}" -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"${email}\",\"password\":\"${password}\"}" 2>&1)
  
  http_code=$(echo "$response" | tail -n1)
  body=$(echo "$response" | sed '$d')
  
  if [ "$http_code" -eq 200 ]; then
    echo -e "${GREEN}✓ SUCCESS${NC}"
    
    # Extract role from response
    user_role=$(echo "$body" | grep -o '"role":"[^"]*"' | cut -d'"' -f4)
    has_access_token=$(echo "$body" | grep -q '"accessToken"' && echo "yes" || echo "no")
    has_refresh_token=$(echo "$body" | grep -q '"refreshToken"' && echo "yes" || echo "no")
    
    echo "  - Role in token: ${user_role}"
    echo "  - Access token: ${has_access_token}"
    echo "  - Refresh token: ${has_refresh_token}"
    echo ""
    
    return 0
  else
    echo -e "${RED}✗ FAILED (HTTP ${http_code})${NC}"
    echo "  Response: $body"
    echo ""
    return 1
  fi
}

# Test failed login
test_failed_login() {
  echo -n "Testing failed login (wrong password)... "
  
  response=$(curl -s -w "\n%{http_code}" -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@multipool.com","password":"wrongpassword"}' 2>&1)
  
  http_code=$(echo "$response" | tail -n1)
  
  if [ "$http_code" -eq 401 ]; then
    echo -e "${GREEN}✓ SUCCESS (correctly rejected)${NC}"
    echo ""
    return 0
  else
    echo -e "${RED}✗ FAILED (should return 401)${NC}"
    echo ""
    return 1
  fi
}

# Check if backend is running
echo "Checking backend availability..."
if ! curl -s -f "${BASE_URL}/health" > /dev/null 2>&1; then
  echo -e "${RED}Error: Backend is not running at ${BASE_URL}${NC}"
  echo "Please start the backend server first:"
  echo "  cd packages/backend && pnpm dev"
  exit 1
fi
echo -e "${GREEN}Backend is running${NC}"
echo ""

# Run tests
success_count=0
total_count=0

for role in "${!USERS[@]}"; do
  total_count=$((total_count + 1))
  if test_login "$role" "${USERS[$role]}"; then
    success_count=$((success_count + 1))
  fi
done

# Test failed login
total_count=$((total_count + 1))
if test_failed_login; then
  success_count=$((success_count + 1))
fi

# Summary
echo "=========================================="
echo "Test Summary"
echo "=========================================="
echo "Passed: ${success_count}/${total_count}"

if [ $success_count -eq $total_count ]; then
  echo -e "${GREEN}All tests passed!${NC}"
  exit 0
else
  echo -e "${RED}Some tests failed${NC}"
  exit 1
fi
