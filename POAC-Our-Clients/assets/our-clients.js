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

  // Mobile device mockups are deliberately static: no inner scrolling, visible scrollbar, or CSS motion.
  document.querySelectorAll('.phone-device iframe').forEach((frame) => {
    frame.setAttribute('scrolling', 'no');
    frame.setAttribute('tabindex', '-1');
    const freezePreview = () => {
      try {
        const doc = frame.contentDocument;
        if (!doc || !doc.head || doc.getElementById('poac-static-phone-preview')) return;
        const style = doc.createElement('style');
        style.id = 'poac-static-phone-preview';
        style.textContent = `
          html, body { overflow: hidden !important; scrollbar-width: none !important; scroll-behavior: auto !important; }
          html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
          *, *::before, *::after { animation: none !important; transition: none !important; }
        `;
        doc.head.appendChild(style);
      } catch (_) {
        // If the live preview is temporarily unavailable, the outer phone frame remains stable.
      }
    };
    frame.addEventListener('load', freezePreview);
    freezePreview();
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
