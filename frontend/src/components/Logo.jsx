import { useStore } from '../context/StoreContext';

/**
 * Brand logo.
 *  - When an admin has uploaded a store logo (Settings → Brand), show that.
 *  - Otherwise use the bundled Mahesh Organics logo (/logo.png — a tight,
 *    transparent crop of /mahesh_organics.png).
 *  - `white` renders it in white for use on dark backgrounds.
 */
export default function Logo({ className = 'h-10', white = false }) {
  const { logo, name } = useStore();
  const brand = name || 'Mahesh Organics';

  return (
    <img
      src={logo || '/logo.png'}
      alt={brand}
      className={`w-auto object-contain ${white ? 'brightness-0 invert' : ''} ${className}`}
    />
  );
}
