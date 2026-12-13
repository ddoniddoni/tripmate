import type { PlaceSnapshot } from "@/entities/place/model/place-snapshot";
import { demoPlaceCatalog } from "@/features/demo/model/demo-places";
import type { PlaceSearchAdapter } from "@/features/place-search/model/place-search-adapter";

const maximumResultCount = 6;

function abortSearch() {
  return new DOMException("검색 요청이 취소되었습니다.", "AbortError");
}

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("ko-KR");
}

function matchesQuery(place: PlaceSnapshot, normalizedQuery: string) {
  return [place.name, place.address, place.category]
    .filter((value): value is string => Boolean(value))
    .some((value) => normalize(value).includes(normalizedQuery));
}

/** Searches the synthetic demo catalog in memory. It never performs a network request. */
export const demoPlaceSearchAdapter: PlaceSearchAdapter = {
  async search(query, options) {
    if (options?.signal?.aborted) {
      throw abortSearch();
    }

    const normalizedQuery = normalize(query);

    if (!normalizedQuery) {
      return [];
    }

    return demoPlaceCatalog
      .filter((place) => matchesQuery(place, normalizedQuery))
      .slice(0, maximumResultCount);
  },
};
