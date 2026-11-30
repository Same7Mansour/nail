import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

function toLatLng(clinicLocation) {
  const coords = clinicLocation?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function formatDistance(distanceMeters) {
  if (!Number.isFinite(distanceMeters)) return "";
  const km = distanceMeters / 1000;
  if (km < 1) return `${Math.round(distanceMeters)} m`;
  return `${km.toFixed(1)} km`;
}

function ClinicsMap({
  center,
  radiusKm = 10,
  doctors = [],
  selectedDoctorId,
  onSelectDoctor,
  className = "",
}) {
  const hasCenter = Number.isFinite(center?.lat) && Number.isFinite(center?.lng);
  const mapCenter = hasCenter ? [center.lat, center.lng] : [30.0444, 31.2357];
  const radiusMeters = Math.max(1, Number(radiusKm) || 10) * 1000;

  return (
    <div
      className={`overflow-hidden rounded-[28px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950 ${className}`}
    >
      <MapContainer center={mapCenter} zoom={12} scrollWheelZoom className="h-[360px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {hasCenter ? (
          <Circle center={[center.lat, center.lng]} radius={radiusMeters} pathOptions={{ color: "#10b981" }} />
        ) : null}

        {doctors
          .map((doctor) => ({ doctor, pos: toLatLng(doctor.clinicLocation) }))
          .filter((item) => item.pos)
          .map(({ doctor, pos }) => (
            <Marker
              key={doctor._id}
              position={[pos.lat, pos.lng]}
              eventHandlers={{
                click: () => onSelectDoctor?.(doctor),
              }}
            >
              <Popup>
                <div className="min-w-[220px] space-y-1">
                  <p className="text-sm font-semibold text-slate-900">{doctor.name}</p>
                  <p className="text-xs text-slate-600">{doctor.specialization || doctor.email}</p>
                  {doctor.clinicAddress ? (
                    <p className="text-xs text-slate-600">{doctor.clinicAddress}</p>
                  ) : null}
                  {doctor.workingHours ? (
                    <p className="text-xs text-slate-600">Hours: {doctor.workingHours}</p>
                  ) : null}
                  <p className="text-xs text-slate-600">
                    {doctor.acceptingAppointments ? "Accepting appointments" : "Not accepting appointments"}
                    {doctor.distanceMeters !== undefined ? ` | ${formatDistance(doctor.distanceMeters)}` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectDoctor?.(doctor)}
                    className={`mt-2 w-full rounded-xl px-3 py-2 text-xs font-semibold ${
                      selectedDoctorId === doctor._id
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-950 text-white"
                    }`}
                  >
                    {selectedDoctorId === doctor._id ? "Selected" : "Select doctor"}
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}

export default ClinicsMap;
