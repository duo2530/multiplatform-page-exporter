(function () {
  const routerFactory = globalThis.PlatformRouter;
  if (!routerFactory) {
    return;
  }

  const router = routerFactory.createDefaultRouter(globalThis);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "SCRAPE_YOUTUBE_VIDEOS") {
      return false;
    }

    sendResponse(router.scrapePage(document, globalThis.location.href));
    return false;
  });
})();
