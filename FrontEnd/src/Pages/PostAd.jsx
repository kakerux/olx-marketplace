// FrontEnd/src/pages/PostAd.jsx

import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CategoryPicker from '../components/CategoryPicker';
import PhotoUploader from '../components/PhotoUploader';
import AiAssistant from '../components/AiAssistant';
import { fieldClass, errorClass } from '../components/formStyles';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'; // change once here when you deploy
const MAX_PHOTOS = 10;
const MAX_PHOTO_MB = 5;
const STEPS = ['Category', 'Details', 'Photos', 'Review'];
const EMPTY_FORM = { title: '', description: '', price: '', condition: '', location: '' };

const readError = (err, fallback) => {
  const data = err.response?.data;
  return (typeof data === 'string' ? data : data?.message) || fallback;
};

const PostAd = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const authHeaders = { Authorization: `Bearer ${token}` };

  const [phone , setPhone] = useState('')
  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState('');

  const [categoryId, setCategoryId] = useState('');
  const [fields, setFields] = useState([]); // extra fields of the chosen category
  const [attributes, setAttributes] = useState({});
  const [form, setForm] = useState(EMPTY_FORM);
  const [photos, setPhotos] = useState([]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formKey, setFormKey] = useState(0); // changing it resets the form pieces

  const [suggestions, setSuggestions] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState('');

  // you must be logged in to post an ad
  useEffect(() => {
    if (!token) navigate('/login');
  }, [token, navigate]);

  // category tree for the dropdowns
  useEffect(() => {
    axios
      .get(`${API_URL}/categories`)
      .then((res) => setTree(res.data))
      .catch(() => setTreeError('Could not load categories. Is the backend running?'))
      .finally(() => setTreeLoading(false));
  }, []);

  // when the category changes, load its extra fields and clear old answers
  useEffect(() => {
    setAttributes({});
    setSuggestions(null);
    setSuggestError('');
    if (!categoryId) {
      setFields([]);
      return undefined;
    }
    let ignore = false;
    axios
      .get(`${API_URL}/categories/${categoryId}/fields`)
      .then((res) => !ignore && setFields(res.data))
      .catch(() => !ignore && setFields([]));
    return () => {
      ignore = true;
    };
  }, [categoryId]);

  if (!token) return null;

  // ---------- which step the seller is on ----------
  const requiredFieldsFilled = fields.every(
    (f) => !f.required || String(attributes[f.name] ?? '').trim() !== ''
  );
  const detailsDone = Boolean(
    form.title.trim() &&
      form.description.trim() &&
      form.price !== '' &&
      form.condition &&
      form.location.trim() &&
      requiredFieldsFilled
  );
  const currentStep = !categoryId ? 0 : !detailsDone ? 1 : photos.length === 0 ? 2 : 3;

  // ---------- handlers ----------
  const updateForm = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const updateAttribute = (name, value) => setAttributes((prev) => ({ ...prev, [name]: value }));

  const handleAuthError = (err) => {
    if (err.response?.status !== 401) return false;
    localStorage.removeItem('token');
    navigate('/login');
    return true;
  };

  const handleSuggest = async () => {
    setSuggestError('');
    setSuggesting(true);
    try {
      const res = await axios.post(
        `${API_URL}/ads/suggest`,
        {
          categoryId,
          title: form.title,
          condition: form.condition,
          location: form.location,
          attributes,
          photoCount: photos.length,
        },
        { headers: authHeaders }
      );
      setSuggestions(res.data);
    } catch (err) {
      if (!handleAuthError(err)) setSuggestError(readError(err, 'Could not get suggestions.'));
    } finally {
      setSuggesting(false);
    }
  };

  const handleApply = () => {
    if (!suggestions) return;
    setForm((prev) => ({
      ...prev,
      title: suggestions.title ?? prev.title,
      description: suggestions.description ?? prev.description,
      price: suggestions.price
        ? String(Math.round((suggestions.price.min + suggestions.price.max) / 2))
        : prev.price,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!categoryId) return setError('Please choose a category and a subcategory.');
    if (photos.length === 0) return setError('Please add at least one photo.');

    const data = new FormData();
    if (phone.trim()) data.append('phone', phone.trim());
    data.append('title', form.title.trim());
    data.append('description', form.description.trim());
    data.append('price', form.price);
    data.append('condition', form.condition);
    data.append('location', form.location.trim());
    data.append('categoryId', categoryId);
    data.append('attributes', JSON.stringify(attributes));
    photos.forEach((p) => data.append('images', p.file));

    setSubmitting(true);
    try {
      // no Content-Type header: the browser adds the right one for file uploads
      const res = await axios.post(`${API_URL}/ads`, data, { headers: authHeaders });
      setSuccessMessage(res.data.message || 'Your ad has been submitted for review.');
    } catch (err) {
      if (!handleAuthError(err)) setError(readError(err, 'Could not post your ad. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setPhotos([]);
    setCategoryId('');
    setAttributes({});
    setSuggestions(null);
    setSuccessMessage('');
    setFormKey((k) => k + 1);
  };

  // ---------- page ----------
  if (successMessage) {
    return (
      <div className="min-h-screen bg-surface text-ink">
        <Navbar />
        <main className="mx-auto mt-10 flex max-w-[560px] flex-col gap-4 rounded-xl border border-line bg-white p-8 text-center">
          <h1 className="text-[26px] font-bold">Ad submitted</h1>
          <p className="text-muted">{successMessage}</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={resetForm}
              className="min-h-12 cursor-pointer rounded-lg bg-accent px-6 font-bold text-ink hover:brightness-95"
            >
              Post another ad
            </button>
            <Link
              to="/home"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-brand px-6 font-bold text-brand hover:bg-mint"
            >
              Go to home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />

      <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 pt-5 pb-10 lg:flex-row lg:items-start">
        <form
          key={formKey}
          onSubmit={handleSubmit}
          className="flex w-full flex-1 flex-col gap-3 rounded-xl border border-line bg-white p-5"
        >
          <h1 className="text-[22px] font-bold">Post your ad</h1>

          {/* progress chips */}
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((step, i) => (
              <li
                key={step}
                aria-current={i === currentStep ? 'step' : undefined}
                className={`rounded-full px-3 py-1 text-[13px] font-bold ${
                  i <= currentStep ? 'bg-brand text-white' : 'bg-mint text-brand'
                }`}
              >
                {step}
              </li>
            ))}
          </ol>

          {error && (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          )}

          {/* category and subcategories */}
          {treeLoading && <p className="text-sm text-muted">Loading categories...</p>}
          {treeError && (
            <p role="alert" className={errorClass}>
              {treeError}
            </p>
          )}
          {!treeLoading && !treeError && (
            <CategoryPicker key={formKey} tree={tree} onChange={setCategoryId} />
          )}

          {/* the category's own fields (brand, year, bedrooms ...) */}
          {fields.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => {
                const id = `field-${f.name}`;
                const label = f.required ? `${f.label} *` : f.label;
                const value = attributes[f.name] ?? '';
                return (
                  <div key={f.name}>
                    <label htmlFor={id} className="sr-only">
                      {label}
                    </label>
                    {f.type === 'select' ? (
                      <select
                        id={id}
                        value={value}
                        required={f.required}
                        onChange={(e) => updateAttribute(f.name, e.target.value)}
                        className={fieldClass}
                      >
                        <option value="">{label}</option>
                        {f.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={id}
                        type={f.type === 'number' ? 'number' : 'text'}
                        value={value}
                        required={f.required}
                        placeholder={label}
                        onChange={(e) => updateAttribute(f.name, e.target.value)}
                        className={fieldClass}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label htmlFor="title" className="sr-only">
              Ad title
            </label>
            <input
              id="title"
              name="title"
              value={form.title}
              onChange={updateForm}
              placeholder="Ad title"
              maxLength={70}
              required
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="description" className="sr-only">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={updateForm}
              placeholder="Description"
              maxLength={4000}
              required
              className={`${fieldClass} min-h-[120px] py-3`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="price" className="sr-only">
                Price in rupees
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                value={form.price}
                onChange={updateForm}
                placeholder="Price (₹)"
                required
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="condition" className="sr-only">
                Condition
              </label>
              <select
                id="condition"
                name="condition"
                value={form.condition}
                onChange={updateForm}
                required
                className={fieldClass}
              >
                <option value="">Condition: New / Used</option>
                <option value="new">New</option>
                <option value="used">Used</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="location" className="sr-only">
              Location
            </label>
            <input
              id="location"
              name="location"
              value={form.location}
              onChange={updateForm}
              placeholder="Location"
              required
              className={fieldClass}
            />
          </div>

          <div>
  <label htmlFor="ad-phone" className="mb-1.5 block text-sm font-bold text-ink">
    Contact phone <span className="font-normal text-muted">(optional)</span>
  </label>
  <input
    id="ad-phone"
    type="tel"
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    placeholder="e.g. +91 98765 43210"
    maxLength={20}
    className="min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-ink placeholder:text-muted outline-none focus:border-brand"
  />
  <p className="mt-1 text-xs text-muted">
    Only Pro &amp; Business members can view this number and call you. Saved for your future ads too.
  </p>
</div>

          <PhotoUploader photos={photos} onChange={setPhotos} max={MAX_PHOTOS} maxMb={MAX_PHOTO_MB} />

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 cursor-pointer rounded-lg bg-accent font-bold text-ink hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Posting...' : 'Post now'}
          </button>
        </form>

        <AiAssistant
          canSuggest={Boolean(categoryId)}
          loading={suggesting}
          error={suggestError}
          suggestions={suggestions}
          onGenerate={handleSuggest}
          onApply={handleApply}
        />
      </main>
    </div>
  );
};

export default PostAd;