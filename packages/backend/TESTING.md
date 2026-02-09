# Testing Guide

## Overview

This project uses [Vitest](https://vitest.dev/) for unit testing. Tests are located alongside source files in `__tests__` directories.

## Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test --watch

# Run tests with coverage
pnpm test:coverage

# Run tests with UI
pnpm test:ui
```

## Test Structure

Tests follow this structure:
```
src/
  services/
    __tests__/
      subscription.service.test.ts
      securitization.service.test.ts
      auth.service.test.ts
  utils/
    __tests__/
      errors.test.ts
```

## Writing Tests

### Example Test Structure

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ServiceClass } from '../service.js';

describe('ServiceClass', () => {
  let service: ServiceClass;

  beforeEach(() => {
    service = new ServiceClass();
    vi.clearAllMocks();
  });

  describe('methodName', () => {
    it('should do something', async () => {
      // Arrange
      const input = { ... };
      
      // Act
      const result = await service.methodName(input);
      
      // Assert
      expect(result).toBeDefined();
    });
  });
});
```

## Mocking

We use Vitest's `vi.mock()` for mocking dependencies:

```typescript
vi.mock('../../config/database.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));
```

## Test Coverage Goals

- **Critical Services:** 80%+ coverage
- **Utilities:** 90%+ coverage
- **Repositories:** 70%+ coverage
- **Overall:** 75%+ coverage

## Current Test Coverage

Run `pnpm test:coverage` to see current coverage report.

## Important Notes

1. **Database Tests:** Use mocked Prisma client, not real database
2. **Transaction Tests:** Mock `$transaction` to test transaction logic
3. **Error Tests:** Test all error paths and edge cases
4. **Async Tests:** Always use `async/await` for async operations

## Running Specific Tests

```bash
# Run tests matching pattern
pnpm test subscription

# Run tests in specific file
pnpm test subscription.service.test.ts
```
