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
      group('SDK architecture', 'SDK 아키텍처', 'design/architecture', 'design/app', 'guide/lab', 'design/runtime', 'design/automation'),
      group('Data and integrations', '데이터와 연동', 'design/data', 'design/collaboration', 'design/interop', 'design/connections'),
      group('Distribution and recovery', '배포와 복구', 'design/releases', 'design/migrations'),
    ],
  })],
});
