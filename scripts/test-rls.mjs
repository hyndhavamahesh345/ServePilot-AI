/**
 * ServePilot AI - Multi-Tenant RLS & Storage Security Verification Script
 * Verifies:
 *   1. Restaurant A cannot see Restaurant B's invoices.
 *   2. Restaurant A cannot update Restaurant B's inventory.
 *   3. Unauthorized/cross-tenant users cannot access private invoice files.
 *
 * Usage: node scripts/test-rls.mjs
 */
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const idx = t.indexOf('=');
    if (idx > -1 && !process.env[t.slice(0, idx).trim()]) {
      process.env[t.slice(0, idx).trim()] = t.slice(idx + 1).trim();
    }
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.');
  process.exit(1);
}

const REST_MUM = '22222222-2222-4222-8222-222222222222';
const INVC_MUM_1 = '22222222-cccc-4222-8222-222222222201';
const INV_MUM_RICE = '22222222-bbbb-4222-8222-222222222201';

async function run() {
  const clientA = createClient(url, anonKey);
  const { error: loginErr } = await clientA.auth.signInWithPassword({
    email: 'hyderabad@servepilot.demo',
    password: 'DemoUser#2026!',
  });
  if (loginErr) throw new Error(`Login failed for Restaurant A: ${loginErr.message}`);

  // 1. Restaurant A cannot see Restaurant B's invoices
  const { data: crossInvoices } = await clientA
    .from('invoices')
    .select('id')
    .eq('restaurant_id', REST_MUM);
  if ((crossInvoices || []).length > 0) {
    throw new Error('SECURITY FAILURE: Restaurant A saw Restaurant B invoices!');
  }
  console.log('PASS: Restaurant A cannot see Restaurant B invoices.');

  // 2. Restaurant A cannot update Restaurant B's inventory
  const { data: updatedInv } = await clientA
    .from('inventory_items')
    .update({ available_quantity: 9999 })
    .eq('id', INV_MUM_RICE)
    .select();
  if ((updatedInv || []).length > 0) {
    throw new Error('SECURITY FAILURE: Restaurant A updated Restaurant B inventory!');
  }
  console.log('PASS: Restaurant A cannot update Restaurant B inventory.');

  // 3. Unauthenticated client cannot access private storage or invoices
  const anonClient = createClient(url, anonKey);
  const { data: anonInvoices } = await anonClient.from('invoices').select('id').eq('id', INVC_MUM_1);
  if ((anonInvoices || []).length > 0) {
    throw new Error('SECURITY FAILURE: Unauthenticated user accessed invoices!');
  }
  const { error: storageErr } = await anonClient.storage
    .from('invoices')
    .download(`${REST_MUM}/demo-ka-3310.pdf`);
  if (!storageErr) {
    throw new Error('SECURITY FAILURE: Unauthenticated user downloaded private storage file!');
  }
  console.log('PASS: Unauthorized users cannot access private invoice files.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
