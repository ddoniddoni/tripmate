import { placeDetailsSchema } from "@/entities/place/model/place-details";
import type { PlaceDetailsAdapter } from "@/features/place-search/model/place-details-adapter";

function abortDetails() {
  return new DOMException("장소 상세 요청이 취소되었습니다.", "AbortError");
}

/**
 * Deterministic, provider-free place details for surfaces that must never call a paid API,
 * such as the public demo. The values are synthetic and do not describe any real place.
 */
export const mockPlaceDetailsAdapter: PlaceDetailsAdapter = {
  async getDetails(_providerPlaceId, options) {
    if (options?.signal?.aborted) {
      throw abortDetails();
    }

    return placeDetailsSchema.parse({ rating: 4.3, userRatingCount: 128 });
  },
};
