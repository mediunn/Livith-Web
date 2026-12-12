import { API_BASE_URL } from "../../../shared/api/constants";
import type { ApiResponse } from "../../../shared/types/response";
import type { Concert } from "../types";
import type { Md } from "./getMd";

type PublicConcertPayload = {
  "": Concert;
  mds: Md[];
};

export async function getPublicConcert<K extends keyof PublicConcertPayload>(
  id: number, section: K, signal?: AbortSignal,
): Promise<PublicConcertPayload[K]> {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("INVALID_CONCERT");
  // App entry never uses the browser's authenticated axios client.
  const result = await fetch(`${API_BASE_URL}/concerts/${id}${section ? `/${section}` : ""}`, {
    credentials: "omit", signal,
  });
  if (!result.ok) throw new Error("CONCERT_READ_FAILED");
  return ((await result.json()) as ApiResponse<PublicConcertPayload[K]>).data;
}
