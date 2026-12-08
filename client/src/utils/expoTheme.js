// Per-category color themes for expos. Classes are literal strings so
// Tailwind's content scanner picks them up at build time.
export const expoThemes = {
  Technology: { gradient: 'from-violet-600 via-indigo-600 to-blue-600', soft: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  Healthcare: { gradient: 'from-rose-500 via-pink-500 to-red-500', soft: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  Education: { gradient: 'from-amber-400 via-orange-500 to-amber-600', soft: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  Manufacturing: { gradient: 'from-slate-500 via-slate-600 to-slate-700', soft: 'bg-slate-100 text-slate-700', dot: 'bg-slate-500' },
  Finance: { gradient: 'from-emerald-500 via-teal-500 to-cyan-600', soft: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  Retail: { gradient: 'from-fuchsia-500 via-purple-500 to-indigo-500', soft: 'bg-fuchsia-50 text-fuchsia-700', dot: 'bg-fuchsia-500' },
  Automotive: { gradient: 'from-sky-500 via-blue-600 to-indigo-700', soft: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  Other: { gradient: 'from-brand to-navy', soft: 'bg-brand-50 text-brand-700', dot: 'bg-brand' },
};

export const expoTheme = (category) => expoThemes[category] || expoThemes.Other;
