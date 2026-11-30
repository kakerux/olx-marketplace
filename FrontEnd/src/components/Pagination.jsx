// FrontEnd/src/components/Pagination.jsx
// Previous  1 2 ... 9 10  Next
// <Pagination page={2} pages={10} onPage={(n) => ...} />

import { ChevronLeft, ChevronRight } from 'lucide-react';

// which page numbers to show: the first two, the last two, and the ones around the current page
const pageList = (page, pages) => {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const wanted = [1, 2, pages - 1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages);
  const sorted = [...new Set(wanted)].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
};

const base =
  'grid min-h-10 min-w-10 cursor-pointer place-items-center rounded-lg border px-3 text-sm font-medium transition';

const Pagination = ({ page, pages, onPage }) => {
  if (pages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className={`${base} border-line bg-white text-ink hover:border-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>

      {pageList(page, pages).map((n, i) =>
        n === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
            &hellip;
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onPage(n)}
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            className={`${base} ${n === page ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand'}`}
          >
            {n}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
        className={`${base} border-line bg-white text-ink hover:border-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
};

export default Pagination;