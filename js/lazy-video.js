/* ----------------------------------------------------------------
   Lazy Video
   ----------------------------------------------------------------
   Videos with a data-src only start downloading once they come
   near the screen. Until then the poster image shows, so the page
   looks the same but loads faster.

   Usage: <video data-src="clip.mp4" poster="clip.webp" autoplay muted loop playsinline>
---------------------------------------------------------------- */

const lazyVideos = document.querySelectorAll("video[data-src]");

const videoObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      const video = entry.target;
      video.src = video.dataset.src;
      video.removeAttribute("data-src");
      videoObserver.unobserve(video);
    });
  },
  {
    // Starts loading a screen ahead so it's playing by the time it's seen
    rootMargin: "100% 0px",
  },
);

lazyVideos.forEach((video) => {
  videoObserver.observe(video);
});
