/* --------------------------------------------------------------------------
   Jiakang Zhang — Architectural Design Portfolio 2027
   Offline page viewer. No dependencies, no network requests.
   -------------------------------------------------------------------------- */

(() => {
  'use strict';

  const TOTAL_PAGES = 22;
  const MIN_VISIBLE_PAGE = 1;

  const pad = (number) => String(number).padStart(2, '0');
  const pageSrc = (page) => `pages/page-${pad(page)}.webp`;
  const thumbSrc = (page) => `thumbs/thumb-${pad(page)}.webp`;
  const clampPage = (page) => Math.min(TOTAL_PAGES, Math.max(MIN_VISIBLE_PAGE, page));

  const $ = (id) => document.getElementById(id);

  const elements = {
    contentsToggle: $('contentsToggle'),
    contentsRail: $('contentsRail'),
    contentsClose: $('contentsClose'),
    scrim: $('scrim'),
    thumbGrid: $('thumbGrid'),
    stageView: $('stageView'),
    pageImage: $('pageImage'),
    prevButton: $('prevButton'),
    nextButton: $('nextButton'),
    prevFooter: $('prevFooter'),
    nextFooter: $('nextFooter'),
    currentPage: $('currentPage'),
    totalPages: $('totalPages'),
    progressFill: $('progressFill'),
    viewerHint: $('viewerHint'),
    loadingText: $('loadingText'),
    pageAnnouncement: $('pageAnnouncement'),
    zoomDialog: $('zoomDialog'),
    zoomImage: $('zoomImage'),
    zoomPage: $('zoomPage'),
    zoomScroller: $('zoomScroller'),
    zoomClose: $('zoomClose'),
    fullscreenToggle: $('fullscreenToggle'),
    fullscreenLabel: $('fullscreenLabel'),
  };

  const desktopQuery = window.matchMedia('(min-width: 1024px)');
  const touchQuery = window.matchMedia('(hover: none), (pointer: coarse)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentPage = 1;
  let fullscreenSupported = false;
  let thumbs = [];
  let preloaded = new Set();
  let swipeStart = null;
  let lastSwipeAt = 0;

  function onMediaChange(query, handler) {
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler);
    } else if (typeof query.addListener === 'function') {
      query.addListener(handler);
    }
  }

  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  /* ------------------------------------------------------------------------
     Thumbnails
     ------------------------------------------------------------------------ */

  function buildThumbnails() {
    const fragment = document.createDocumentFragment();

    for (let page = 1; page <= TOTAL_PAGES; page += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thumb';
      button.dataset.page = String(page);
      button.setAttribute('aria-label', `Go to page ${page}`);

      const image = document.createElement('img');
      image.src = thumbSrc(page);
      image.alt = '';
      image.width = 300;
      image.height = 388;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.draggable = false;

      const number = document.createElement('span');
      number.className = 'thumb-num';
      number.textContent = pad(page);

      button.append(image, number);
      fragment.append(button);
    }

    elements.thumbGrid.append(fragment);
    thumbs = Array.from(elements.thumbGrid.querySelectorAll('.thumb'));
  }

  function syncActiveThumb() {
    for (const thumb of thumbs) {
      const active = Number(thumb.dataset.page) === currentPage;
      thumb.classList.toggle('is-active', active);

      if (active) {
        thumb.setAttribute('aria-current', 'page');
      } else {
        thumb.removeAttribute('aria-current');
      }
    }

    if (!isRailOpen()) return;

    const activeThumb = thumbs[currentPage - 1];
    if (!activeThumb) return;

    activeThumb.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  /* ------------------------------------------------------------------------
     Contents rail
     ------------------------------------------------------------------------ */

  function isRailOpen() {
    return desktopQuery.matches
      ? !document.body.classList.contains('rail-collapsed')
      : document.body.classList.contains('rail-open');
  }

  function setRailOpen(open) {
    if (desktopQuery.matches) {
      document.body.classList.toggle('rail-collapsed', !open);
      document.body.classList.remove('rail-open');
    } else {
      document.body.classList.toggle('rail-open', open);
      document.body.classList.remove('rail-collapsed');
    }

    if (open) {
      elements.contentsRail.removeAttribute('inert');
    } else {
      elements.contentsRail.setAttribute('inert', '');
    }

    elements.contentsToggle.setAttribute('aria-expanded', String(open));

    if (open) {
      window.requestAnimationFrame(() => {
        const activeThumb = thumbs[currentPage - 1];
        if (activeThumb) {
          activeThumb.scrollIntoView({
            block: 'nearest',
            inline: 'nearest',
            behavior: 'auto',
          });
        }
      });
    }
  }

  function closeMobileRail() {
    setRailOpen(false);
    elements.contentsToggle.focus({ preventScroll: true });
  }

  function setupRail() {
    setRailOpen(desktopQuery.matches);

    elements.contentsToggle.addEventListener('click', () => {
      setRailOpen(!isRailOpen());
    });

    elements.contentsClose.addEventListener('click', closeMobileRail);
    elements.scrim.addEventListener('click', closeMobileRail);

    elements.thumbGrid.addEventListener('click', (event) => {
      const thumb = event.target instanceof Element ? event.target.closest('.thumb') : null;
      if (!thumb) return;

      renderPage(Number(thumb.dataset.page));

      if (!desktopQuery.matches) {
        setRailOpen(false);
        elements.pageImage.focus({ preventScroll: true });
      }
    });

    onMediaChange(desktopQuery, () => {
      document.body.classList.remove('rail-open', 'rail-collapsed');
      setRailOpen(desktopQuery.matches);
    });
  }

  /* ------------------------------------------------------------------------
     Page loading and navigation
     ------------------------------------------------------------------------ */

  function preloadAround(page) {
    const targets = [page + 1, page + 2, page - 1];

    for (const target of targets) {
      if (target < 1 || target > TOTAL_PAGES || preloaded.has(target)) continue;

      const image = new Image();
      image.decoding = 'async';
      image.src = pageSrc(target);
      preloaded.add(target);
    }
  }

  function syncUI() {
    const first = currentPage === 1;
    const last = currentPage === TOTAL_PAGES;

    elements.currentPage.textContent = pad(currentPage);
    elements.totalPages.textContent = pad(TOTAL_PAGES);
    elements.prevButton.disabled = first;
    elements.prevFooter.disabled = first;
    elements.nextButton.disabled = last;
    elements.nextFooter.disabled = last;
    elements.progressFill.style.transform = `scaleX(${currentPage / TOTAL_PAGES})`;
    elements.pageAnnouncement.textContent = `Page ${currentPage} of ${TOTAL_PAGES}`;

    syncActiveThumb();

    if (elements.zoomDialog.open) {
      elements.zoomPage.textContent = `Page ${pad(currentPage)} / ${pad(TOTAL_PAGES)}`;
    }
  }

  function renderPage(requestedPage, options = {}) {
    const { updateHash = true, initial = false } = options;
    const page = clampPage(requestedPage);

    if (!initial && page === currentPage) return;

    currentPage = page;

    const image = elements.pageImage;
    const src = pageSrc(page);

    if (image.getAttribute('src') !== src) {
      elements.stageView.classList.remove('is-error');
      elements.stageView.classList.add('is-loading');
      elements.loadingText.textContent = `Loading page ${pad(page)}`;
      image.src = src;
    }

    image.alt = `Architectural Design Portfolio 2027, page ${page}`;
    image.setAttribute('aria-label', `Zoom in on page ${page}`);

    syncUI();
    preloadAround(page);

    if (updateHash) {
      try {
        window.history.replaceState(null, '', `#page=${page}`);
      } catch (_) {
        /* Some local-file browser contexts disallow history updates. */
      }
    }

    if (elements.zoomDialog.open) {
      updateZoom(true);
    }
  }

  function handlePageLoad() {
    if (elements.pageImage.getAttribute('src') !== pageSrc(currentPage)) return;
    elements.stageView.classList.remove('is-loading', 'is-error');
  }

  function handlePageError() {
    if (elements.pageImage.getAttribute('src') !== pageSrc(currentPage)) return;

    elements.stageView.classList.remove('is-loading');
    elements.stageView.classList.add('is-error');
    elements.loadingText.textContent = `Page ${pad(currentPage)} could not be loaded`;
  }

  function pageFromHash() {
    const match = window.location.hash.match(/^#(?:page=)?(\d+)$/i);
    if (!match) return null;
    return clampPage(Number(match[1]));
  }

  /* ------------------------------------------------------------------------
     Zoom dialog
     ------------------------------------------------------------------------ */

  function updateZoom(resetScroll) {
    const src = pageSrc(currentPage);

    if (elements.zoomImage.getAttribute('src') !== src) {
      elements.zoomImage.src = src;
    }

    elements.zoomImage.alt =
      `Architectural Design Portfolio 2027, page ${currentPage}, enlarged`;
    elements.zoomPage.textContent = `Page ${pad(currentPage)} / ${pad(TOTAL_PAGES)}`;

    if (resetScroll) {
      elements.zoomScroller.scrollTop = 0;
      elements.zoomScroller.scrollLeft = 0;
    }
  }

  function openZoom() {
    if (!elements.zoomDialog || typeof elements.zoomDialog.showModal !== 'function') {
      window.open(pageSrc(currentPage), '_blank', 'noopener');
      return;
    }

    if (elements.zoomDialog.open) return;

    updateZoom(true);

    try {
      elements.zoomDialog.showModal();
    } catch (_) {
      window.open(pageSrc(currentPage), '_blank', 'noopener');
      return;
    }

    window.requestAnimationFrame(() => {
      elements.zoomScroller.scrollTop = 0;
      elements.zoomScroller.scrollLeft = 0;
    });
  }

  function setupZoom() {
    elements.pageImage.addEventListener('click', () => {
      if (performance.now() - lastSwipeAt < 500) return;
      openZoom();
    });

    elements.pageImage.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openZoom();
    });

    elements.zoomClose.addEventListener('click', () => {
      elements.zoomDialog.close();
    });

    elements.zoomScroller.addEventListener('click', (event) => {
      if (event.target === elements.zoomScroller) {
        elements.zoomDialog.close();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Fullscreen
     ------------------------------------------------------------------------ */

  function isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async function toggleFullscreen() {
    try {
      if (isFullscreen()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } else {
        const root = document.documentElement;

        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
        }
      }
    } catch (_) {
      /* Fullscreen can be rejected by browser or OS policy. */
    }
  }

  function syncFullscreenButton() {
    if (!fullscreenSupported) return;

    const active = isFullscreen();
    const label = active ? 'Exit fullscreen' : 'Enter fullscreen';

    elements.fullscreenToggle.setAttribute('aria-label', label);
    elements.fullscreenToggle.title = active ? 'Exit fullscreen (F)' : 'Fullscreen (F)';

    if (elements.fullscreenLabel) {
      elements.fullscreenLabel.textContent = active ? 'Exit' : 'Fullscreen';
    }
  }

  function setupFullscreen() {
    const root = document.documentElement;
    fullscreenSupported = Boolean(root.requestFullscreen || root.webkitRequestFullscreen);

    if (!fullscreenSupported) {
      elements.fullscreenToggle.hidden = true;
      return;
    }

    elements.fullscreenToggle.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFullscreenButton);
    document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
    syncFullscreenButton();
  }

  /* ------------------------------------------------------------------------
     Hint copy and touch gestures
     ------------------------------------------------------------------------ */

  function updateHint() {
    if (!elements.viewerHint) return;

    if (touchQuery.matches) {
      elements.viewerHint.textContent = 'Swipe to navigate · tap to zoom';
    } else if (fullscreenSupported) {
      elements.viewerHint.textContent = '← → navigate · click to zoom · F fullscreen';
    } else {
      elements.viewerHint.textContent = '← → navigate · click to zoom';
    }
  }

  function setupSwipe() {
    elements.stageView.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      if (event.target instanceof Element && event.target.closest('button, a')) return;

      swipeStart = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
    });

    window.addEventListener('pointerup', (event) => {
      if (!swipeStart || event.pointerId !== swipeStart.id) return;

      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;

      if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.2) return;

      lastSwipeAt = performance.now();

      if (dx < 0) {
        renderPage(currentPage + 1);
      } else {
        renderPage(currentPage - 1);
      }
    });

    window.addEventListener('pointercancel', () => {
      swipeStart = null;
    });
  }

  /* ------------------------------------------------------------------------
     Keyboard shortcuts
     ------------------------------------------------------------------------ */

  function isInteractiveTarget(target) {
    return (
      target instanceof Element &&
      Boolean(
        target.closest(
          'button, a, input, textarea, select, summary, [role="button"], [contenteditable="true"]'
        )
      )
    );
  }

  function setupKeyboard() {
    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      const zoomOpen = elements.zoomDialog.open;

      if (event.key === 'Escape') {
        if (!zoomOpen && !desktopQuery.matches && isRailOpen()) {
          event.preventDefault();
          setRailOpen(false);
          elements.contentsToggle.focus({ preventScroll: true });
        }
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          renderPage(currentPage - 1);
          break;

        case 'ArrowRight':
          event.preventDefault();
          renderPage(currentPage + 1);
          break;

        case 'PageUp':
          if (zoomOpen) return;
          event.preventDefault();
          renderPage(currentPage - 1);
          break;

        case 'PageDown':
          if (zoomOpen) return;
          event.preventDefault();
          renderPage(currentPage + 1);
          break;

        case 'Home':
          if (zoomOpen) return;
          event.preventDefault();
          renderPage(1);
          break;

        case 'End':
          if (zoomOpen) return;
          event.preventDefault();
          renderPage(TOTAL_PAGES);
          break;

        case ' ':
          if (zoomOpen || isInteractiveTarget(event.target)) return;
          event.preventDefault();
          renderPage(currentPage + (event.shiftKey ? -1 : 1));
          break;

        case 'f':
        case 'F':
          if (!fullscreenSupported) return;
          event.preventDefault();
          toggleFullscreen();
          break;

        case 't':
        case 'T':
          if (zoomOpen) return;
          event.preventDefault();
          setRailOpen(!isRailOpen());
          break;

        default:
          break;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Start
     ------------------------------------------------------------------------ */

  function init() {
    elements.totalPages.textContent = pad(TOTAL_PAGES);

    buildThumbnails();

    elements.prevButton.addEventListener('click', () => renderPage(currentPage - 1));
    elements.nextButton.addEventListener('click', () => renderPage(currentPage + 1));
    elements.prevFooter.addEventListener('click', () => renderPage(currentPage - 1));
    elements.nextFooter.addEventListener('click', () => renderPage(currentPage + 1));

    elements.pageImage.addEventListener('load', handlePageLoad);
    elements.pageImage.addEventListener('error', handlePageError);

    setupRail();
    setupZoom();
    setupFullscreen();
    setupSwipe();
    setupKeyboard();

    updateHint();
    onMediaChange(touchQuery, updateHint);

    window.addEventListener('hashchange', () => {
      const page = pageFromHash();
      if (page !== null && page !== currentPage) {
        renderPage(page, { updateHash: false });
      }
    });

    const initialPage = pageFromHash() || 1;
    renderPage(initialPage, { updateHash: false, initial: true });

    if (elements.pageImage.complete) {
      if (elements.pageImage.naturalWidth > 0) {
        elements.stageView.classList.remove('is-loading', 'is-error');
      } else {
        handlePageError();
      }
    } else {
      elements.stageView.classList.add('is-loading');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
