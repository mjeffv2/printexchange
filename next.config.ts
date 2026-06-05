import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // bcryptjs is a pure-JS dependency used in server actions / route handlers.
  serverExternalPackages: ["bcryptjs"],
};

export default nextConfig;
