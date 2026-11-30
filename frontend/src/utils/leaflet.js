import L from "leaflet";

// Fixes missing default marker icons when bundling with Vite.
// Must be called once before rendering any react-leaflet maps.
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

let configured = false;

export function configureLeaflet() {
  if (configured) return;
  configured = true;

  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl,
    iconUrl,
    shadowUrl,
  });
}

