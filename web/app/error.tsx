"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset(): void }) {
  useEffect(() => { console.error("[UtilityOS]", error); }, [error]);
  return (
    <main className="page center-page">
      <h1>Something went wrong</h1>
      <p className="muted">This page hit an unexpected problem. Your files were not sent anywhere.</p>
      <p className="row-actions center"><button type="button" className="btn btn-primary" onClick={reset}>Try again</button><Link className="btn btn-secondary" href="/">All tools</Link></p>
    </main>
  );
}
