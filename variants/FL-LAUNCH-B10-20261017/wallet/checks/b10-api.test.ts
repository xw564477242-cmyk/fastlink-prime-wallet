import { test, expect } from 'bun:test';
import { backendApi } from '../src/lib/backend-api';
Object.assign(globalThis, { document: { cookie: '' } });
test('register and card reads reach the existing client contract through an offline transport', async () => {
  const old = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (url: unknown, options: RequestInit) => {
    calls.push(`${options.method ?? 'GET'} ${url}`);
    if (String(url).endsWith('/auth/register')) return new Response(JSON.stringify({actorId:'user_A',tenantId:'tenant_A',customerId:'user_A',environment:'TEST'}));
    return new Response(JSON.stringify({cards:[{id:'card_A',type:'VIRTUAL',status:'PENDING',last4:'0000',currency:'USD',alias:'B10 synthetic',availableBalanceMinor:'0'}],nextCursor:null}));
  }) as typeof fetch;
  try {
    expect((await backendApi.register({tenantId:'tenant_A',email:'b10@example.invalid',password:'SYNTHETIC_OFFLINE_ONLY'})).actorId).toBe('user_A');
    expect((await backendApi.listCards()).cards[0].cardId).toBe('card_A');
    expect(calls).toEqual(['POST /api/v1/auth/register','GET /api/v1/cards?limit=20']);
  } finally {globalThis.fetch=old;}
});
test('card creation is blocked before transport; no real Provider fallback', async () => {
  let calls = 0;
  const old = globalThis.fetch;
  globalThis.fetch = (async () => {calls++; throw new Error('UNEXPECTED_TRANSPORT');}) as typeof fetch;
  try {
    await expect(backendApi.createVirtualCard({currency:'USD'},'caaa79cf-95ad-5e6f-a221-0faf65b18057')).rejects.toThrow('Provider');
    expect(calls).toBe(0);
  } finally {globalThis.fetch=old;}
});
