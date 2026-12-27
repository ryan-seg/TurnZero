export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        tabletop: '#121418',
        card: '#1b1f26',
        cardElevated: '#232832',
        borderSubtle: '#252b35',
        ivory: '#f3f4f6',
        muted: '#9ca3af',
        amberPill: '#f59e0b',
        emeraldWin: '#10b981',
        pilotBlue: '#38bdf8',
        copilotOrange: '#fb923c',
        gotchaRose: '#f43f5e',
      },
      boxShadow: {
        tactile: '0 12px 32px -12px rgba(0, 0, 0, 0.72), 0 1px 2px rgba(255,255,255,0.04) inset',
      },
    },
  },
};
