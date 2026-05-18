import { describe, it, expect } from 'vitest';
import fs from 'fs';

describe('App health check', () => {
  it('should pass a sanity test', () => {
    expect(1 + 1).toBe(2);
  });

  it('should have .env.example with required variables', () => {
    const envExample = fs.readFileSync('.env.example', 'utf-8');
    const requiredVars = [
      'JWT_ACCESS_SECRET',
      'JWT_REFRESH_SECRET',
      'DB_HOST',
      'DB_NAME',
      'NODE_ENV',
      'PORT',
    ];
    for (const v of requiredVars) {
      expect(envExample).toContain(v);
    }
  });
});
