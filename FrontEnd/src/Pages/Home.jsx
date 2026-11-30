// FrontEnd/src/pages/Home.jsx

import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CategoryBar from '../components/CategoryBar';
import CategoryGrid from '../components/CategoryGrid';
import AdCard from '../components/AdCard';
import { errorClass } from '../components/formStyles';
import { API_URL } from '../config';
import { useSavedLocation } from '../utils/localStore';

const Home = () => {
  const [location, setLocation] = useSavedLocation();
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState('');
  const [ads, setAds] = useState([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [adsError, setAdsError] = useState('');

  // categories: once
  useEffect(() => {
    axios
      .get(`${API_URL}/categories`)
      .then((res) => setCategories(res.data))
      .catch(() => setCategoryError('Could not load categories. Is the backend running?'))
      .finally(() => setCategoriesLoading(false));
  }, []);

  // ads: again whenever the location in the header changes
  useEffect(() => {
    let ignore = false;
    setAdsLoading(true);
    setAdsError('');
    axios
      .get(`${API_URL}/ads`, { params: { limit: 12, ...(location ? { location } : {}) } })
      .then((res) => !ignore && setAds(res.data))
      .catch(() => !ignore && setAdsError('Could not load ads. Check that the /ads route is mounted in your backend.'))
      .finally(() => !ignore && setAdsLoading(false));
    return () => {
      ignore = true;
    };
  }, [location]);

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />
      <CategoryBar tree={categories} />

      <main className="mx-auto max-w-[1200px] px-6 pt-6 pb-16">
        {/* ---- category tiles ---- */}
        {categoriesLoading && <p className="text-muted">Loading categories...</p>}
        {categoryError && (
          <p role="alert" className={errorClass}>
            {categoryError}
          </p>
        )}
        {!categoriesLoading && !categoryError && categories.length === 0 && (
          <p role="alert" className={errorClass}>
            The server answered, but there are no categories. Run the seed file first.
          </p>
        )}
        {categories.length > 0 && <CategoryGrid categories={categories} />}

        {/* ---- fresh recommendations ---- */}
        <section className="mt-10" aria-labelledby="fresh-heading">
          <h2 id="fresh-heading" className="mb-6 text-[28px] leading-tight font-medium">
            Fresh recommendations
          </h2>

          {adsLoading && <p className="text-muted">Loading ads...</p>}
          {adsError && (
            <p role="alert" className={errorClass}>
              {adsError}
            </p>
          )}

          {!adsLoading && !adsError && ads.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-8 text-center">
              <p className="text-lg font-bold">{location ? `No ads in ${location} yet` : 'No ads yet'}</p>
              <p className="mt-1 text-muted">Be the first to post something for sale.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Link
                  to="/post-ad"
                  className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
                >
                  Post an ad
                </Link>
                {location && (
                  <button
                    type="button"
                    onClick={() => setLocation('')}
                    className="min-h-11 cursor-pointer rounded-full border border-line px-6 font-bold text-ink hover:bg-tint"
                  >
                    Show all India
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ads.map((ad) => (
              <AdCard key={ad._id} ad={ad} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Home;