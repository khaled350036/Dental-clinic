(() => {
  'use strict';

  /* ---------------------------------------------------------
     1) قائمة الجوال
     --------------------------------------------------------- */
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------------------------------------------------------
     2) شريط تقدم القراءة (بشكل قوس ابتسامة)
     --------------------------------------------------------- */
  const smileFill = document.querySelector('.smile-fill');
  const SMILE_PATH_LENGTH = 320;

  function updateSmileProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
    const offset = SMILE_PATH_LENGTH - (SMILE_PATH_LENGTH * ratio);
    if (smileFill) smileFill.style.strokeDashoffset = String(offset);
  }
  document.addEventListener('scroll', updateSmileProgress, { passive: true });
  updateSmileProgress();

  /* ---------------------------------------------------------
     3) الكشف عند التمرير (Reveal on scroll)
     --------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => revealObserver.observe(el));

  /* ---------------------------------------------------------
     4) عداد الإحصائيات
     --------------------------------------------------------- */
  const statNums = document.querySelectorAll('.stat-num');
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10) || 0;
      const suffix = el.dataset.suffix || '';
      const duration = 1400;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statObserver.unobserve(el);
    });
  }, { threshold: 0.5 });
  statNums.forEach(el => statObserver.observe(el));

  /* ---------------------------------------------------------
     5) رسم أسنان SVG توليديًا (الهيرو + قسم قبل/بعد)
     --------------------------------------------------------- */
  function buildTeeth(container, { count, x0, x1, y, widthMode }) {
    const ns = 'http://www.w3.org/2000/svg';
    const step = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + step * (i + 0.5);
      const w = step * 0.72;
      const h = widthMode === 'after' ? 34 + (i % 2 === 0 ? 4 : 0) : 26 + (i % 3) * 3;
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(cx - w / 2));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(w));
      rect.setAttribute('height', String(h));
      rect.setAttribute('rx', '6');
      container.appendChild(rect);
    }
  }

  const teethAfter = document.querySelector('.teeth-after');
  const teethBefore = document.querySelector('.teeth-before');
  if (teethAfter) {
    buildTeeth(teethAfter, { count: 8, x0: 70, x1: 330, y: 108, widthMode: 'after' });
    teethAfter.setAttribute('fill', '#FFFFFF');
    teethAfter.setAttribute('stroke', '#E4D9C4');
    teethAfter.setAttribute('stroke-width', '1');
  }
  if (teethBefore) {
    buildTeeth(teethBefore, { count: 8, x0: 70, x1: 330, y: 108, widthMode: 'before' });
    teethBefore.setAttribute('fill', '#E6C98A');
    teethBefore.setAttribute('stroke', '#C7A05C');
    teethBefore.setAttribute('stroke-width', '1');
  }

  const heroTeeth = document.querySelector('.hero-teeth');
  if (heroTeeth) {
    const ns = 'http://www.w3.org/2000/svg';
    const pointsOnArc = 9;
    for (let i = 0; i < pointsOnArc; i++) {
      const t = i / (pointsOnArc - 1);
      const x = 90 + t * 240;
      const y = 190 + Math.sin(Math.PI * t) * 130;
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', String(x));
      circle.setAttribute('cy', String(y));
      circle.setAttribute('r', i % 2 === 0 ? '7' : '5');
      circle.setAttribute('fill', i % 3 === 0 ? '#C9963E' : '#74927A');
      circle.setAttribute('opacity', '0.85');
      heroTeeth.appendChild(circle);
    }
  }

  /* ---------------------------------------------------------
     6) شريحة المقارنة قبل/بعد (السحب)
     --------------------------------------------------------- */
  const compareWidget = document.getElementById('compareWidget');
  const compareFrame = compareWidget ? compareWidget.querySelector('.compare-frame') : null;
  const compareBefore = document.getElementById('compareBefore');
  const compareHandle = document.getElementById('compareHandle');
  const isRTL = document.documentElement.dir === 'rtl';

  function setComparePosition(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    if (isRTL) {
      compareBefore.style.clipPath = `inset(0 0 0 ${clamped}%)`;
      compareHandle.style.insetInlineStart = `${clamped}%`;
    } else {
      compareBefore.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
      compareHandle.style.insetInlineStart = `${clamped}%`;
    }
    compareHandle.setAttribute('aria-valuenow', String(Math.round(clamped)));
  }

  if (compareFrame && compareHandle) {
    let dragging = false;

    function percentFromClientX(clientX) {
      const rect = compareFrame.getBoundingClientRect();
      let ratio = (clientX - rect.left) / rect.width;
      if (isRTL) ratio = 1 - ratio;
      return ratio * 100;
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      setComparePosition(percentFromClientX(clientX));
    }
    function stopDrag() { dragging = false; }

    compareHandle.addEventListener('pointerdown', () => { dragging = true; });
    compareFrame.addEventListener('pointerdown', (e) => {
      dragging = true;
      setComparePosition(percentFromClientX(e.clientX));
    });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);

    compareHandle.addEventListener('keydown', (e) => {
      const current = parseFloat(compareHandle.getAttribute('aria-valuenow')) || 50;
      if (e.key === 'ArrowLeft') { setComparePosition(isRTL ? current + 5 : current - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setComparePosition(isRTL ? current - 5 : current + 5); e.preventDefault(); }
    });

    setComparePosition(50);
  }

  /* ---------------------------------------------------------
     7) الأسئلة الشائعة (أكورديون)
     --------------------------------------------------------- */
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const answer = btn.nextElementSibling;
      const isOpen = btn.getAttribute('aria-expanded') === 'true';

      document.querySelectorAll('.faq-question').forEach(other => {
        other.setAttribute('aria-expanded', 'false');
        other.nextElementSibling.style.maxHeight = null;
      });

      if (!isOpen) {
        btn.setAttribute('aria-expanded', 'true');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  /* ---------------------------------------------------------
     9) نموذج الحجز — تحقق واجهة أمامية فقط
     --------------------------------------------------------- */
  const bookingForm = document.getElementById('bookingForm');
  const formSuccess = document.getElementById('formSuccess');

  function showError(fieldName, message) {
    const errorEl = bookingForm.querySelector(`.field-error[data-for="${fieldName}"]`);
    const inputEl = bookingForm.querySelector(`[name="${fieldName}"]`);
    if (errorEl) errorEl.textContent = message || '';
    if (inputEl) inputEl.classList.toggle('invalid', Boolean(message));
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const fullName = bookingForm.fullName.value.trim();
      if (fullName.length < 3) {
        showError('fullName', 'برجاء إدخال الاسم بالكامل');
        valid = false;
      } else showError('fullName', '');

      const phone = bookingForm.phone.value.trim();
      const phonePattern = /^01[0-2,5]{1}[0-9]{8}$/;
      if (!phonePattern.test(phone)) {
        showError('phone', 'برجاء إدخال رقم هاتف مصري صحيح (11 رقمًا)');
        valid = false;
      } else showError('phone', '');

      const service = bookingForm.service.value;
      if (!service) {
        showError('service', 'برجاء اختيار الخدمة المطلوبة');
        valid = false;
      } else showError('service', '');

      const date = bookingForm.date.value;
      if (!date) {
        showError('date', 'برجاء اختيار التاريخ المفضل');
        valid = false;
      } else showError('date', '');

      if (!valid) return;

      formSuccess.classList.add('show');
      bookingForm.reset();
      formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      setTimeout(() => formSuccess.classList.remove('show'), 6000);
    });
  }

})();
