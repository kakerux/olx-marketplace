// FrontEnd/src/components/CategoryCarousel.jsx
// One row of category tiles that scrolls sideways. The arrows at the right end move it.
// <CategoryCarousel categories={categories} />   (categories = the list from GET /categories)

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CategoryImage from './CategoryImage';

const arrowClass =
  'grid size-9 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink';

const CategoryCarousel = ({ categories }) => {
  const scroller = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  // work out whether there is more to see on either side
  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    update();
    const el = scroller.current;
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (observer && el) observer.observe(el);
    return () => {
      window.removeEventListener('resize', update);
      if (observer) observer.disconnect();
    };
  }, [update, categories.length]);

  const scrollPage = (direction) => {
    const el = scroller.current;
    el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 200), behavior: 'smooth' });
  };

  const everythingFits = atStart && atEnd; // no arrows needed

  return (
    <section aria-labelledby="browse-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="browse-heading" className="text-lg font-medium">
          Browse categories
        </h2>

        {!everythingFits && (
          <div className="flex gap-2">
            <button type="button" onClick={() => scrollPage(-1)} disabled={atStart} aria-label="Scroll categories left" className={arrowClass}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scrollPage(1)} disabled={atEnd} aria-label="Scroll categories right" className={arrowClass}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scroller}
        onScroll={update}
        className="flex snap-x gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((c) => (
          <Link
            key={c._id}
            to={`/search?category=${c.slug}`}
            className="group flex w-[104px] shrink-0 snap-start flex-col items-center gap-2 text-center"
          >
            <span className="grid size-[88px] place-items-center overflow-hidden rounded-xl bg-tint text-brand transition group-hover:shadow-[0_8px_20px_-14px_rgba(26,36,51,0.6)] group-hover:ring-1 group-hover:ring-brand">
              <CategoryImage slug={c.slug} />
            </span>
            <span className="text-[13px] leading-snug text-balance text-ink">{c.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoryCarousel;