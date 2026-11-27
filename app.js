const welcome = document.querySelector('#welcome');
const showroom = document.querySelector('#showroom-content');
const openInvitation = document.querySelector('#open-invitation');
const curtain = document.querySelector('.opening-curtain');
const curtainPanels = [...curtain.querySelectorAll('.curtain-panel')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const soundtrack = document.querySelector('#soundtrack');
const musicButton = document.querySelector('#music-toggle');

soundtrack.volume = 0.35;
function updateMusicControl(isPlaying) {
  musicButton.classList.toggle('is-playing', isPlaying);
  musicButton.setAttribute('aria-label', isPlaying ? 'Tắt nhạc' : 'Bật nhạc');
}
function playSoundtrack() {
  soundtrack.play().catch(() => updateMusicControl(false));
}
soundtrack.addEventListener('playing', () => updateMusicControl(true));
soundtrack.addEventListener('pause', () => updateMusicControl(false));
soundtrack.addEventListener('error', () => updateMusicControl(false));
musicButton.addEventListener('click', () => {
  if (soundtrack.paused) playSoundtrack();
  else soundtrack.pause();
});

// The top edge pulls ahead of the hem while the fabric is moving.
function curtainOutline(bend, isLeft) {
  const edge = [
    [0, 1], [14, .97], [28, .85], [42, .65],
    [56, .43], [70, .24], [85, .08], [100, 0],
  ];
  const points = [[0, 0], ...edge.map(([y, weight]) => [100 - bend * weight, y]), [0, 100]];
  return `polygon(${points.map(([x, y]) => `${isLeft ? x : 100 - x}% ${y}%`).join(', ')})`;
}

function animateCurtain(panel, isLeft) {
  const direction = isLeft ? -1 : 1;
  const drape = [
    { offset: 0, travel: 0, scale: 1, bend: 0 },
    { offset: .32, travel: 29, scale: .96, bend: 6 },
    { offset: .70, travel: 70, scale: .86, bend: 3 },
    { offset: 1, travel: 105, scale: .81, bend: 0 },
  ];
  const useDrape = !reducedMotion.matches;
  const frames = useDrape
    ? drape.map(({ offset, travel, scale, bend }) => ({
      offset,
      transform: `translateX(${direction * travel}%) scaleX(${scale})`,
      clipPath: curtainOutline(bend, isLeft),
    }))
    : [
      { transform: 'translateX(0%)' },
      { transform: `translateX(${direction * 105}%)` },
    ];
  return panel.animate(frames, {
    delay: 500,
    duration: 3550,
    easing: 'cubic-bezier(.38, 0, .35, 1)',
    fill: 'both',
  });
}

openInvitation.addEventListener('click', async () => {
  playSoundtrack();
  document.documentElement.classList.add('opening-invitation');
  welcome.classList.add('is-opening');
  showroom.hidden = false;
  showroom.inert = true;
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (typeof welcome.animate === 'function') {
    const startTime = document.timeline.currentTime;
    curtain.hidden = false;
    const fade = welcome.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 430, easing: 'ease-in-out', fill: 'forwards' },
    );
    const opening = curtainPanels.map((panel, index) => animateCurtain(panel, index === 0));
    const animations = [fade, ...opening];
    if (startTime !== null) {
      animations.forEach((animation) => { animation.startTime = startTime; });
    }
    fade.finished.then(() => {
      welcome.hidden = true;
      welcome.dispatchEvent(new Event('invitation-opened'));
    }).catch(() => { });
    await Promise.allSettled(animations.map((animation) => animation.finished));
    curtain.hidden = true;
    animations.forEach((animation) => animation.cancel());
  }

  if (!welcome.hidden) {
    welcome.hidden = true;
    welcome.dispatchEvent(new Event('invitation-opened'));
  }
  document.documentElement.classList.remove('opening-invitation');
  showroom.inert = false;
  document.querySelector('#showroom-title').focus({ preventScroll: true });
}, { once: true });

const track = document.querySelector('#cinema-slides');
const slides = [...track.querySelectorAll('.photo-button')];
const dots = [...document.querySelectorAll('.carousel-dots button')];
const halfStack = Math.floor(slides.length / 2);
const slideStartDelay = 120;
const slideDuration = 1100;
const slideStagger = 85;
let activeSlide = 0;
let pendingSteps = 0;
let isSliding = false;
let grab = null;
let suppressPhotoClick = false;
track.style.setProperty('--slide-duration', `${slideDuration}ms`);

function renderSlide(index, direction = 0) {
  const hadSlideFocus = slides.includes(document.activeElement);
  activeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, itemIndex) => {
    const position = (itemIndex - activeSlide + slides.length + halfStack) % slides.length - halfStack;
    const isActive = position === 0;
    const previousPosition = Number(slide.dataset.position);
    const phase = previousPosition === direction ? 0 : previousPosition === 0 ? 1 : 2;
    slide.style.setProperty('--slide-delay', `${direction ? slideStartDelay + phase * slideStagger : 0}ms`);
    // Fade a wrapping card back in at the far edge, behind the other photos.
    slide.toggleAttribute('data-wrap', !!direction && Math.abs(previousPosition - position) > halfStack);
    slide.dataset.position = String(position);
    slide.tabIndex = isActive ? 0 : -1;
    const description = slide.querySelector('img').alt;
    slide.setAttribute('aria-label', `Phóng to: ${description}`);
    if (isActive) dots[itemIndex].setAttribute('aria-current', 'true');
    else dots[itemIndex].removeAttribute('aria-current');
  });
  if (hadSlideFocus) slides[activeSlide].focus({ preventScroll: true });
}

function advanceSlides() {
  if (isSliding || pendingSteps === 0) return;
  const direction = Math.sign(pendingSteps);
  pendingSteps -= direction;
  isSliding = true;
  renderSlide(activeSlide + direction, direction);
  window.setTimeout(() => {
    isSliding = false;
    advanceSlides();
  }, slideStartDelay + slideDuration + 2 * slideStagger);
}

function showSlide(index) {
  pendingSteps = (index - activeSlide + slides.length + halfStack) % slides.length - halfStack;
  advanceSlides();
}

function moveSlide(direction) {
  pendingSteps = (pendingSteps + direction) % slides.length;
  advanceSlides();
}

document.querySelector('.previous').addEventListener('click', () => moveSlide(-1));
document.querySelector('.next').addEventListener('click', () => moveSlide(1));
dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
track.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
});
track.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressPhotoClick = false;
  grab = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
track.addEventListener('pointerup', (event) => {
  if (grab?.id !== event.pointerId) return;
  const dx = event.clientX - grab.x;
  const dy = event.clientY - grab.y;
  grab = null;
  if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
  suppressPhotoClick = true;
  moveSlide(dx < 0 ? 1 : -1);
});
track.addEventListener('pointercancel', () => { grab = null; });

const dialog = document.querySelector('#photo-dialog');
const photoStage = document.querySelector('.lightbox-stage');
const largePhoto = document.querySelector('#large-photo');
const photoCount = document.querySelector('#photo-count');
const thumbnailStrip = document.querySelector('.lightbox-thumbnails');
const albumPhotos = slides.map((slide) => slide.querySelector('img'));
let lightboxIndex = 0;
let photoTouchStart = null;

const thumbnails = albumPhotos.map((photo, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `Ảnh ${index + 1}: ${photo.alt}`);
  const preview = document.createElement('img');
  preview.alt = '';
  preview.loading = 'lazy';
  preview.draggable = false;
  preview.src = photo.getAttribute('src').replace(/\.webp$/, '-thumb.webp');
  button.append(preview);
  button.addEventListener('click', () => showLightboxPhoto(index));
  thumbnailStrip.append(button);
  return button;
});

function showLightboxPhoto(index) {
  lightboxIndex = (index + albumPhotos.length) % albumPhotos.length;
  const photo = albumPhotos[lightboxIndex];
  largePhoto.src = photo.currentSrc || photo.src;
  largePhoto.alt = photo.alt;
  photoCount.textContent = `${lightboxIndex + 1} / ${albumPhotos.length}`;
  thumbnails.forEach((thumbnail, position) => {
    if (position === lightboxIndex) thumbnail.setAttribute('aria-current', 'true');
    else thumbnail.removeAttribute('aria-current');
  });
  thumbnails[lightboxIndex].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (!reducedMotion.matches) {
    largePhoto.getAnimations().forEach((animation) => animation.cancel());
    largePhoto.animate([{ opacity: .46 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
}

dialog.querySelector('.lightbox-prev').addEventListener('click', () => showLightboxPhoto(lightboxIndex - 1));
dialog.querySelector('.lightbox-next').addEventListener('click', () => showLightboxPhoto(lightboxIndex + 1));
dialog.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showLightboxPhoto(lightboxIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
photoStage.addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.pointerType === 'touch') {
    photoTouchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
});
photoStage.addEventListener('pointerup', (event) => {
  if (photoTouchStart?.id !== event.pointerId) return;
  const dx = event.clientX - photoTouchStart.x;
  const dy = event.clientY - photoTouchStart.y;
  photoTouchStart = null;
  if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    showLightboxPhoto(lightboxIndex + (dx < 0 ? 1 : -1));
  }
});
photoStage.addEventListener('pointercancel', () => { photoTouchStart = null; });
dialog.addEventListener('close', () => {
  photoTouchStart = null;
  renderSlide(lightboxIndex);
  if (slides.includes(document.activeElement)) slides[activeSlide].focus({ preventScroll: true });
});

slides.forEach((button, index) => {
  button.addEventListener('click', (event) => {
    if (event.detail > 0 && suppressPhotoClick) return;
    pendingSteps = 0;
    dialog.showModal();
    showLightboxPhoto(index);
  });
});

renderSlide(0);

const bookingDialog = document.querySelector('#booking-dialog');
const bookingForm = document.querySelector('#booking-form');
const bookingName = document.querySelector('#booking-name');
const bookingPhone = document.querySelector('#booking-phone');
const bookingDate = document.querySelector('#booking-date');
const bookingStatus = document.querySelector('#booking-status');
const bookingSubmit = bookingForm.querySelector('button[type="submit"]');
let bookingRequest;

document.querySelector('#open-booking').addEventListener('click', () => {
  bookingDate.min = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  bookingDialog.showModal();
});

bookingForm.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
  if (!bookingSubmit.disabled) bookingStatus.textContent = '';
});

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (bookingSubmit.disabled) return;
  const data = new FormData(bookingForm);
  const name = data.get('name').trim();
  const phone = data.get('phone').trim();
  const digits = phone.replace(/[^0-9]/g, '');
  bookingName.setCustomValidity(name ? '' : 'Vui lòng nhập họ và tên.');
  bookingPhone.setCustomValidity(
    /^[+]?[0-9 ().-]+$/.test(phone) && digits.length >= 10 && digits.length <= 11
      ? '' : 'Số điện thoại phải có 10 hoặc 11 chữ số.',
  );
  if (!bookingForm.reportValidity()) return;

  const endpoint = bookingForm.dataset.endpoint.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
    bookingStatus.textContent = 'Form chưa được kết nối với Google Sheets.';
    return;
  }

  const body = new URLSearchParams({ name, phone, date: data.get('date') });
  const details = body.toString();
  if (bookingRequest?.details !== details) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, '0')).join('');
    bookingRequest = { details, id };
  }
  body.set('requestId', bookingRequest.id);
  for (const field of [bookingName, bookingPhone, bookingDate, bookingSubmit]) field.disabled = true;
  bookingStatus.textContent = 'Đang gửi…';
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(endpoint, { method: 'POST', body, signal: controller.signal });
    const result = await response.json();
    if (result?.code === 'DUPLICATE_PHONE') {
      bookingStatus.textContent = 'Số điện thoại đã tồn tại.';
      return;
    }
    if (!response.ok || result.ok !== true || result.requestId !== bookingRequest.id) {
      throw new Error('Booking was not confirmed');
    }
    bookingRequest = undefined;
    bookingForm.reset();
    bookingStatus.textContent = 'Đã gửi yêu cầu. Nam Long AV sẽ liên hệ xác nhận lịch.';
  } catch {
    bookingStatus.textContent = 'Chưa xác nhận được yêu cầu. Vui lòng bấm Gửi để thử lại.';
  } finally {
    window.clearTimeout(timeout);
    for (const field of [bookingName, bookingPhone, bookingDate, bookingSubmit]) field.disabled = false;
  }
});
