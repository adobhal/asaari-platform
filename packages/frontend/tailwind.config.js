/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0a0e14',
        surface: '#131920',
        'surface-elevated': '#1a222d',
        border: '#263244',
        text: '#e6edf3',
        'text-soft': '#b1bac4',
        muted: '#7d8590',
        accent: '#238636',
        'accent-hover': '#2ea043',
        success: '#3fb950',
        danger: '#f85149',
        senior: '#58a6ff',
        mezzanine: '#a371f7',
        junior: '#d29922',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '10px',
        sm: '6px',
      },
      fontSize: {
        'hero': '1.5rem',
        'card-heading': '1.05rem',
        'body': '0.875rem',
        'small': '0.75rem',
        'tiny': '0.68rem',
      },
      maxWidth: {
        container: '980px',
      },
      transitionDuration: {
        fast: '150ms',
        base: '200ms',
      },
    },
  },
  plugins: [],
};
