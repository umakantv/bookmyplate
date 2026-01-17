"use client";

import { MapPin } from "lucide-react";

interface Location {
  latitude: number;
  longitude: number;
  localityName: string;
}

interface LocationsMapProps {
  locations: Location[];
}

export function LocationsMap({ locations }: LocationsMapProps) {
  if (locations.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] rounded-lg border bg-muted/50">
        <div className="text-center text-muted-foreground">
          <MapPin className="h-8 w-8 mx-auto mb-2" />
          <p>No delivery locations added yet</p>
        </div>
      </div>
    );
  }

  // Calculate bounds with padding
  const minLat = Math.min(...locations.map((l) => l.latitude)) - 0.01;
  const maxLat = Math.max(...locations.map((l) => l.latitude)) + 0.01;
  const minLon = Math.min(...locations.map((l) => l.longitude)) - 0.01;
  const maxLon = Math.max(...locations.map((l) => l.longitude)) + 0.01;

  // Generate markers query string for multiple markers (using Leaflet-style)
  // Unfortunately OSM embed only supports single marker, so we'll show a visual list
  const centerLat = (minLat + maxLat) / 2;
  const centerLon = (minLon + maxLon) / 2;

  return (
    <div className="space-y-4">
      {/* Map showing the area */}
      <div className="rounded-lg overflow-hidden border h-[250px] relative">
        <iframe
          title="Delivery Locations Map"
          width="100%"
          height="100%"
          frameBorder="0"
          scrolling="no"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${minLon},${minLat},${maxLon},${maxLat}&layer=mapnik`}
        />
        {/* Overlay message */}
        <div className="absolute bottom-2 left-2 right-2 bg-background/90 rounded-md p-2 text-xs text-center text-muted-foreground">
          {locations.length} delivery location{locations.length > 1 ? 's' : ''} enabled
        </div>
      </div>
      
      {/* Location List with Pin Icons */}
      <div className="grid gap-2">
        <p className="text-sm font-medium text-muted-foreground">Enabled Delivery Locations:</p>
        <div className="flex flex-wrap gap-2">
          {locations.map((location, index) => (
            <div
              key={index}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm border border-primary/20"
            >
              <div className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                {index + 1}
              </div>
              <span className="font-medium">{location.localityName.split(',')[0]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
