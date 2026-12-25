import type { NextConfig } from 'next';

// Статическая сборка для GitHub Pages: сайт живёт в папке /smog. На своём домене или Vercel задайте BASE_PATH="".
const basePath = process.env.BASE_PATH ?? '/smog';
const config: NextConfig = { output: 'export', basePath, trailingSlash: true, env: { NEXT_PUBLIC_BASE_PATH: basePath } };
export default config;
