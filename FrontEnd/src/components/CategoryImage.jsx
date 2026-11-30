// FrontEnd/src/components/CategoryImage.jsx
//
// Shows the photo for a category. The photo is any file in src/assets/categories
// whose name is the category's slug, with any extension:
//     cars.jpg   bikes.png   books-sports-and-hobbies.webp
// A category with no photo yet shows its icon instead, so nothing breaks while you add them.
//
// Needs Vite (it reads the folder with import.meta.glob).

import CategoryIcon from './CategoryIcon';

// every image in the folder: { '../assets/categories/cars.jpg': '/assets/cars-1a2b3c.jpg', ... }
const files = import.meta.glob(
  '../assets/categories/*.{png,jpg,jpeg,webp,avif,PNG,JPG,JPEG,WEBP}',
  { eager: true, import: 'default' }
);

// turn that into { cars: '/assets/cars-1a2b3c.jpg', ... } using the file name as the slug
const photos = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase(),
    url,
  ])
);

const CategoryImage = ({ slug, size = 34 }) => {
  const url = photos[slug];
  if (!url) return <CategoryIcon slug={slug} size={size} />;

  // alt is empty because the category name is written right under the photo
  return <img src={url} alt="" loading="lazy" draggable="false" className="size-full object-cover" />;
};

export default CategoryImage;