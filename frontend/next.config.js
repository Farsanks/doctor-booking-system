/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Allow dicebear SVG avatars and unsplash photos
    remotePatterns: [
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    // SVGs from dicebear are served as data — disable optimization for them
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

module.exports = nextConfig;
