/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  theme: {
    extend: {
      colors: {
        soc: {
          bg: '#080F1C',
          card: '#111C2E',
          surface: '#172337',
          elevated: '#1C2A42',
          border: '#253248',
          'border-strong': '#334663',
          blue: '#3B82F6',
          'blue-hover': '#2563EB',
          critical: '#EF4444',
          warning: '#F59E0B',
          success: '#10B981',
          text: '#F1F5F9',
          muted: '#94A3B8',
          dim: '#64748B'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'Courier New', 'monospace']
      },
      boxShadow: {
        soc: '0 1px 2px 0 rgba(0, 0, 0, 0.35), 0 4px 14px -4px rgba(0, 0, 0, 0.35)',
        'soc-lg': '0 18px 40px -12px rgba(0, 0, 0, 0.65)',
      }
    },
  },
  plugins: [],
};
