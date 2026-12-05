/**
 * ServePilot AI - Demo User & Tenant Seeding Script
 * Creates two separate authenticated Supabase users:
 *   1. hyderabad@servepilot.demo (Owner of Hyderabad Kitchen)
 *   2. mumbai@servepilot.demo (Owner of Mumbai Kitchen)
 *
 * Usage: node scripts/seed-demo.mjs
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  {
    email: 'hyderabad@servepilot.demo',
    password: 'DemoUser#2026!',
    fullName: 'Arjun Reddy (Hyderabad Kitchen)',
    restaurantId: '11111111-1111-4111-8111-111111111111',
    role: 'Owner',
  },
  {
    email: 'mumbai@servepilot.demo',
    password: 'DemoUser#2026!',
    fullName: 'Priya Sharma (Mumbai Kitchen)',
    restaurantId: '22222222-2222-4222-8222-222222222222',
    role: 'Owner',
  },
];

async function main() {
  for (const demo of DEMO_USERS) {
    const { data: listData } = await supabase.auth.admin.listUsers();
    let user = listData?.users?.find((u) => u.email === demo.email);

    if (!user) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: demo.email,
        password: demo.password,
        email_confirm: true,
        user_metadata: { full_name: demo.fullName },
      });
      if (error) {
        console.error(`Failed creating ${demo.email}:`, error.message);
        continue;
      }
      user = data.user;
      console.log(`Created demo auth user: ${demo.email}`);
    } else {
      console.log(`Demo auth user exists: ${demo.email}`);
    }

    const { error: profErr } = await supabase.from('profiles').upsert({
      id: user.id,
      email: demo.email,
      full_name: demo.fullName,
      default_restaurant_id: demo.restaurantId,
    });
    if (profErr) {
      throw new Error(`Profiles upsert failed (did you run 001_initial_schema.sql & seed.sql?): ${profErr.message}`);
    }

    const { error: memErr } = await supabase.from('restaurant_members').upsert(
      {
        restaurant_id: demo.restaurantId,
        user_id: user.id,
        role: demo.role,
      },
      { onConflict: 'restaurant_id,user_id' }
    );
    if (memErr) {
      throw new Error(`Membership upsert failed: ${memErr.message}`);
    }
  }

  console.log('Demo users linked to their respective isolated restaurants.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
