/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // Schon besuchte Bereiche 60 Sekunden lang sofort wieder zeigen (nach Änderungen wird ohnehin neu geladen).
    staleTimes: { dynamic: 60, static: 300 },
  },
};
export default nextConfig;
