import axios from 'axios';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

export async function fetchVideoIds(
  playlistId: string
): Promise<string[]> {
  const videoIds: string[] = [];
  let nextPageToken: string | undefined;

  do {
    const res = await axios.get(`${BASE_URL}/playlistItems`, {
      params: {
        part: 'contentDetails',
        playlistId,
        maxResults: 50,
        pageToken: nextPageToken,
        key: process.env.YOUTUBE_API_KEY
      }
    });

    res.data.items.forEach((item: any) => {
      videoIds.push(item.contentDetails.videoId);
    });

    nextPageToken = res.data.nextPageToken;
  } while (nextPageToken);

  return videoIds;
}
