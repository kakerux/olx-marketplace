import { useEffect, useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import CategoryBar from '../components/CategoryBar';
import Breadcrumb from '../components/Breadcrumb';
import SearchFilters from '../components/SearchFilters';
import Pagination from '../components/Pagination';
import AdCard from '../components/AdCard';
import { errorClass } from '../components/formStyles';
import { API_URL } from '../config';
import { useSavedLocation } from '../utils/localStore';
import { findPath } from '../utils/categoryTree';
import { compact, formatPrice } from '../utils/format';

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  ['newest', 'Date Published'],
  ['price_asc', 'Price: Low to High'],
  ['price_desc', 'Price: High to Low'],
];
const WITHIN_LABEL = { 1: 'Last 24 hours', 7: 'Last 7 days', 30: 'Last 30 days' };
const SERVER_KEYS = ['q', 'category', 'minPrice', 'maxPrice', 'condition', 'within', 'sort', 'page'];

const Search = () => {
  const [params, setParams] = useSearchParams();
  const [location, setLocation] = useSavedLocation();
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ ads: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [facets, setFacets] = useState({ categories: null, places: null });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const values = {
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    condition: params.get('condition') || '',
    within: params.get('within') || '',
  };
  const sort = params.get('sort') || 'newest';
  const page = Math.max(parseInt(params.get('page'), 10) || 1, 1);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) next.delete(key);
      else next.set(key, value);
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    setParams(next);
    setLocation('');
  };

  useEffect(() => {
    axios
      .get(`${API_URL}/categories`)
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  const queryString = params.toString();
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    const query = Object.fromEntries(new URLSearchParams(queryString));
    const wanted = Object.fromEntries(SERVER_KEYS.filter((k) => query[k] !== undefined).map((k) => [k, query[k]]));

    axios
      .get(`${API_URL}/ads/search`, { params: compact({ ...wanted, limit: PAGE_SIZE, location }) })
      .then((res) => !ignore && setResult(res.data))
      .catch(() => !ignore && setError('Could not load ads. Check that the /ads route is mounted in your backend.'))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [queryString, location]);

  const facetKey = JSON.stringify(
    compact({ q, category, minPrice: values.minPrice, maxPrice: values.maxPrice, condition: values.condition, within: values.within, location })
  );
  useEffect(() => {
    let ignore = false;
    axios
      .get(`${API_URL}/ads/facets`, { params: JSON.parse(facetKey) })
      .then((res) => !ignore && setFacets({ categories: res.data.categories, places: res.data.locations }))
      .catch(() => !ignore && setFacets({ categories: null, places: null }));
    return () => {
      ignore = true;
    };
  }, [facetKey]);

  useEffect(() => {
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, [page]);

  // ---------- what to show ----------
  const path = (category && findPath(categories, category)) || [];
  const categoryName = path.length ? path[path.length - 1].name : '';

  const chips = [];
  if (categoryName) chips.push({ key: 'category', label: categoryName, remove: () => update({ category: '' }) });
  if (values.minPrice || values.maxPrice) {
    const label =
      values.minPrice && values.maxPrice
        ? `${formatPrice(values.minPrice)} to ${formatPrice(values.maxPrice)}`
        : values.minPrice
          ? `From ${formatPrice(values.minPrice)}`
          : `Up to ${formatPrice(values.maxPrice)}`;
    chips.push({ key: 'price', label, remove: () => update({ minPrice: '', maxPrice: '' }) });
  }
  if (values.condition) {
    chips.push({ key: 'condition', label: values.condition === 'new' ? 'New' : 'Used', remove: () => update({ condition: '' }) });
  }
  if (values.within) {
    chips.push({ key: 'within', label: WITHIN_LABEL[values.within] || `Last ${values.within} days`, remove: () => update({ within: '' }) });
  }
  if (location) chips.push({ key: 'location', label: `Near ${location}`, remove: () => setLocation('') });

  const { ads, total, pages } = result;
  const placeLabel = location || 'India';
  const subjectLabel = q ? `\u201C${q}\u201D` : categoryName || 'All';

  const heroHeading = q
    ? `Results for ${subjectLabel} in ${placeLabel}`
    : `Explore ${total > 0 ? `${total.toLocaleString('en-IN')} ` : ''}${subjectLabel} Ads for Sale in ${placeLabel}`;

  const resultsSubheading = loading
    ? 'Searching...'
    : `${total.toLocaleString('en-IN')} ${categoryName || 'ads'} near ${placeLabel}`;

  const crumbs = [
    { label: 'Home', to: '/home' },
    ...(path.length
      ? path.map((n) => ({ label: n.name, to: `/search?category=${n.slug}` }))
      : [{ label: q ? 'Search results' : 'All ads' }]),
  ];

  const pastTheEnd = !loading && !error && ads.length === 0 && total > 0;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />
      <CategoryBar tree={categories} />

      <main className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        <Breadcrumb items={crumbs} />

        {/* Page Hero Header */}
        <header className="mb-6">
          <h1 id="results-heading" className="text-[26px] leading-snug font-bold text-ink">
            {heroHeading}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted">
            Looking for {categoryName ? categoryName.toLowerCase() : 'great deals'} in {placeLabel}? Browse verified listings, compare prices, and chat directly with local sellers.
          </p>
        </header>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Left Filter Sidebar */}
          <div className={`${filtersOpen ? 'block' : 'hidden'} lg:block lg:w-[270px] lg:shrink-0 xl:w-[290px]`} id="filters-panel">
            <SearchFilters
              tree={categories}
              selectedSlug={category}
              values={values}
              location={location}
              counts={facets.categories}
              places={facets.places}
              onChange={update}
              onLocationChange={setLocation}
              onClear={clearAll}
              hasFilters={chips.length > 0}
            />
          </div>

          {/* Right Results Column */}
          <section className="min-w-0 flex-1" aria-labelledby="results-heading">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
              <p aria-live="polite" className="text-[15px] font-bold text-ink">
                {resultsSubheading}
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  aria-expanded={filtersOpen}
                  aria-controls="filters-panel"
                  className="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 text-xs font-bold lg:hidden"
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  Filters{chips.length > 0 ? ` (${chips.length})` : ''}
                </button>

                <div className="relative flex items-center gap-1.5 text-sm">
                  <label htmlFor="sort" className="text-xs font-extrabold tracking-wide text-ink uppercase">
                    Sort by :
                  </label>
                  <div className="relative inline-flex items-center">
                    <select
                      id="sort"
                      value={sort}
                      onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}
                      className="cursor-pointer appearance-none bg-transparent pr-6 pl-1 text-sm font-medium text-ink outline-none"
                    >
                      {SORT_OPTIONS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-0 text-ink" />
                  </div>
                </div>
              </div>
            </div>

            {chips.length > 0 && (
              <ul className="mb-4 flex flex-wrap gap-2" aria-label="Active filters">
                {chips.map((chip) => (
                  <li key={chip.key} className="flex items-center gap-1 rounded-full border border-line bg-tint py-1 pr-1 pl-3 text-xs font-medium text-ink">
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.remove}
                      aria-label={`Remove filter: ${chip.label}`}
                      className="grid size-5 cursor-pointer place-items-center rounded-full hover:bg-neutral-200"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {error && (
              <p role="alert" className={errorClass}>
                {error}
              </p>
            )}

            {!loading && !error && total === 0 && (
              <div className="rounded-lg border border-line bg-white p-8 text-center">
                <p className="text-lg font-bold">No ads found</p>
                <p className="mt-1 text-muted">Try different words, or remove some filters.</p>
                {(chips.length > 0 || q) && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="mt-4 min-h-11 cursor-pointer rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {pastTheEnd && (
              <div className="rounded-lg border border-line bg-white p-8 text-center">
                <p className="text-lg font-bold">There is no page {page}</p>
                <button
                  type="button"
                  onClick={() => update({ page: '' })}
                  className="mt-4 min-h-11 cursor-pointer rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
                >
                  Go to the first page
                </button>
              </div>
            )}

            <div aria-busy={loading} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {!loading && ads.map((ad) => <AdCard key={ad._id} ad={ad} />)}
            </div>

            {!loading && !error && <Pagination page={page} pages={pages} onPage={(n) => update({ page: n === 1 ? '' : String(n) })} />}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Search;           