import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const group = (label, ko, ...items) => ({ label, translations: { ko }, items });

export default defineConfig({
  site: 'https://langboard.github.io',
  base: '/sdk-docs',
  trailingSlash: 'always',
  integrations: [starlight({
    title: 'Langboard SDK', components: { Hero: './src/components/Home.astro' },
    logo: { src: './public/mark.svg' },
    favicon: '/mark.svg',
    social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Langboard/sdk-docs' }],
    defaultLocale: 'root',
    locales: { root: { label: 'English', lang: 'en' }, ko: { label: '한국어', lang: 'ko' } },
    customCss: ['./src/styles/site.css'],
    sidebar: [
      group('Build a panel · 0.2.7', '패널 만들기 · 0.2.7', 'guide/start', 'guide/session', 'guide/connect'),
      group('Platform design', '플랫폼 설계', 'guide/lab', 'design/app', 'design/runtime', 'design/data', 'design/interop', 'design/releases', 'design/migrations'),
    ],
  })],
});
