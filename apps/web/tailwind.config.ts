import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        obsidian: '#0a0a0e',
        cardDark: '#17171c',
        tileDark: '#1c1c21',
        lavender: '#c5c4ff',
        limeAura: '#8fd65b',
        amberAura: '#f3b54a',
        cyanAura: '#4fd1c5',
        coralAura: '#ff6b4a',
      },
    },
  },
  plugins: [],
};

export default config;
