"use client";

import Link from "next/link";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F6F2] text-[#141417] flex items-center justify-center px-4 py-12 font-sans antialiased">
        <main className="w-full max-w-xl bg-white border-2 border-[#141417] rounded-sm p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-1 bg-[#FDF0EC] text-[#6E1F0D] text-xs font-semibold rounded-sm">
              Internal server error
            </span>
            <span className="font-mono text-sm text-[#52525B]">HTTP 500</span>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              The portal hit an unexpected issue
            </h1>
            <p className="text-base text-[#52525B]">
              We could not complete your request right now. No technical details are exposed for your security. Please try again or return to the home page.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#D4D1C7]">
            <button
              type="button"
              onClick={() => reset?.()}
              className="min-h-[44px] px-5 py-2 bg-[#2635D4] text-white font-semibold rounded-sm hover:opacity-90"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="inline-flex items-center min-h-[44px] px-5 py-2 border-2 border-[#141417] text-[#141417] font-semibold rounded-sm hover:bg-[#ECEAE2]"
            >
              Go Home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
