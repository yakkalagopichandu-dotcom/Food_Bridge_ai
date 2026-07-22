import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";
import { Donation } from "../lib/types";

// Fix default marker icons breaking under Vite's bundling
const foodIcon = new L.DivIcon({
  html: `<div style="background:#22C55E;width:14px;height:14px;border-radius:50%;border:2px solid #0F1115;box-shadow:0 0 0 2px #22C55E55"></div>`,
  className: "",
  iconSize: [14, 14],
});
const userIcon = new L.DivIcon({
  html: `<div style="background:#3B82F6;width:14px;height:14px;border-radius:50%;border:2px solid #0F1115;box-shadow:0 0 0 4px #3B82F655"></div>`,
  className: "",
  iconSize: [14, 14],
});

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapView({
  donations,
  center,
}: {
  donations: Donation[];
  center: { lat: number; lng: number };
}) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={12}
      scrollWheelZoom
      style={{ height: "420px", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Recenter lat={center.lat} lng={center.lng} />
      <Marker position={[center.lat, center.lng]} icon={userIcon}>
        <Popup>You are here</Popup>
      </Marker>
      {donations.map((d) => (
        <Marker key={d.id} position={[d.lat, d.lng]} icon={foodIcon}>
          <Popup>
            <strong>{d.foodName}</strong>
            <br />
            {d.quantityLabel}
            <br />
            {d.pickupAddress}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
