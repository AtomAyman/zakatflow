import type { NextConfig } from "next";

/** Only the production deployment may be indexed (see src/lib/seo.ts). */
const indexable =
  process.env.SEO_ALLOW_INDEXING === "1" ||
  (process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.NODE_ENV === "production");

const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  async headers() {
    return [
      // The signed-in app and the API never belong in search results, even if linked to.
      { source: "/dashboard/:path*", headers: noindex },
      { source: "/api/:path*", headers: noindex },
      // Previews and staging: nothing is indexed, including files and images.
      ...(indexable ? [] : [{ source: "/:path*", headers: noindex }]),
    ];
  },
};

export default nextConfig;
