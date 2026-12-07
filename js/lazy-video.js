/* ----------------------------------------------------------------
   Lazy Video
   ----------------------------------------------------------------
   Videos with a data-src only start downloading once they come
   near the screen, and so does a poster in data-poster. The poster
   shows until the video plays, so the page looks the same but
   loads faster.

   Usage: <video data-src="clip.mp4" data-poster="clip.webp" autoplay muted loop playsinline>
---------------------------------------------------------------- */

const lazyVideos = document.querySelectorAll("video[data-src]");

const videoObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      const video = entry.target;
      if (video.dataset.poster) {
        video.poster = video.dataset.poster;
        video.removeAttribute("data-poster");
      }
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

// Every looping video gets a small pause button, so anyone who finds the
// movement distracting can stop it. With reduced motion turned on they
// start paused on the poster instead.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll("video[loop]").forEach((video) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "video-pause";
  video.after(button);

  // "autoplay" holds whether it should be playing, since it may not have loaded yet
  function update() {
    const paused = !video.autoplay;
    button.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    button.classList.toggle("is-paused", paused);
  }

  if (reduceMotion) {
    video.autoplay = false;
    video.pause();
  }

  button.addEventListener("click", () => {
    video.autoplay = !video.autoplay;
    if (video.autoplay) {
      video.play();
    } else {
      video.pause();
    }
    update();
  });

  update();
});
