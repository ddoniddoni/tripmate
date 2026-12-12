"use client";

import { createContext, useContext, type ReactNode } from "react";

import { placeDetailsApiAdapter } from "@/features/place-search/api/place-details-api-adapter";
import { placeSearchApiAdapter } from "@/features/place-search/api/place-search-api-adapter";
import type { PlaceDetailsAdapter } from "@/features/place-search/model/place-details-adapter";
import type { PlaceSearchAdapter } from "@/features/place-search/model/place-search-adapter";

export type PlaceProviderAdapters = {
  details: PlaceDetailsAdapter;
  search: PlaceSearchAdapter;
};

const defaultPlaceProviderAdapters: PlaceProviderAdapters = {
  details: placeDetailsApiAdapter,
  search: placeSearchApiAdapter,
};

// Place dialogs are rendered deep inside the itinerary editor. A context lets a surface such as
// the public demo swap in deterministic adapters without threading props through every dialog,
// while the authenticated editor keeps the server-backed adapters by default.
const PlaceProviderAdaptersContext = createContext<PlaceProviderAdapters>(
  defaultPlaceProviderAdapters,
);

type PlaceProviderAdaptersProviderProps = {
  adapters: PlaceProviderAdapters;
  children: ReactNode;
};

export function PlaceProviderAdaptersProvider({
  adapters,
  children,
}: PlaceProviderAdaptersProviderProps) {
  return (
    <PlaceProviderAdaptersContext value={adapters}>{children}</PlaceProviderAdaptersContext>
  );
}

export function usePlaceProviderAdapters() {
  return useContext(PlaceProviderAdaptersContext);
}
