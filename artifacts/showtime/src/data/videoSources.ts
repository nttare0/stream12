export type VideoFormat = "auto" | "hls" | "file";

export interface SavedVideoSource {
  id: string;
  label: string;
  url: string;
  format: VideoFormat;
  createdAt: number;
}

const STORAGE_PREFIX = "showtime:video-sources:v1:";

/** Accept only absolute web URLs; never allow script, data, or credential URLs. */
export function normalizeVideoUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function storageKey(showId: number | string): string {
  return `${STORAGE_PREFIX}${String(showId)}`;
}

function isVideoFormat(value: unknown): value is VideoFormat {
  return value === "auto" || value === "hls" || value === "file";
}

/** Read the user's stream links for one IMDb title from this browser only. */
export function readVideoSources(showId: number | string): SavedVideoSource[] {
  try {
    const raw = window.localStorage.getItem(storageKey(showId));
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];

    return value.flatMap((item: unknown, index: number) => {
      if (!item || typeof item !== "object") return [];
      const candidate = item as Partial<SavedVideoSource>;
      const url =
        typeof candidate.url === "string"
          ? normalizeVideoUrl(candidate.url)
          : null;
      if (!url || typeof candidate.id !== "string") return [];
      return [
        {
          id: candidate.id,
          label:
            typeof candidate.label === "string" && candidate.label.trim()
              ? candidate.label.trim().slice(0, 60)
              : `Link ${index + 1}`,
          url,
          format: isVideoFormat(candidate.format) ? candidate.format : "auto",
          createdAt:
            typeof candidate.createdAt === "number" ? candidate.createdAt : 0,
        },
      ];
    });
  } catch {
    return [];
  }
}

/** Persist stream links locally; they are never sent to Showtime's API. */
export function writeVideoSources(
  showId: number | string,
  sources: SavedVideoSource[],
): boolean {
  try {
    window.localStorage.setItem(storageKey(showId), JSON.stringify(sources));
    return true;
  } catch {
    return false;
  }
}

export function createVideoSourceId(): string {
  return `source-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function videoSourceHost(source: SavedVideoSource): string {
  try {
    return new URL(source.url).hostname;
  } catch {
    return "Video host";
  }
}

export function videoFormatLabel(format: VideoFormat): string {
  if (format === "hls") return "HLS playlist";
  if (format === "file") return "Video file";
  return "Auto-detect";
}
