(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  const api = factory();
  root.BilibiliStateBridge = api;

  const payload = {
    source: "topic-assistant-extension-page-bridge",
    type: "BILIBILI_INITIAL_STATE",
    state: api.buildBilibiliInitialStatePayload(root.__INITIAL_STATE__ || null),
  };

  root.postMessage(payload, root.location.origin);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function buildBilibiliInitialStatePayload(state) {
    const pages = Array.isArray(state?.videoData?.pages) ? state.videoData.pages : [];
    const season = state?.videoData?.ugc_season;
    const sections = Array.isArray(season?.sections) ? season.sections : [];

    return {
      bvid: typeof state?.bvid === "string" ? state.bvid : "",
      videoData: {
        title: typeof state?.videoData?.title === "string" ? state.videoData.title : "",
        pages: pages.map((page) => ({
          page: Number(page?.page) || 0,
          part: typeof page?.part === "string" ? page.part : "",
          duration: Number(page?.duration) || 0,
        })),
        ...(sections.length > 0 && {
          ugc_season: {
            title: typeof season.title === "string" ? season.title : "",
            sections: sections.map((section) => ({
              episodes: (Array.isArray(section?.episodes) ? section.episodes : []).map((episode) => ({
                bvid: typeof episode?.bvid === "string" ? episode.bvid : "",
                title: typeof episode?.title === "string" ? episode.title : "",
                arc: { duration: Number(episode?.arc?.duration) || undefined },
              })),
            })),
          },
        }),
      },
    };
  }

  return {
    buildBilibiliInitialStatePayload,
  };
});
