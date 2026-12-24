import 'dotenv/config';
import { db } from '../lib/db';
import { hashPassword } from '../lib/password';

async function main() {
  const [email, password, ...name] = process.argv.slice(2);
  if (!email?.includes('@') || !password || password.length < 8) {
    throw new Error('Pakai: npm run buat-pekerja -- email@toko.com KataSandi8+ "Nama"');
  }
  const data = { name: name.join(' ') || 'Pekerja', passwordHash: hashPassword(password), isActive: true, failedLogins: 0, lockedUntil: null };
  await db.staff.upsert({ where: { email: email.toLowerCase() }, create: { email: email.toLowerCase(), ...data }, update: data });
  console.log('Akun pekerja tersimpan:', email);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
