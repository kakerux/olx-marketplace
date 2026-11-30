// FrontEnd/src/components/ImageGallery.jsx
// One big photo, arrows to move through them, and small thumbnails under it.
// <ImageGallery images={ad.images} title={ad.title} key={ad._id} />
// (images are the paths stored on the ad, like /uploads/123.jpg)

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { API_URL } from '../config';

const arrow =
  'absolute top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-ink shadow-md transition hover:bg-white';

const ImageGallery = ({ images = [], title }) => {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (step) => setIndex((i) => (i + step + count) % count); // wraps around

  if (count === 0) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-lg border border-line bg-tint text-muted">
        <div className="flex flex-col items-center gap-2">
          <ImageOff size={36} aria-hidden="true" />
          <span className="text-sm">No photos</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-tint">
        <img src={`${API_URL}${images[index]}`} alt={`${title}, photo ${index + 1} of ${count}`} className="size-full object-contain" />

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${arrow} left-3`}>
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${arrow} right-3`}>
              <ChevronRight size={22} aria-hidden="true" />
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-ink/75 px-2.5 py-0.5 text-xs text-white">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="flex flex-wrap gap-2">
          {images.map((path, i) => (
            <li key={path}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-pressed={i === index}
                className={`block h-14 w-[72px] cursor-pointer overflow-hidden rounded-md border-2 bg-tint transition ${
                  i === index ? 'border-brand' : 'border-transparent opacity-80 hover:opacity-100'
                }`}
              >
                <img src={`${API_URL}${path}`} alt="" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ImageGallery;