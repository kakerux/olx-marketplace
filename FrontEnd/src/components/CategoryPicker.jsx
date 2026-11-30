// FrontEnd/src/components/CategoryPicker.jsx
//
// Shows a dropdown for the category, then another one for its subcategories,
// and so on until the seller reaches the lowest level.
//
// Props:
//   tree      the nested categories from GET /categories
//   onChange  called with the chosen category id, or '' while the choice is unfinished

import { useState } from 'react';
import { fieldClass } from './formStyles';

const CategoryPicker = ({ tree, onChange }) => {
  const [path, setPath] = useState([]); // ids chosen so far, top down

  // one list of options per dropdown we need to show
  const levels = [tree];
  for (const id of path) {
    const node = levels[levels.length - 1].find((c) => c._id === id);
    if (node && node.children.length > 0) levels.push(node.children);
  }

  const handleChange = (level, id) => {
    const newPath = [...path.slice(0, level), ...(id ? [id] : [])];
    setPath(newPath);

    // walk the tree to find what was picked
    let list = tree;
    let node = null;
    for (const pid of newPath) {
      node = list.find((c) => c._id === pid);
      list = node ? node.children : [];
    }
    onChange(node && node.children.length === 0 ? node._id : '');
  };

  return (
    <div className="flex flex-col gap-3">
      {levels.map((options, level) => (
        <div key={level}>
          <label htmlFor={`category-${level}`} className="sr-only">
            {level === 0 ? 'Category' : 'Subcategory'}
          </label>
          <select
            id={`category-${level}`}
            value={path[level] || ''}
            onChange={(e) => handleChange(level, e.target.value)}
            required
            className={fieldClass}
          >
            <option value="">{level === 0 ? 'Choose category' : 'Choose subcategory'}</option>
            {options.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

export default CategoryPicker;