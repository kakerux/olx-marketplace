// FrontEnd/src/components/CategoryIcon.jsx
// Picks an icon from the category's slug (the slugs the seed file creates).
// A new category without an entry here just gets the box icon.

import { BookOpen, Bike, Briefcase, Building2, Car, Package, PawPrint, Shirt, Smartphone, Sofa, Truck, Wrench } from 'lucide-react';

const ICONS = {
  cars: Car,
  bikes: Bike,
  properties: Building2,
  mobiles: Smartphone,
  'commercial-vehicles-and-spares': Truck,
  jobs: Briefcase,
  furniture: Sofa,
  fashion: Shirt,
  pets: PawPrint,
  'books-sports-and-hobbies': BookOpen,
  services: Wrench,
};

const CategoryIcon = ({ slug, size = 28 }) => {
  const Icon = ICONS[slug] || Package;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
};

export default CategoryIcon;