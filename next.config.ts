import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
  // msedge-tts usa ws/bufferutil de forma dinámica; debe cargarse como paquete
  // nativo de Node en el servidor en lugar de empaquetarse con webpack.
  serverExternalPackages: ["msedge-tts"],
};

export default nextConfig;
