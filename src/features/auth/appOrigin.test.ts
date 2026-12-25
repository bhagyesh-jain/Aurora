import { describe, expect, it } from 'vitest';
import { corsHeaders, reply, validateAppOrigin } from '../../../supabase/functions/_shared/http.ts';

describe('Edge Function APP_ORIGIN validation', () => {
  it('rejects missing, blank, malformed, credential-bearing, or path-bearing values', () => {
    expect(validateAppOrigin(undefined)).toBeNull();
    expect(validateAppOrigin('')).toBeNull();
    expect(validateAppOrigin('not an origin')).toBeNull();
    expect(validateAppOrigin('https://user:password@example.test')).toBeNull();
    expect(validateAppOrigin('https://example.test/path')).toBeNull();
    expect(validateAppOrigin('https://example.test/?next=other')).toBeNull();
  });
  it('accepts explicit loopback HTTP for local development', () => {
    expect(validateAppOrigin('http://localhost:5173')).toBe('http://localhost:5173');
    expect(validateAppOrigin('http://127.0.0.1:3000/')).toBe('http://127.0.0.1:3000');
    expect(validateAppOrigin('http://example.test')).toBeNull();
  });
  it('accepts HTTPS production origins and normalizes a trailing slash', () => {
    expect(validateAppOrigin('https://aurora.example')).toBe('https://aurora.example');
    expect(validateAppOrigin('https://aurora.example/')).toBe('https://aurora.example');
  });
  it('always uses the validated configured origin for CORS and returns safe config errors', async () => {
    const configured = validateAppOrigin('https://aurora.example')!;
    expect(corsHeaders(configured)['Access-Control-Allow-Origin']).toBe(configured);
    const response = reply({ error: 'service_configuration' }, 503);
    expect(response.status).toBe(503);
    expect(await response.text()).toBe('{"error":"service_configuration"}');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});
