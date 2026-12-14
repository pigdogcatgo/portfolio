(() => {
  if (!('IntersectionObserver' in window)) return;

  const profile = document.querySelector('.profile');
  const sections = profile.querySelectorAll('[data-reveal]');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) showSection(entry.target);
    }
  }, { rootMargin: '0px 0px -30px 0px' });

  function showSection(section) {
    section.classList.add('is-visible');
    observer.unobserve(section);
  }

  for (const section of sections) {
    if (section.getBoundingClientRect().top < window.innerHeight - 30) showSection(section);
    else observer.observe(section);
  }

  profile.addEventListener('focusin', (event) => {
    const section = event.target.closest('[data-reveal]');
    if (section) showSection(section);
  });

  requestAnimationFrame(() => profile.classList.add('profile-motion'));
})();
