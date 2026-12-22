export default function AuthShell({ title, intro, error, notice, children }: { title: string; intro?: string; error?: string; notice?: string; children: React.ReactNode }) {
  return (
    <div className="wrap"><section className="sec authbox">
      <h1 style={{ fontSize: 34, marginBottom: 6 }}>{title}</h1>
      {intro && <p className="sub">{intro}</p>}
      {error && <p className="msg err" role="alert">{error}</p>}
      {notice && <p className="msg ok" role="status">{notice}</p>}
      {children}
    </section></div>
  );
}
