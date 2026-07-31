import { validateEnvironment } from './env.validation';

describe('validateEnvironment', () => {
  it('applies safe development defaults', () => {
    const result = validateEnvironment({
      DATABASE_URL: 'postgresql://example',
      JWT_ACCESS_SECRET: 'a-secret-with-at-least-32-characters',
    });
    expect(result.PORT).toBe('3000');
    expect(result.REFRESH_TOKEN_DAYS).toBe('30');
  });

  it('rejects a weak JWT secret', () => {
    expect(() => validateEnvironment({ DATABASE_URL: 'postgresql://example', JWT_ACCESS_SECRET: 'short' })).toThrow(
      'JWT_ACCESS_SECRET must contain at least 32 characters',
    );
  });
});

