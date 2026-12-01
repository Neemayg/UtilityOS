import Link from "next/link";
export default function NotFound() {
  return (
    <main className="page center-page">
      <h1>Page not found</h1>
      <p className="muted">That address doesn&apos;t match any UtilityOS page.</p>
      <p><Link className="btn btn-primary" href="/">Go to all tools</Link></p>
    </main>
  );
}
