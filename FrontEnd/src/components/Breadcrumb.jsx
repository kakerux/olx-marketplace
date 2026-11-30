import { Link } from 'react-router-dom';

const Breadcrumb = ({ items }) => (
  <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted">
    <ol className="flex flex-wrap items-center gap-1.5">
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {item.to && !last ? (
              <Link to={item.to} className="transition hover:text-ink hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current={last ? 'page' : undefined} className="inline-block max-w-[260px] truncate align-bottom text-muted">
                {item.label}
              </span>
            )}
            {!last && <span aria-hidden="true">/</span>}
          </li>
        );
      })}
    </ol>
  </nav>
);

export default Breadcrumb;