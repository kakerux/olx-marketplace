// FrontEnd/src/components/PhotoUploader.jsx
//
// A grid of photo slots. The first photo is the cover.
// Props:
//   photos    array of { id, file, url }
//   onChange  called with the new array
//   max       how many photos are allowed
//   maxMb     size limit per photo

import { useEffect, useRef, useState } from 'react';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
let nextPhotoId = 0; // gives every photo its own key

const PhotoUploader = ({ photos, onChange, max = 10, maxMb = 5 }) => {
  const inputRef = useRef(null);
  const photosRef = useRef(photos);
  const [message, setMessage] = useState('');

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // free the browser memory used by the previews when this component goes away
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const handleFiles = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = ''; // lets the same file be chosen again later

    const accepted = [];
    let note = '';
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        note = 'Only JPG, PNG or WebP photos are allowed.';
        continue;
      }
      if (file.size > maxMb * 1024 * 1024) {
        note = `Each photo must be under ${maxMb} MB.`;
        continue;
      }
      if (photos.length + accepted.length >= max) {
        note = `You can add up to ${max} photos.`;
        break;
      }
      accepted.push({ id: ++nextPhotoId, file, url: URL.createObjectURL(file) });
    }

    setMessage(note);
    if (accepted.length) onChange([...photos, ...accepted]);
  };

  const remove = (index) => {
    URL.revokeObjectURL(photos[index].url);
    onChange(photos.filter((_, i) => i !== index));
  };

  const slotClass =
    'flex size-[84px] items-center justify-center rounded-lg border-2 border-dashed border-[#9db0c6] bg-white text-[22px] text-muted';

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] text-muted">
        Upload up to {max} photos. The first one is the cover photo.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={handleFiles}
      />

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: max }, (_, i) => {
          if (i < photos.length) {
            return (
              <div key={photos[i].id} className="relative size-[84px] overflow-hidden rounded-lg border border-line">
                <img src={photos[i].url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 rounded bg-accent px-1.5 text-[11px] font-bold text-ink">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute top-1 right-1 flex size-6 cursor-pointer items-center justify-center rounded-full bg-ink/80 text-sm leading-none text-white hover:bg-ink"
                >
                  &times;
                </button>
              </div>
            );
          }
          if (i === photos.length) {
            return (
              <button
                key="add"
                type="button"
                onClick={() => inputRef.current.click()}
                aria-label="Add photos"
                className={`${slotClass} cursor-pointer hover:border-brand hover:text-brand`}
              >
                +
              </button>
            );
          }
          return (
            <div key={`empty-${i}`} aria-hidden="true" className={slotClass}>
              +
            </div>
          );
        })}
      </div>

      {message && (
        <p role="alert" className="text-[13px] text-[#7a1a1f]">
          {message}
        </p>
      )}
    </div>
  );
};

export default PhotoUploader;