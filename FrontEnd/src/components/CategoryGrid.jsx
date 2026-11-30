// FrontEnd/src/components/CategoryGrid.jsx
// The category tiles: a plain grid that wraps onto new rows (no scrolling, no arrows).
// 8 per row on wide screens, fewer on smaller ones.
// <CategoryGrid categories={categories} />   (categories = the list from GET /categories)

import { Link } from 'react-router-dom';
import CategoryImage from './CategoryImage';

const CategoryGrid = ({ categories }) => (
  <section aria-labelledby="browse-heading">
    <h2 id="browse-heading" className="sr-only">
      Browse categories
    </h2>

    <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
      {categories.map((c) => (
        <Link
          key={c._id}
          to={`/search?category=${c.slug}`}
          className="group flex flex-col items-center gap-2 text-center"
        >
          <span className="grid aspect-square w-full max-w-[96px] place-items-center overflow-hidden rounded-xl bg-tint text-brand transition group-hover:shadow-[0_8px_20px_-14px_rgba(26,36,51,0.6)] group-hover:ring-1 group-hover:ring-brand">
            <CategoryImage slug={c.slug} />
          </span>
          <span className="text-[13px] leading-snug text-balance text-ink">{c.name}</span>
        </Link>
      ))}
    </div>
  </section>
);

export default CategoryGrid;