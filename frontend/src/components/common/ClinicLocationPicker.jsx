import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";

function ClickHandler({ onPick }) {
  useMapEvents({
    click: (event) => {
      const { lat, lng } = event.latlng || {};
      if (typeof lat === "number" && typeof lng === "number") {
        onPick?.({ lat, lng });
      }
    },
  });

  return null;
}

function ClinicLocationPicker({ value, onChange }) {
  const center = value?.lat && value?.lng ? [value.lat, value.lng] : [30.0444, 31.2357];

  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950">
      <MapContainer center={center} zoom={value?.lat ? 14 : 11} scrollWheelZoom className="h-[260px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        {value?.lat && value?.lng ? <Marker position={[value.lat, value.lng]} /> : null}
      </MapContainer>
      <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-200">
        Click on the map to set your clinic location.
      </div>
    </div>
  );
}

export default ClinicLocationPicker;
