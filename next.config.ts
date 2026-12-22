import type { NextConfig } from "next";

const securityHeaders = [
  // Prevent MIME-type sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Block framing (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  // Limit referrer to same origin
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Disable unnecessary browser features
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // CSP: restrict where the browser can load resources and send data.
  // unsafe-inline is required for Next.js App Router hydration scripts and
  // Tailwind/framer-motion inline styles until nonce-based CSP is wired up.
  // connect-src limits which hosts JS can fetch/XHR to — the key guard
  // against prompt-injection exfiltration to attacker-controlled servers.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      // Supabase REST + realtime WebSocket
      `connect-src 'self' https://*.supabase.co wss://*.supabase.co`,
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

// Transfer Watch reads student exports entirely in the browser. Same policy as the
// rest of the site, but connect-src 'none' so the page cannot send data anywhere.
// Next.js applies the LAST matching rule for a header key, so this rule must come
// after the site-wide one and carry the full policy (it replaces, not merges).
const transferWatchCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

const nextConfig: NextConfig = {
  experimental: {
    // Suppress middleware deprecation warning for now
    // Will migrate to proxy in future update
  },
  async headers() {
    return [
      {
        // Apply to all routes
        source: "/(.*)",
        headers: securityHeaders,
      },
      // Production only: the dev server needs a live-reload connection (and eval),
      // which connect-src 'none' blocks, leaving the page non-interactive locally.
      ...(process.env.NODE_ENV === "production"
        ? [{ source: "/transfer-watch", headers: [{ key: "Content-Security-Policy", value: transferWatchCsp }] }]
        : []),
    ];
  },
  async redirects() {
    // The site is Transfer Watch only. Removed and offline pages send visitors home.
    // Not permanent, so browsers don't cache it. Redirects run before middleware, so no portal code executes.
    // The student portal code is kept in the repo (src/app/dashboard, onboarding, admin, auth) but unreachable.
    return [
      { source: "/pricing", destination: "/", permanent: false },
      { source: "/dashboard/:path*", destination: "/", permanent: false },
      { source: "/onboarding/:path*", destination: "/", permanent: false },
      { source: "/admin/:path*", destination: "/", permanent: false },
      { source: "/auth/callback", destination: "/", permanent: false },
    ];
  },
  async rewrites() {
    // Every API route belonged to the offline student portal (chat, essays, matches, school data).
    // Rewrite them all to a path with no route so they return 404 and no handler (or paid AI call) runs.
    // Remove this rule before adding any new API route the public site needs.
    return {
      beforeFiles: [{ source: "/api/:path*", destination: "/__offline" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
