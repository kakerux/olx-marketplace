import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { findPath } from '../utils/categoryTree';

const WITHIN = [['', 'Any time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];

const inputClass =
  'min-h-10 w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 text-[14px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand';
const smallButton =
  'min-h-10 shrink-0 cursor-pointer rounded bg-brand px-4 text-sm font-bold text-white border border-transparent hover:bg-white hover:text-black hover:border-black';

// a list that scrolls inside the column, with a slim dark scrollbar
const scrollBox =
  'relative max-h-[280px] overflow-y-auto pr-2 [scrollbar-width:thin] [scrollbar-color:#4b5563_#f3f4f6]';

const indent = ['pl-2', 'pl-6', 'pl-10', 'pl-14'];
const format = (n) => Number(n).toLocaleString('en-IN');
const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ads in a category plus everything under it
const totalFor = (node, counts) =>
  (counts[node._id] || 0) + node.children.reduce((sum, child) => sum + totalFor(child, counts), 0);

// keep the chosen row in view when the list opens
const centerSelected = (box) => {
  const row = box?.querySelector('[aria-current="true"]');
  if (box && row) box.scrollTop = Math.max(0, row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2);
};

// one line in a list: "Spare Parts (35)"
const Row = ({ label, count, selected, inPath = false, depth = 0, showDash = false, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={selected ? 'true' : undefined}
    className={`flex w-full cursor-pointer items-baseline gap-1.5 rounded-sm py-2 pr-3 text-left text-[14px] transition ${
      indent[Math.min(depth, indent.length - 1)]
    } ${
      selected
        ? 'bg-[#e6f0ff] font-bold text-ink'
        : inPath
          ? 'font-medium text-muted hover:bg-neutral-50 hover:text-ink'
          : 'text-ink/85 hover:bg-neutral-50 hover:text-ink'
    }`}
  >
    {showDash && (
      <span aria-hidden="true" className="text-ink">
        &mdash;
      </span>
    )}
    <span>{label}</span>
    {count !== null && count !== undefined && (
      <span className={selected ? 'font-bold text-ink' : 'font-normal text-muted'}>
        ({format(count)})
      </span>
    )}
  </button>
);

const CategoryList = ({ nodes, pathIds, selectedSlug, counts, onPick, depth = 0 }) => (
  <ul>
    {nodes.map((node) => {
      const isSelected = node.slug === selectedSlug;
      const isAncestor = pathIds.includes(node._id) && !isSelected;
      return (
        <li key={node._id}>
          <Row
            label={node.name}
            count={isAncestor ? null : counts ? totalFor(node, counts) : null}
            selected={isSelected}
            inPath={isAncestor}
            showDash={isAncestor && node.children.length > 0}
            depth={depth}
            onClick={() => onPick(node.slug)}
          />
          {pathIds.includes(node._id) && node.children.length > 0 && (
            <CategoryList
              nodes={node.children}
              pathIds={pathIds}
              selectedSlug={selectedSlug}
              counts={counts}
              onPick={onPick}
              depth={depth + 1}
            />
          )}
        </li>
      );
    })}
  </ul>
);

// a block with an uppercase title and an arrow that folds it away
const FilterSection = ({ id, title, topBorder = true, children }) => {
  const [open, setOpen] = useState(true);
  return (
    <section aria-labelledby={`${id}-title`} className={`${topBorder ? 'border-t border-line pt-5' : ''} pb-5`}>
      <h3 id={`${id}-title`}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className="flex w-full cursor-pointer items-center justify-between text-left text-[15px] font-extrabold tracking-wide text-ink uppercase"
        >
          {title}
          {open ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
        </button>
      </h3>
      <div id={`${id}-body`} hidden={!open} className="mt-3">
        {children}
      </div>
    </section>
  );
};

const SearchFilters = ({ tree, selectedSlug, values, location, counts, places, onChange, onLocationChange, onClear, hasFilters }) => {
  const pathIds = (selectedSlug && findPath(tree, selectedSlug)?.map((n) => n._id)) || [];
  const allCount = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : null;

  const [minDraft, setMinDraft] = useState(values.minPrice);
  const [maxDraft, setMaxDraft] = useState(values.maxPrice);
  const [locationDraft, setLocationDraft] = useState(location);
  useEffect(() => setMinDraft(values.minPrice), [values.minPrice]);
  useEffect(() => setMaxDraft(values.maxPrice), [values.maxPrice]);
  useEffect(() => setLocationDraft(location), [location]);

  const categoryBox = useRef(null);
  const placeBox = useRef(null);
  useEffect(() => centerSelected(categoryBox.current), [selectedSlug, tree]);
  useEffect(() => centerSelected(placeBox.current), [location, places]);

  const applyPrice = (e) => {
    e.preventDefault();
    let min = minDraft.trim();
    let max = maxDraft.trim();
    if (min !== '' && max !== '' && Number(min) > Number(max)) [min, max] = [max, min];
    onChange({ minPrice: min, maxPrice: max });
  };

  return (
    <aside aria-label="Filters" className="flex flex-col">
      {hasFilters && (
        <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
          <span className="text-xs font-bold tracking-wide text-muted uppercase">Active Filters</span>
          <button type="button" onClick={onClear} className="cursor-pointer text-xs font-bold text-brand hover:underline">
            Clear all
          </button>
        </div>
      )}

      <FilterSection id="filter-categories" title="Categories" topBorder={false}>
        <div ref={categoryBox} className={scrollBox}>
          <Row
            label="All Categories"
            count={selectedSlug ? null : allCount}
            selected={!selectedSlug}
            inPath={Boolean(selectedSlug)}
            showDash
            onClick={() => onChange({ category: '' })}
          />
          <CategoryList
            nodes={tree}
            pathIds={pathIds}
            selectedSlug={selectedSlug}
            counts={counts}
            onPick={(slug) => onChange({ category: slug })}
            depth={1}
          />
        </div>
      </FilterSection>

      <FilterSection id="filter-locations" title="Locations">
        <div ref={placeBox} className={scrollBox}>
          <Row
            label="India"
            selected={!location}
            inPath={Boolean(location)}
            showDash
            onClick={() => onLocationChange('')}
          />
          {(places || []).map((place) => {
            const active = Boolean(location) && sameText(place.name, location);
            return (
              <Row
                key={place.name}
                label={place.name}
                count={place.count}
                depth={1}
                showDash={active}
                selected={active}
                onClick={() => onLocationChange(place.name)}
              />
            );
          })}
        </div>

        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            onLocationChange(locationDraft);
          }}
        >
          <label htmlFor="filter-location" className="mb-1.5 block text-xs text-muted">
            Another place
          </label>
          <div className="flex gap-2">
            <input
              id="filter-location"
              value={locationDraft}
              onChange={(e) => setLocationDraft(e.target.value)}
              placeholder="City or area"
              className={inputClass}
            />
            <button type="submit" className={smallButton}>
              Go
            </button>
          </div>
        </form>
      </FilterSection>

      <FilterSection id="filter-price" title="Price">
        <form onSubmit={applyPrice}>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              aria-label="Minimum price"
              placeholder="Min (&#8377;)"
              value={minDraft}
              onChange={(e) => setMinDraft(e.target.value)}
              className={inputClass}
            />
            <span className="text-sm text-muted">to</span>
            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              placeholder="Max (&#8377;)"
              value={maxDraft}
              onChange={(e) => setMaxDraft(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="submit" className={`${smallButton} mt-3 w-full`}>
            Apply price
          </button>
        </form>
      </FilterSection>

      <FilterSection id="filter-condition" title="Condition">
        <fieldset>
          <legend className="sr-only">Condition</legend>
          <div className="flex flex-col gap-1.5">
            {[['', 'Any'], ['new', 'New'], ['used', 'Used']].map(([value, label]) => (
              <label key={label} className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input
                  type="radio"
                  name="condition"
                  value={value}
                  checked={values.condition === value}
                  onChange={() => onChange({ condition: value })}
                  className="size-4 accent-brand"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </FilterSection>

      <FilterSection id="filter-posted" title="Posted">
        <label htmlFor="filter-within" className="sr-only">
          Posted within
        </label>
        <select
          id="filter-within"
          value={values.within}
          onChange={(e) => onChange({ within: e.target.value })}
          className={inputClass}
        >
          {WITHIN.map(([value, label]) => (
            <option key={label} value={value}>
              {label}
            </option>
          ))}
        </select>
      </FilterSection>
    </aside>
  );
};

export default SearchFilters;