export const metadata = { title: 'Anmelden · Streaminggott' };
export default async function Login({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  return (
    <form className="login" method="post" action="/api/login">
      <img src="/icons/icon-192.png" alt="" />
      <h1 style={{ margin: 0, fontSize: 32, letterSpacing: '-.02em' }}>Streaminggott</h1>
      <p className="cs" style={{ fontSize: 15 }}>Bitte gib dein App-Passwort ein.</p>
      <input type="password" name="password" autoComplete="current-password" placeholder="Passwort" aria-label="Passwort" required autoFocus />
      {f === 'falsch' && <p style={{ color: 'var(--red)', margin: '0 0 12px' }}>Das Passwort stimmt nicht.</p>}
      {f === 'nopw' && <p style={{ color: 'var(--red)', margin: '0 0 12px' }}>Es ist noch kein Passwort eingerichtet. Lege in Vercel die Variable APP_PASSWORD an und stelle die App neu bereit.</p>}
      <button type="submit">Anmelden</button>
    </form>
  );
}
