import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

// Turbopack starts a loader process per CPU core, about 90 MB each, which this site never keeps
// busy: on 16 cores, 4 compile it as fast and use 1.3 GB less. Set the variable to override it.
process.env.TURBO_TASKS_AVAILABLE_PARALLELISM ??= '4';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  reactStrictMode: true,
  agentRules: false,
  images: { unoptimized: true },
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

if (basePath) {
  config.basePath = basePath;
  config.assetPrefix = basePath;
}

export default withMDX(config);
