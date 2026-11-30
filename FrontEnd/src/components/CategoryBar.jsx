import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import useDismiss from '../utils/useDismiss';
import CategoryImage from './CategoryImage';

const QUICK_LINKS = 7; // quick links to show at most: the first subcategory of the first 7 categories
const CHIP_GAP = 8;    // px between links (gap-2)
const DATE_GAP = 12;   // px between the links and the date (gap-3)

const chipClass = 'shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm whitespace-nowrap text-ink';
const dateClass = 'shrink-0 border-l border-line pl-4 text-sm whitespace-nowrap text-muted';

const CategoryBar = ({ tree }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  // Bikes -> Motorcycles, Properties -> For Sale: Houses & Apartments, Cars -> Cars ...
  const quick = tree.slice(0, QUICK_LINKS).map((c) => c.children[0] || c);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  // ---- work out how many links fit ----
  const areaRef = useRef(null);   // the space to the right of the button
  const probeRef = useRef(null);  // an invisible copy of everything, only used to measure widths
  const [fit, setFit] = useState({ count: quick.length, showDate: true });

  const measure = useCallback(() => {
    const area = areaRef.current;
    const probe = probeRef.current;
    if (!area || !probe) return;

    const items = [...probe.children];
    const dateEl = items.pop(); // the date is the last thing in the probe
    const widths = items.map((el) => el.offsetWidth);
    const available = area.clientWidth;

    const allChips = widths.reduce((sum, w, i) => sum + w + (i ? CHIP_GAP : 0), 0);
    const dateWidth = dateEl ? dateEl.offsetWidth + DATE_GAP : 0;

    let next;
    if (allChips + dateWidth <= available) {
      next = { count: widths.length, showDate: true };
    } else {
      // drop the date first, then links from the end, never showing half a link
      let used = 0;
      let count = 0;
      for (const w of widths) {
        const total = used + (count ? CHIP_GAP : 0) + w;
        if (total > available) break;
        used = total;
        count += 1;
      }
      next = { count, showDate: false };
    }
    setFit((prev) => (prev.count === next.count && prev.showDate === next.showDate ? prev : next));
  }, []);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer && areaRef.current) observer.observe(areaRef.current);
    if (document.fonts?.ready) document.fonts.ready.then(measure);
    return () => {
      window.removeEventListener('resize', measure);
      if (observer) observer.disconnect();
    };
  }, [measure, tree]);

  return (
    <div ref={ref} className="relative border-b border-line bg-white">
      <div className="mx-auto flex w-full max-w-[1920px] items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="all-categories"
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-brand px-5 text-sm font-extrabold tracking-wide text-white uppercase transition hover:bg-brand-dark"
        >
          <Menu size={20} aria-hidden="true" />
          All categories
        </button>

        <div ref={areaRef} className="relative flex min-w-0 flex-1 items-center gap-3 overflow-hidden py-0.5">
          <nav aria-label="Popular categories" className="flex items-center gap-2">
            {quick.slice(0, fit.count).map((c) => (
              <Link
                key={c._id}
                to={`/search?category=${c.slug}`}
                className={`${chipClass} transition hover:border-brand hover:text-brand`}
              >
                {c.name}
              </Link>
            ))}
          </nav>

          {fit.showDate && <span className={`${dateClass} ml-auto`}>{today}</span>}

          {/* invisible copy of the links and the date, only to measure how wide they are */}
          <div
            ref={probeRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-max gap-2 overflow-hidden"
          >
            {quick.map((c) => (
              <span key={c._id} className={chipClass}>
                {c.name}
              </span>
            ))}
            <span className={dateClass}>{today}</span>
          </div>
        </div>
      </div>

      {open && (
        <div
          id="all-categories"
          onClick={close}
          className="absolute inset-x-0 top-full z-20 max-h-[75vh] overflow-y-auto border-b border-line bg-white shadow-[0_18px_40px_-18px_rgba(26,36,51,0.35)]"
        >
          <div className="mx-auto w-full max-w-[1920px] columns-1 gap-x-10 px-4 py-6 sm:columns-2 sm:px-6 lg:columns-4 lg:px-8">
            {tree.map((c) => (
              <div key={c._id} className="mb-5 break-inside-avoid border-b border-line pb-5">
                <Link
                  to={`/search?category=${c.slug}`}
                  className="flex items-center gap-3 font-bold text-ink transition hover:text-brand"
                >
                  <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded">
                    <CategoryImage slug={c.slug} size={24} />
                  </span>
                  <span>{c.name}</span>
                </Link>

                {c.children.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {c.children.map((s) => (
                      <li key={s._id}>
                        <Link
                          to={`/search?category=${s.slug}`}
                          className="block text-sm text-ink transition hover:text-brand"
                        >
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryBar;