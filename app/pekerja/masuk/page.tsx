import { login } from '../actions';

export const metadata = { title: 'Masuk Pekerja', robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  const { gagal } = await searchParams;
  return (
    <main className="wrap max-w-sm py-16">
      <h1 className="title">Masuk pekerja</h1>
      {gagal && <p className="mt-3 text-sm text-brand">Email atau kata sandi salah. Setelah 5 kali gagal, akun dikunci 15 menit.</p>}
      <form action={login} className="mt-6 grid gap-3">
        <input className="field" type="email" name="email" placeholder="Email" aria-label="Email" required />
        <input className="field" type="password" name="password" placeholder="Kata sandi" aria-label="Kata sandi" required />
        <button className="btn">Masuk</button>
      </form>
    </main>
  );
}
