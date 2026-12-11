import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { SavedVideoSource } from "@/data/videoSources";

interface VideoPlayerProps {
  source: SavedVideoSource;
  title: string;
  posterUrl?: string;
}

function isHlsSource(source: SavedVideoSource): boolean {
  if (source.format === "hls") return true;
  if (source.format === "file") return false;
  try {
    return new URL(source.url).pathname.toLowerCase().endsWith(".m3u8");
  } catch {
    return false;
  }
}

const PLAYBACK_ERROR =
  "This link could not be played. Check that it is a direct video URL and that the video host allows playback from this site. HLS links may require CORS support.";

export function VideoPlayer({ source, title, posterUrl }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let destroyHls: (() => void) | undefined;
    setError("");

    const handleVideoError = () => {
      if (video.error) {
        setError(PLAYBACK_ERROR);
      }
    };
    video.addEventListener("error", handleVideoError);

    const attachDirectVideo = () => {
      video.src = source.url;
      video.load();
    };

    if (!isHlsSource(source)) {
      attachDirectVideo();
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari and some mobile browsers can play HLS without a JavaScript player.
      attachDirectVideo();
    } else {
      // Use Hls.js where the browser does not natively understand .m3u8 playlists.
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (!Hls.isSupported()) {
            const message =
              "HLS playback is not supported by this browser. Try a direct MP4 or WebM link.";
            setError(message);
            return;
          }

          const hls = new Hls({
            enableWorker: true,
            capLevelToPlayerSize: true,
          });
          destroyHls = () => hls.destroy();
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) {
              setError(PLAYBACK_ERROR);
              destroyHls?.();
              destroyHls = undefined;
            }
          });
          hls.loadSource(source.url);
          hls.attachMedia(video);
        })
        .catch(() => {
          if (cancelled) return;
          const message =
            "The HLS player could not be loaded. Please try again or use a direct MP4/WebM link.";
          setError(message);
        });
    }

    return () => {
      cancelled = true;
      video.removeEventListener("error", handleVideoError);
      destroyHls?.();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [source.url, source.format]);

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        controls
        playsInline
        preload="metadata"
        poster={posterUrl}
        aria-label={`Video player for ${title}`}
      />
      {error && (
        <div
          role="alert"
          className="absolute inset-x-0 bottom-14 mx-auto flex max-w-xl items-start gap-3 rounded-lg border border-red-400/20 bg-[#160d10]/95 p-4 text-sm text-red-100 shadow-xl"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
