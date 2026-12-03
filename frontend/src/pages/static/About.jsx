export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Our Story</p>
      <h1 className="mt-2 font-display text-4xl font-bold">About Mahesh Organics</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-gray-500 dark:text-gray-300">
        <p>Mahesh Organics was born from a simple belief: the oil we cook with every day should be pure.
          From Thoothukudi, Tamil Nadu, we press our oils the traditional way — slowly, in wooden chekku —
          so they keep their natural taste, aroma and nutrition.</p>
        <p>From wood-pressed groundnut and gingelly (sesame) oil to cold-pressed coconut oil, every bottle in
          our store is made from quality seeds and copra, with no refining, bleaching or preservatives.</p>
        <p>We're a family business with a big heart — committed to purity, honest pricing, and bringing
          healthy, traditional oils back to every kitchen.</p>
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {[['50k+', 'Happy Customers'], ['100%', 'Chemical-Free'], ['4.8★', 'Average Rating']].map(([n, l]) => (
          <div key={l} className="card p-6 text-center">
            <p className="font-display text-3xl font-bold text-gold">{n}</p>
            <p className="mt-1 text-sm text-gray-400">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
