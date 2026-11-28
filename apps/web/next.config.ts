import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The floating dev indicator covers the mobile bottom navigation.
  devIndicators: false,
  // useOffline keeps failed soft navigations and Server Actions pending until
  // the connection returns (see OfflineBanner); it does not need cacheComponents.
  experimental: { useOffline: true },
  async headers() {
    return [
      {
        // The worker must always be revalidated so a deploy takes over.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
