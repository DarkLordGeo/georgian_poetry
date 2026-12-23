import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The search and works routes read the archive from disk at request time.
  outputFileTracingIncludes: {
    "/search": ["./content/*.json", "./content/works/**", "./content/catalog/**"],
    "/works": ["./content/*.json", "./content/works/**"],
    "/authors/[author]/[work]": ["./content/*.json", "./content/works/**", "./content/catalog/**"],
    "/poets/[[...path]]": ["./content/*.json", "./content/works/**", "./content/catalog/**"],
    "/pages/[[...path]]": ["./content/*.json", "./content/works/**"],
    "/users/[[...path]]": ["./content/*.json", "./content/works/**"],
    "/random": ["./content/*.json", "./content/works/**"],
    "/": ["./content/*.json", "./content/works/**"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default config;
