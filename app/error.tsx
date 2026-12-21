"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap"><section className="sec"><h2>Something went wrong</h2><p>The projects couldn't be loaded. Check your connection, then try again.</p><button className="btn" onClick={reset}>Try again</button></section></div>;
}
