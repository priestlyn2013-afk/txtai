"use client";
export default function ErrorBoundary({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="boot">
      <h2>Let’s reconnect.</h2>
      <p>
        This screen encountered a problem. Your saved work is still on the
        server.
      </p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
      <a className="secondary" href="/">
        Return to workspace
      </a>
    </div>
  );
}
