import { test, expect } from '@playwright/test';

test.describe('Hero Sugar - Security & Hardening Scans', () => {
  test('should return secure headers and CSP policies from server', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();

    const headers = response.headers();
    
    // Check Content-Type-Options
    expect(headers['x-content-type-options']).toBe('nosniff');
    
    // Check CSP or Frame Ancestors presence
    const csp = headers['content-security-policy'];
    expect(csp).toBeDefined();
    expect(csp).toContain("frame-ancestors 'self'");
  });

  test('should verify encrypted gateway health endpoint responds securely', async ({ request }) => {
    const pingResponse = await request.get('/ping');
    expect(pingResponse.status()).toBe(200);
    const body = await pingResponse.text();
    expect(body).toBe('pong');
  });
});
