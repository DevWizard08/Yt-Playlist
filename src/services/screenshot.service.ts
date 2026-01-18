export function buildScreenshots(
  videoId: string,
  moments: any[]
) {
  return moments.map(m => ({
    time: m.timestamp_seconds,
    reason: m.reason,
    imageUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
  }));
}
