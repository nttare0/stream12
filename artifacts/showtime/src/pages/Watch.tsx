import { useEffect, useState, type FormEvent } from "react";
import { useRoute, Link } from "wouter";
import { useGetShow, useGetTrendingShows } from "@workspace/api-client-react";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Play,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  Tv2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoPlayer } from "@/components/shared/VideoPlayer";
import {
  createVideoSourceId,
  normalizeVideoUrl,
  readVideoSources,
  videoSourceHost,
  writeVideoSources,
  type SavedVideoSource,
  type VideoFormat,
} from "@/data/videoSources";

function sourceFormatLabel(format: VideoFormat): string {
  if (format === "hls") return "HLS";
  if (format === "file") return "MP4 / WebM";
  return "Auto";
}

export function Watch() {
  const [, params] = useRoute("/watch/:id");
  const id = Number(params?.id);
  const { data: show, isLoading } = useGetShow(id, {
    query: {
      queryKey: [`/api/shows/${id}`],
      enabled: Number.isSafeInteger(id) && id > 0,
    },
  });
  const { data: trending } = useGetTrendingShows({ limit: 8 });

  const [sourceState, setSourceState] = useState<{
    showId: number;
    sources: SavedVideoSource[];
  }>({
    showId: -1,
    sources: [],
  });
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [format, setFormat] = useState<VideoFormat>("auto");
  const [formError, setFormError] = useState("");
  const [storageNotice, setStorageNotice] = useState("");

  const sources = sourceState.showId === id ? sourceState.sources : [];
  const sourcesReady = sourceState.showId === id;
  const selectedSource =
    sources.find((source) => source.id === selectedSourceId) ?? sources[0];

  useEffect(() => {
    if (!Number.isSafeInteger(id) || id < 1) return;
    const saved = readVideoSources(id);
    setSourceState({ showId: id, sources: saved });
    setSelectedSourceId(saved[0]?.id ?? "");
    setUrl("");
    setLabel("");
    setFormat("auto");
    setFormError("");
    setStorageNotice("");
  }, [id]);

  const saveSources = (next: SavedVideoSource[]) => {
    setSourceState({ showId: id, sources: next });
    const saved = writeVideoSources(id, next);
    setStorageNotice(
      saved
        ? "Saved in this browser only. These links are not shared with other visitors."
        : "Browser storage is unavailable. The link will only remain until you leave this page.",
    );
  };

  const handleAddSource = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const normalizedUrl = normalizeVideoUrl(url);
    if (!normalizedUrl) {
      setFormError(
        "Enter a valid direct video URL starting with https:// (or http:// on an unsecured site).",
      );
      return;
    }

    const duplicate = sources.find((source) => source.url === normalizedUrl);
    if (duplicate) {
      setSelectedSourceId(duplicate.id);
      setFormError("That video link is already saved for this title.");
      return;
    }

    const nextSource: SavedVideoSource = {
      id: createVideoSourceId(),
      label: label.trim().slice(0, 60) || `Link ${sources.length + 1}`,
      url: normalizedUrl,
      format,
      createdAt: Date.now(),
    };
    const next = [...sources, nextSource];
    saveSources(next);
    setSelectedSourceId(nextSource.id);
    setUrl("");
    setLabel("");
    setFormat("auto");
  };

  const handleRemoveSource = (sourceId: string) => {
    const next = sources.filter((source) => source.id !== sourceId);
    saveSources(next);
    if (selectedSourceId === sourceId) setSelectedSourceId(next[0]?.id ?? "");
  };

  const trailerUrl = show
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${show.title} official trailer`)}`
    : "";

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-4 border-b border-white/5 bg-[#0a0a0f]/95 px-4 backdrop-blur">
        <Link
          href={show ? `/shows/${show.id}` : "/shows"}
          className="flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div className="h-5 w-px bg-white/10" />
        {isLoading ? (
          <Skeleton className="h-5 w-48 bg-white/10" />
        ) : (
          <span className="truncate text-sm font-semibold">
            {show?.title ?? "Show not found"}
          </span>
        )}
        {show && (
          <a
            href={trailerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex items-center gap-1.5 text-xs text-white/45 transition-colors hover:text-white"
          >
            Find trailer <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </header>

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-3 pb-12 pt-20 sm:px-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-8 lg:px-8">
        <main className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl shadow-black/30">
            <div className="aspect-video w-full">
              {isLoading ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-black">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
                  <span className="text-sm text-white/45">
                    Loading title details…
                  </span>
                </div>
              ) : !show ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-black px-6 text-center">
                  <span className="text-lg font-semibold">Title not found</span>
                  <Link
                    href="/shows"
                    className="text-sm text-primary hover:underline"
                  >
                    Browse titles
                  </Link>
                </div>
              ) : selectedSource ? (
                <VideoPlayer
                  key={selectedSource.id}
                  source={selectedSource}
                  title={show.title}
                  posterUrl={show.posterUrl}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-[radial-gradient(ellipse_at_center,_#1b1b26_0%,_#050507_72%)] px-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-primary">
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </div>
                  <div className="max-w-lg">
                    <h1 className="text-lg font-bold sm:text-xl">
                      Add your own video link to play
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-white/50">
                      Showtime provides movie information, not video streams.
                      Add a direct MP4, WebM, or HLS playlist link that you have
                      permission to use.
                    </p>
                  </div>
                  {!sourcesReady && (
                    <span className="text-xs text-white/35">
                      Checking saved links…
                    </span>
                  )}
                </div>
              )}
            </div>
          </section>

          {show && (
            <>
              <section className="rounded-xl border border-white/10 bg-[#111118] p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Link2 className="h-4 w-4 text-primary" />
                      Your video links
                    </h2>
                    <p className="mt-1 text-xs text-white/40">
                      {sources.length} {sources.length === 1 ? "link" : "links"}{" "}
                      saved for this title
                    </p>
                  </div>
                  {selectedSource && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-green-400/20 bg-green-400/10 px-2.5 py-1 text-[11px] font-medium text-green-300">
                      <Check className="h-3 w-3" /> Selected
                    </span>
                  )}
                </div>

                {sources.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {sources.map((source) => {
                      const active = selectedSource?.id === source.id;
                      return (
                        <div
                          key={source.id}
                          className={`flex min-w-0 items-stretch overflow-hidden rounded-lg border transition-colors ${
                            active
                              ? "border-primary/60 bg-primary/10"
                              : "border-white/10 bg-white/[0.025] hover:border-white/20"
                          }`}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedSourceId(source.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left"
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${active ? "bg-primary text-black" : "bg-white/5 text-white/65"}`}
                            >
                              <Play className="ml-0.5 h-4 w-4 fill-current" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-white/90">
                                {source.label}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-white/40">
                                {sourceFormatLabel(source.format)} ·{" "}
                                {videoSourceHost(source)}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSource(source.id)}
                            aria-label={`Remove ${source.label}`}
                            title="Remove link"
                            className="px-3 text-white/35 transition-colors hover:bg-red-400/10 hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-white/10 bg-black/10 px-4 py-5 text-center text-sm text-white/45">
                    No video links saved for this title yet.
                  </p>
                )}
              </section>

              <section className="rounded-xl border border-white/10 bg-[#111118] p-4 sm:p-5">
                <div className="mb-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Plus className="h-4 w-4 text-primary" />
                    Add a direct video link
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-white/40">
                    Paste a URL to a video file or HLS playlist. This does not
                    search for or provide a stream.
                  </p>
                </div>

                <form onSubmit={handleAddSource} className="space-y-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-white/70">
                      Video URL
                    </span>
                    <input
                      type="url"
                      required
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder="https://example.com/movie.mp4"
                      autoComplete="url"
                      spellCheck={false}
                      className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                    />
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-white/70">
                        Name (optional)
                      </span>
                      <input
                        type="text"
                        value={label}
                        maxLength={60}
                        onChange={(event) => setLabel(event.target.value)}
                        placeholder={`Link ${sources.length + 1}`}
                        className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-white/70">
                        Format
                      </span>
                      <select
                        value={format}
                        onChange={(event) =>
                          setFormat(event.target.value as VideoFormat)
                        }
                        className="w-full rounded-lg border border-white/10 bg-[#14141b] px-3 py-2.5 text-sm text-white outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      >
                        <option value="auto">Auto-detect</option>
                        <option value="hls">HLS playlist (.m3u8)</option>
                        <option value="file">Video file (MP4 / WebM)</option>
                      </select>
                    </label>
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs text-red-300">
                      {formError}
                    </p>
                  )}
                  {storageNotice && (
                    <p role="status" className="text-xs text-white/45">
                      {storageNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-black transition hover:bg-primary/90 sm:w-auto"
                  >
                    <Plus className="h-4 w-4" />
                    Save link
                  </button>
                </form>

                <div className="mt-4 flex gap-2 rounded-lg border border-sky-400/10 bg-sky-400/[0.04] p-3 text-xs leading-relaxed text-white/45">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300/70" />
                  <p>
                    Only use video links you are authorized to access. Links
                    stay in this browser and are sent directly to the video
                    host. HLS servers may need to allow cross-origin playback.
                  </p>
                </div>
              </section>

              <section className="rounded-xl border border-white/5 bg-[#0e0e16] p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <img
                    src={show.posterUrl}
                    alt={show.title}
                    className="h-24 w-16 shrink-0 rounded-md border border-white/10 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-bold">{show.title}</h2>
                    <div className="mb-2 mt-1 flex flex-wrap items-center gap-3 text-xs text-white/50">
                      {show.rating > 0 && (
                        <span className="flex items-center gap-1 text-yellow-400">
                          <Star className="h-3.5 w-3.5 fill-current" />{" "}
                          {show.rating.toFixed(1)}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {show.year}
                      </span>
                      {show.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {show.duration} min
                        </span>
                      )}
                      {show.episodes && (
                        <span className="flex items-center gap-1">
                          <Tv2 className="h-3.5 w-3.5" />
                          {show.episodes} episodes
                        </span>
                      )}
                      <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 uppercase text-[10px] tracking-wide text-primary">
                        {show.type}
                      </span>
                    </div>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {show.genres.map((genre) => (
                        <span
                          key={genre}
                          className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/50"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>
                    <p className="line-clamp-3 text-sm leading-relaxed text-white/50">
                      {show.description}
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>

        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0e0e16]">
            <div className="border-b border-white/5 px-4 py-3">
              <h2 className="text-sm font-semibold text-white/85">
                Discover more
              </h2>
              <p className="mt-0.5 text-xs text-white/40">
                Explore details or add your own links
              </p>
            </div>
            <div className="divide-y divide-white/5">
              {trending
                ? trending
                    .filter((item) => item.id !== id)
                    .slice(0, 8)
                    .map((item) => (
                      <Link
                        key={item.id}
                        href={`/shows/${item.id}`}
                        className="group flex gap-3 p-3 transition-colors hover:bg-white/[0.04]"
                      >
                        <img
                          src={item.backdropUrl || item.posterUrl}
                          alt={item.title}
                          loading="lazy"
                          className="aspect-video w-28 shrink-0 rounded bg-black object-cover"
                        />
                        <span className="min-w-0 flex-1 self-center">
                          <span className="line-clamp-2 block text-sm font-medium leading-snug text-white/85 transition-colors group-hover:text-white">
                            {item.title}
                          </span>
                          <span className="mt-1 flex items-center gap-2 text-[11px] text-white/40">
                            {item.rating > 0 && (
                              <span className="flex items-center gap-0.5 text-yellow-400">
                                <Star className="h-3 w-3 fill-current" />
                                {item.rating.toFixed(1)}
                              </span>
                            )}
                            <span>{item.year}</span>
                            <span className="capitalize">{item.type}</span>
                          </span>
                        </span>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-white/25 transition-colors group-hover:text-primary" />
                      </Link>
                    ))
                : Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="flex gap-3 p-3">
                      <Skeleton className="aspect-video w-28 shrink-0 rounded bg-white/5" />
                      <div className="flex-1 space-y-2 py-1">
                        <Skeleton className="h-4 w-full bg-white/5" />
                        <Skeleton className="h-3 w-2/3 bg-white/5" />
                      </div>
                    </div>
                  ))}
            </div>
          </section>

          {show && (
            <a
              href={trailerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/65 transition hover:border-white/20 hover:text-white"
            >
              Find the official trailer <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
