(() => {
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const video = document.querySelector('#poac-intro-video');
  const playButton = document.querySelector('#video-play');
  if (video && playButton) {
    playButton.addEventListener('click', async () => {
      try {
        video.controls = true;
        await video.play();
        playButton.hidden = true;
      } catch (error) {
        video.controls = true;
        playButton.setAttribute('aria-label', 'Use the video controls to play the POAC introduction');
      }
    });
    video.addEventListener('pause', () => { if (!video.ended) playButton.hidden = false; });
    video.addEventListener('ended', () => { playButton.hidden = false; });
  }

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
