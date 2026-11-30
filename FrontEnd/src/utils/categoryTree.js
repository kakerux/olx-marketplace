// FrontEnd/src/utils/categoryTree.js

// The categories from the top down to the one with this slug:
//   findPath(tree, 'bikes-scooters')  ->  [ Bikes, Scooters ]   (or null if there is none)
export function findPath(nodes, slug, trail = []) {
  for (const node of nodes) {
    const next = [...trail, node];
    if (node.slug === slug) return next;
    const found = findPath(node.children || [], slug, next);
    if (found) return found;
  }
  return null;
}