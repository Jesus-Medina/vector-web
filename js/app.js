/* ==========================================================================
   VECTOR VEC-01 — Deep Field Labs
   Silky Scroll Architecture (Lenis + GSAP ScrollTrigger + GPU Transforms)
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const isDesktopSticky = () => !reducedMotion && hasGSAP && window.innerWidth > 820;

  /* ------------------------------------------------------------------------
     0. Smooth Inertia Scroll (Lenis synced to GSAP ticker)
     ------------------------------------------------------------------------ */
  let lenis = null;

  if (!reducedMotion && typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      syncTouch: false,
    });

    if (hasGSAP) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  function smoothScrollTo(targetOrY, offset = 0) {
    if (lenis) {
      lenis.scrollTo(targetOrY, { offset, duration: 1.05 });
      return;
    }
    let y = 0;
    if (typeof targetOrY === 'number') {
      y = targetOrY + offset;
    } else if (targetOrY instanceof Element) {
      y = window.scrollY + targetOrY.getBoundingClientRect().top + offset;
    }
    window.scrollTo({ top: Math.max(0, y), behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  // Delegate in-page anchor navigation cleanly through Lenis/smoothScrollTo
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const isStickyTarget =
        (target.id === 'modos' || target.id === 'asistente-ia') && isDesktopSticky();
      smoothScrollTo(target, isStickyTarget ? 0 : -48);
    });
  });

  /* ------------------------------------------------------------------------
     1. Mobile Menu & Active Navigation
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!open));
      mobileNav.hidden = open;
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
  const observedSections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = '#' + entry.target.id;
          navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === id));
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => navObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     2. Hero Dual-Device Entrance & Editorial Reveals (GSAP)
     ------------------------------------------------------------------------ */
  if (hasGSAP && !reducedMotion) {
    const gsap = window.gsap;

    gsap.from('.reveal-hero', {
      y: 20,
      opacity: 0,
      duration: 0.85,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    gsap.from('.vector-rule', {
      scaleX: 0,
      duration: 0.9,
      delay: 0.22,
      ease: 'power3.out',
      clearProps: 'transform',
    });

    // Ambos modos comparten escala y movimiento, incluso al hacer scroll.
    gsap.from('.hero-dual-devices', {
      y: 34,
      opacity: 0,
      duration: 1.05,
      delay: 0.14,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    gsap.to('#heroDualStage', {
      y: -28,
      ease: 'none',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.65,
      },
    });

    gsap.utils.toArray('.reveal-up').forEach((el) => {
      gsap.from(el, {
        y: 24,
        opacity: 0,
        duration: 0.72,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      });
    });

    gsap.utils.toArray('.parallax-img').forEach((img) => {
      gsap.fromTo(
        img,
        { yPercent: -3.5 },
        {
          yPercent: 3.5,
          ease: 'none',
          scrollTrigger: {
            trigger: img.parentElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.65,
          },
        }
      );
    });
  }

  /* ------------------------------------------------------------------------
     3. Section 2: Capture -> Process -> Solve (Direct Interactive + Autoplay)
     ------------------------------------------------------------------------ */
  const captureTrack = document.getElementById('captura');
  const capImgs = [
    document.getElementById('capImg0'),
    document.getElementById('capImg1'),
    document.getElementById('capImg2'),
  ];
  const capScanline = document.getElementById('capScanline');
  const capSteps = Array.from(document.querySelectorAll('#captureStepsList .capture-step'));
  const capJumpBtns = Array.from(document.querySelectorAll('[data-cap-jump]'));
  const capProgressFill = document.getElementById('captureProgressFill');
  const capPhaseLabel = document.getElementById('capturePhaseLabel');

  const capPhaseLabels = ['01 · CAPTURA', '02 · PROCESA', '03 · RESUELVE'];
  const capFractions = [0.333, 0.667, 1.0];
  let activeCapStep = -1;
  let capTimer = null;
  let capManualLock = false;

  function applyCaptureStep(stepIndex) {
    const idx = clamp(stepIndex, 0, 2);
    if (idx !== activeCapStep) {
      activeCapStep = idx;
      capImgs.forEach((img, i) => {
        if (img) img.classList.toggle('is-visible', i === idx);
      });
      capSteps.forEach((li, i) => li.classList.toggle('is-active', i === idx));
      if (capScanline) capScanline.classList.toggle('is-scanning', idx === 1);
      if (capPhaseLabel) capPhaseLabel.textContent = capPhaseLabels[idx];
    }
    if (capProgressFill) {
      capProgressFill.style.transform = `scaleX(${capFractions[idx].toFixed(3)})`;
    }
  }

  function startCaptureLoop() {
    if (reducedMotion || capManualLock || capTimer) return;
    capTimer = window.setInterval(() => {
      if (capManualLock) return;
      applyCaptureStep((activeCapStep + 1) % 3);
    }, 3100);
  }

  function stopCaptureLoop() {
    if (capTimer) {
      window.clearInterval(capTimer);
      capTimer = null;
    }
  }

  if (reducedMotion) {
    applyCaptureStep(2);
  } else {
    applyCaptureStep(0);
    if (captureTrack && 'IntersectionObserver' in window) {
      const capObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              startCaptureLoop();
            } else {
              stopCaptureLoop();
            }
          });
        },
        { threshold: 0.35 }
      );
      capObserver.observe(captureTrack);
    }
  }

  capJumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      capManualLock = true;
      stopCaptureLoop();
      applyCaptureStep(Number(btn.dataset.capJump));
    });
  });

  /* ------------------------------------------------------------------------
     4. Section 3: Dos Modos. Un Solo Dispositivo (#modos)
        Desktop (>820px): Agile 165vh sticky with damped lerp smoothing
        Mobile (<=820px): Natural section with instant interactive toggle
     ------------------------------------------------------------------------ */
  const modesTrack = document.getElementById('modos');
  const modeImgAdv = document.getElementById('modeImgAdv');
  const modeKeyPulse = document.getElementById('modeKeyPulse');
  const modeBtnSci = document.getElementById('modeBtnSci');
  const modeBtnAdv = document.getElementById('modeBtnAdv');
  const modeCardSci = document.getElementById('modeCardSci');
  const modeCardAdv = document.getElementById('modeCardAdv');
  const modesProgressFill = document.getElementById('modesProgressFill');
  const modesPhaseLabel = document.getElementById('modesPhaseLabel');

  let modesTarget = 0;
  let modesCurrent = 0;
  let modesStickyActive = false;

  function applyModesProgress(p) {
    const t = clamp(p);
    const fade = clamp((t - 0.32) / 0.28);
    const isAdv = t >= 0.46;
    const isPulsing = t >= 0.26 && t <= 0.54;

    if (modeImgAdv) modeImgAdv.style.opacity = fade.toFixed(4);
    if (modeKeyPulse) modeKeyPulse.classList.toggle('is-pulsing', isPulsing);
    if (modesProgressFill) modesProgressFill.style.transform = `scaleX(${t.toFixed(4)})`;

    if (modesPhaseLabel) {
      if (isPulsing) modesPhaseLabel.textContent = 'PULSANDO MODE';
      else modesPhaseLabel.textContent = isAdv ? 'MODO INTELIGENTE' : 'MODO CIENTÍFICO';
    }

    if (modeCardSci && modeCardAdv) {
      modeCardSci.classList.toggle('is-active', !isAdv);
      modeCardAdv.classList.toggle('is-active', isAdv);
    }

    if (modeBtnSci && modeBtnAdv) {
      modeBtnSci.classList.toggle('is-active', !isAdv);
      modeBtnSci.setAttribute('aria-selected', String(!isAdv));
      modeBtnAdv.classList.toggle('is-active', isAdv);
      modeBtnAdv.setAttribute('aria-selected', String(isAdv));
    }
  }

  function jumpToMode(targetMode) {
    const isAdv = targetMode === 'advanced';
    if (!modesStickyActive || !modesTrack) {
      modesTarget = isAdv ? 1 : 0;
      modesCurrent = modesTarget;
      applyModesProgress(modesTarget);
      return;
    }
    const rect = modesTrack.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const travel = Math.max(1, modesTrack.offsetHeight - window.innerHeight);
    smoothScrollTo(trackTop + travel * (isAdv ? 0.88 : 0.06));
  }

  if (modeBtnSci) modeBtnSci.addEventListener('click', () => jumpToMode('scientific'));
  if (modeBtnAdv) modeBtnAdv.addEventListener('click', () => jumpToMode('advanced'));

  /* ------------------------------------------------------------------------
     5. Section 4: AI Assistant 5-Stage Bounded-Zoom + In-Screen Scroll
        Desktop (>820px): Agile 270vh sticky with damped lerp smoothing
        Mobile (<=820px): Natural flow with 5 interactive animated stage pills
     ------------------------------------------------------------------------ */
  const aiTrack = document.getElementById('asistente-ia');
  const aiDeviceRig = document.getElementById('aiDeviceRig');
  const aiSteps = Array.from(document.querySelectorAll('#aiStepsList .ai-step'));
  const aiJumpBtns = Array.from(document.querySelectorAll('[data-jump-step]'));

  const vsViewMenu = document.getElementById('vsViewMenu');
  const vsViewKeyboard = document.getElementById('vsViewKeyboard');
  const vsViewProcessing = document.getElementById('vsViewProcessing');
  const vsViewResponse = document.getElementById('vsViewResponse');
  const vsTilePhoto = document.getElementById('vsTilePhoto');
  const vsTileWrite = document.getElementById('vsTileWrite');
  const vsTypedText = document.getElementById('vsTypedText');
  const vsKbd = document.getElementById('vsKbd');
  const vsKeySend = document.getElementById('vsKeySend');
  const vsProcFill = document.getElementById('vsProcFill');
  const vsScrollContent = document.getElementById('vsScrollContent');
  const vsControlsLeft = document.getElementById('vsControlsLeft');
  const vsPageCount = document.getElementById('vsPageCount');

  const queryFull = 'Calcula el pH de una solución de HCl 0,025 M';
  const kbdKeys = vsKbd ? Array.from(vsKbd.querySelectorAll('[data-k]')) : [];
  let lastPressedKeyEl = null;
  let activeAiStage = -1;
  let aiTarget = 0;
  let aiCurrent = 0;
  let aiStickyActive = false;
  let aiMobileTween = null;

  function setScreenView(activeEl) {
    [vsViewMenu, vsViewKeyboard, vsViewProcessing, vsViewResponse].forEach((v) => {
      if (v) v.classList.toggle('is-visible', v === activeEl);
    });
  }

  function highlightKbdChar(ch, pressSend) {
    if (lastPressedKeyEl) {
      lastPressedKeyEl.classList.remove('is-pressed');
      lastPressedKeyEl = null;
    }
    if (vsKeySend) vsKeySend.classList.toggle('is-pressed', Boolean(pressSend));
    if (!ch || pressSend) return;

    const upper = ch.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const lookup = /[0-9,.]/.test(ch) ? 'NUM' : ch === ' ' ? ' ' : upper;
    const target = kbdKeys.find((el) => el.dataset.k === lookup);
    if (target) {
      target.classList.add('is-pressed');
      lastPressedKeyEl = target;
    }
  }

  function setActiveStepIndex(idx) {
    if (idx === activeAiStage) return;
    activeAiStage = idx;
    aiSteps.forEach((li, i) => {
      li.classList.toggle('is-active', i === idx);
      if (i === idx && window.innerWidth <= 820) {
        const list = li.parentElement;
        if (list) {
          list.scrollTo({ left: Math.max(0, li.offsetLeft - 16), behavior: 'smooth' });
        }
      }
    });
  }

  function setBottomControls(html, pageText) {
    if (vsControlsLeft && vsControlsLeft.dataset.last !== html) {
      vsControlsLeft.innerHTML = html;
      vsControlsLeft.dataset.last = html;
    }
    if (vsPageCount && vsPageCount.textContent !== pageText) {
      vsPageCount.textContent = pageText;
    }
  }

  function applyAiProgress(p) {
    const t = clamp(p);

    // Bounded progressive zoom toward screen on desktop sticky; flat & legible on mobile
    if (aiDeviceRig) {
      if (reducedMotion || !aiStickyActive) {
        aiDeviceRig.style.transform = 'none';
      } else {
        const maxScale = 1.44;
        const zoomT = easeOutCubic(clamp((t - 0.10) / 0.28));
        const scale = 1 + (maxScale - 1) * zoomT;
        const shiftY = 5 * zoomT;
        aiDeviceRig.style.transform = `translate3d(0, ${shiftY.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
      }
    }

    if (t < 0.18) {
      setActiveStepIndex(0);
      setScreenView(vsViewMenu);
      const focusWrite = t >= 0.09;
      if (vsTilePhoto) vsTilePhoto.classList.toggle('is-selected', !focusWrite);
      if (vsTileWrite) vsTileWrite.classList.toggle('is-selected', focusWrite);
      setBottomControls(
        '<span class="vs-key">&larr; &rarr;</span> Navegar <span class="vs-sep">|</span> <span class="vs-key">=</span> Abrir <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        ''
      );
    } else if (t < 0.42) {
      setActiveStepIndex(1);
      setScreenView(vsViewKeyboard);
      const kt = clamp((t - 0.18) / 0.21);
      const count = Math.round(kt * queryFull.length);
      const typed = queryFull.slice(0, count);
      if (vsTypedText) vsTypedText.textContent = typed;
      highlightKbdChar(count > 0 ? typed[count - 1] : '', t >= 0.395);
      setBottomControls(
        '<span class="vs-key">&uarr;&darr;&larr;&rarr;</span> Tecla <span class="vs-sep">|</span> <span class="vs-key">=</span> Escribir <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        ''
      );
    } else if (t < 0.58) {
      setActiveStepIndex(2);
      setScreenView(vsViewProcessing);
      const pt = clamp((t - 0.42) / 0.16);
      if (vsProcFill) vsProcFill.style.transform = `scaleX(${(0.15 + pt * 0.85).toFixed(4)})`;
      setBottomControls('<span class="vs-key">MODE</span> Cancelar', '');
    } else if (t < 0.77) {
      setActiveStepIndex(3);
      setScreenView(vsViewResponse);
      if (vsScrollContent) vsScrollContent.style.transform = 'translate3d(0, 0%, 0)';
      setBottomControls(
        '<span class="vs-key">&darr;</span> Ver desarrollo <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        '01/02'
      );
    } else {
      setActiveStepIndex(4);
      setScreenView(vsViewResponse);
      const st = easeOutCubic(clamp((t - 0.77) / 0.14));
      if (vsScrollContent) {
        vsScrollContent.style.transform = `translate3d(0, ${-(st * 100).toFixed(2)}%, 0)`;
      }
      setBottomControls(
        '<span class="vs-key">&uarr;&darr;</span> Desplazar <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        '02/02'
      );
    }
  }

  const stageProgressTargets = [0.09, 0.36, 0.50, 0.66, 0.94];
  aiJumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpStep);
      const targetP = stageProgressTargets[idx] ?? 0;
      if (!aiStickyActive || !aiTrack) {
        if (aiMobileTween) aiMobileTween.kill();
        if (hasGSAP && !reducedMotion && (idx === 1 || idx === 2 || idx === 4)) {
          const fromP = idx === 1 ? 0.19 : idx === 2 ? 0.43 : 0.77;
          const proxy = { p: fromP };
          aiMobileTween = window.gsap.to(proxy, {
            p: targetP,
            duration: idx === 1 ? 1.15 : 0.65,
            ease: 'power2.out',
            onUpdate: () => applyAiProgress(proxy.p),
          });
        } else {
          applyAiProgress(targetP);
        }
        return;
      }
      const rect = aiTrack.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const travel = Math.max(1, aiTrack.offsetHeight - window.innerHeight);
      smoothScrollTo(top + travel * targetP);
    });
  });

  // Responsive Sticky Choreography via GSAP matchMedia (Desktop smooth lerp vs Mobile tap)
  if (hasGSAP && !reducedMotion) {
    const mm = window.gsap.matchMedia();

    mm.add('(min-width: 821px)', () => {
      modesStickyActive = Boolean(modesTrack);
      aiStickyActive = Boolean(aiTrack);

      const triggers = [];

      if (modesTrack) {
        triggers.push(
          window.ScrollTrigger.create({
            trigger: modesTrack,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: (self) => {
              modesTarget = self.progress;
            },
          })
        );
      }

      if (aiTrack) {
        triggers.push(
          window.ScrollTrigger.create({
            trigger: aiTrack,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: (self) => {
              aiTarget = self.progress;
            },
          })
        );
      }

      const tickLerp = () => {
        if (modesStickyActive && Math.abs(modesTarget - modesCurrent) > 0.0005) {
          modesCurrent += (modesTarget - modesCurrent) * 0.14;
          applyModesProgress(modesCurrent);
        }
        if (aiStickyActive && Math.abs(aiTarget - aiCurrent) > 0.0004) {
          aiCurrent += (aiTarget - aiCurrent) * 0.14;
          applyAiProgress(aiCurrent);
        }
      };

      applyModesProgress(modesCurrent);
      applyAiProgress(aiCurrent);
      window.gsap.ticker.add(tickLerp);

      return () => {
        window.gsap.ticker.remove(tickLerp);
        triggers.forEach((tr) => tr.kill());
        modesStickyActive = false;
        aiStickyActive = false;
      };
    });

    mm.add('(max-width: 820px)', () => {
      modesStickyActive = false;
      aiStickyActive = false;
      applyModesProgress(0);
      applyAiProgress(0.66);
      return () => {};
    });
  } else {
    applyModesProgress(0);
    applyAiProgress(0.66);
  }

  /* ------------------------------------------------------------------------
     6. Section 5: Interactive Conversation Continuity (#conversacion)
     ------------------------------------------------------------------------ */
  const convTriggers = Array.from(document.querySelectorAll('[data-conv]'));
  const convTag = document.getElementById('convTag');
  const convQ = document.getElementById('convQ');
  const convA = document.getElementById('convA');
  const convCounter = document.getElementById('convCounter');

  const convStates = {
    reply: {
      tag: 'CONTINUAR CONVERSACIÓN',
      q: '› ¿Y cuál es el pOH a 25 °C?',
      a: 'pOH = 14 − 1,60 = <strong>12,40</strong>',
      chip: 'reply',
      counter: '03/03',
    },
    method: {
      tag: 'OTRO PROCEDIMIENTO',
      q: '› Calcula la concentración [OH⁻] en equilibrio',
      a: '[OH⁻] = 10⁻¹²·⁴⁰ ≈ <strong>4,0 × 10⁻¹³ M</strong>',
      chip: 'reply',
      counter: '04/04',
    },
    photo: {
      tag: 'NUEVA FOTOGRAFÍA · EN CONTEXTO',
      q: 'Plano inclinado 30°, m = 5 kg, μₖ = 0,2',
      a: 'Resultado inmediato: <strong>a ≈ 3,20 m/s²</strong>',
      chip: 'photo',
      counter: '01/05',
    },
    options: {
      tag: 'OPCIONES DE SESIÓN',
      q: '• Guardar en Notas   • Copiar resultado',
      a: '• <strong>Abrir historial</strong>   • Nueva consulta',
      chip: 'options',
      counter: 'MENÚ',
    },
  };

  function setConvState(key) {
    const st = convStates[key] || convStates.reply;
    if (convTag) convTag.textContent = st.tag;
    if (convQ) convQ.textContent = st.q;
    if (convA) convA.innerHTML = st.a;
    if (convCounter) convCounter.textContent = st.counter;

    convTriggers.forEach((btn) => {
      const k = btn.dataset.conv;
      if (btn.classList.contains('conv-btn')) {
        const active = k === key;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      } else if (btn.classList.contains('vs-act-chip')) {
        btn.classList.toggle('is-focused', k === st.chip);
      }
    });
  }

  convTriggers.forEach((btn) => {
    btn.addEventListener('click', () => setConvState(btn.dataset.conv));
  });

  /* ------------------------------------------------------------------------
     7. Section 6: Interactive Math Graph f(x) = x² − 4
        Animates smoothly on viewport entry (zero sticky scroll trap)
     ------------------------------------------------------------------------ */
  const graphTrack = document.getElementById('graficos');
  const svgGrid = document.getElementById('svgGrid');
  const svgAxes = document.getElementById('svgAxes');
  const svgSymmetry = document.getElementById('svgSymmetry');
  const svgCurve = document.getElementById('svgCurve');
  const svgRoots = document.getElementById('svgRoots');
  const svgVertex = document.getElementById('svgVertex');
  const svgTrace = document.getElementById('svgTrace');

  const dotRootL = document.getElementById('dotRootL');
  const lblRootL = document.getElementById('lblRootL');
  const dotRootR = document.getElementById('dotRootR');
  const lblRootR = document.getElementById('lblRootR');
  const dotVertex = document.getElementById('dotVertex');
  const lblVertex = document.getElementById('lblVertex');
  const traceV = document.getElementById('traceV');
  const traceDot = document.getElementById('traceDot');

  const mathStatFn = document.getElementById('mathStatFn');
  const mathStatRoots = document.getElementById('mathStatRoots');
  const mathStatVertex = document.getElementById('mathStatVertex');

  const graphTraceRange = document.getElementById('graphTraceRange');
  const traceLiveReadout = document.getElementById('traceLiveReadout');
  const graphZoomIn = document.getElementById('graphZoomIn');
  const graphZoomOut = document.getElementById('graphZoomOut');
  const graphReset = document.getElementById('graphReset');

  const SVG_W = 420;
  const SVG_H = 120;
  let graphZoom = 1.0;
  let graphProgress = reducedMotion ? 1 : 0;
  let userInteractedTrace = false;
  let curveTotalLength = 300;
  let graphAnimTween = null;

  function toSvgX(x) {
    const halfX = 5.8 / graphZoom;
    return ((x + halfX) / (2 * halfX)) * SVG_W;
  }

  function toSvgY(y) {
    const yMax = 3.2 / graphZoom;
    const yMin = -5.6 / graphZoom;
    return ((yMax - y) / (yMax - yMin)) * SVG_H;
  }

  function buildParabolaGeometry() {
    if (!svgGrid || !svgAxes || !svgCurve) return;

    const halfX = 5.8 / graphZoom;
    const yMax = 3.2 / graphZoom;
    const yMin = -5.6 / graphZoom;

    let gridMarkup = '';
    for (let gx = Math.ceil(-halfX); gx <= Math.floor(halfX); gx++) {
      const px = toSvgX(gx).toFixed(1);
      gridMarkup += `<line x1="${px}" y1="0" x2="${px}" y2="${SVG_H}"/>`;
    }
    for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
      const py = toSvgY(gy).toFixed(1);
      gridMarkup += `<line x1="0" y1="${py}" x2="${SVG_W}" y2="${py}"/>`;
    }
    svgGrid.innerHTML = gridMarkup;

    const x0 = toSvgX(0);
    const y0 = toSvgY(0);
    svgAxes.innerHTML = `
      <line x1="8" y1="${y0.toFixed(1)}" x2="${SVG_W - 8}" y2="${y0.toFixed(1)}"/>
      <path d="M${SVG_W - 13} ${(y0 - 3).toFixed(1)} L${SVG_W - 8} ${y0.toFixed(1)} L${SVG_W - 13} ${(y0 + 3).toFixed(1)}" fill="none"/>
      <text x="${SVG_W - 18}" y="${(y0 + 13).toFixed(1)}" fill="rgba(255,255,255,0.58)" stroke="none" font-size="9" font-family="'IBM Plex Mono', monospace">X</text>
      <line x1="${x0.toFixed(1)}" y1="${SVG_H - 6}" x2="${x0.toFixed(1)}" y2="6"/>
      <path d="M${(x0 - 3).toFixed(1)} 11 L${x0.toFixed(1)} 6 L${(x0 + 3).toFixed(1)} 11" fill="none"/>
      <text x="${(x0 + 6).toFixed(1)}" y="14" fill="rgba(255,255,255,0.58)" stroke="none" font-size="9" font-family="'IBM Plex Mono', monospace">Y</text>
    `;

    if (svgSymmetry) {
      svgSymmetry.setAttribute('x1', x0.toFixed(1));
      svgSymmetry.setAttribute('x2', x0.toFixed(1));
    }

    const maxPlotX = Math.min(halfX, Math.sqrt(yMax + 4.4));
    const samples = 110;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const x = -maxPlotX + (2 * maxPlotX * i) / samples;
      const y = x * x - 4;
      d += (i === 0 ? 'M' : 'L') + toSvgX(x).toFixed(2) + ' ' + toSvgY(y).toFixed(2) + ' ';
    }
    svgCurve.setAttribute('d', d.trim());
    curveTotalLength = svgCurve.getTotalLength ? svgCurve.getTotalLength() : 320;
    svgCurve.style.strokeDasharray = `${curveTotalLength}`;

    const rLx = toSvgX(-2);
    const rRx = toSvgX(2);
    const rY = toSvgY(0);
    const vX = toSvgX(0);
    const vY = toSvgY(-4);

    if (dotRootL && lblRootL) {
      dotRootL.setAttribute('cx', rLx.toFixed(1));
      dotRootL.setAttribute('cy', rY.toFixed(1));
      lblRootL.setAttribute('x', (rLx - 56).toFixed(1));
      lblRootL.setAttribute('y', (rY + 15).toFixed(1));
    }
    if (dotRootR && lblRootR) {
      dotRootR.setAttribute('cx', rRx.toFixed(1));
      dotRootR.setAttribute('cy', rY.toFixed(1));
      lblRootR.setAttribute('x', (rRx + 8).toFixed(1));
      lblRootR.setAttribute('y', (rY + 15).toFixed(1));
    }
    if (dotVertex && lblVertex) {
      dotVertex.setAttribute('cx', vX.toFixed(1));
      dotVertex.setAttribute('cy', vY.toFixed(1));
      lblVertex.setAttribute('x', (vX + 10).toFixed(1));
      lblVertex.setAttribute('y', Math.min(SVG_H - 6, vY + 3).toFixed(1));
    }

    applyGraphProgress(graphProgress);
    updateTraceCursor(Number(graphTraceRange ? graphTraceRange.value : 0));
  }

  function applyGraphProgress(p) {
    graphProgress = clamp(p);
    const drawT = easeOutCubic(clamp((graphProgress - 0.04) / 0.56));
    const rootsT = clamp((graphProgress - 0.58) / 0.20);
    const vertexT = clamp((graphProgress - 0.76) / 0.20);

    if (svgCurve) svgCurve.style.strokeDashoffset = (curveTotalLength * (1 - drawT)).toFixed(2);
    if (svgRoots) svgRoots.setAttribute('opacity', rootsT.toFixed(3));
    if (svgVertex) svgVertex.setAttribute('opacity', vertexT.toFixed(3));
    if (svgSymmetry) svgSymmetry.setAttribute('opacity', (vertexT * 0.75).toFixed(3));

    if (mathStatFn) mathStatFn.classList.toggle('is-lit', drawT > 0.08);
    if (mathStatRoots) mathStatRoots.classList.toggle('is-lit', rootsT > 0.4);
    if (mathStatVertex) mathStatVertex.classList.toggle('is-lit', vertexT > 0.4);

    if (svgTrace) {
      svgTrace.setAttribute('opacity', userInteractedTrace || vertexT > 0.75 ? '1' : '0');
    }
  }

  function formatSigned(num) {
    const fixed = Math.abs(num) < 0.005 ? '0.00' : num.toFixed(2);
    return fixed.startsWith('-') ? '−' + fixed.slice(1) : fixed;
  }

  function updateTraceCursor(xVal) {
    const x = Number(xVal);
    const fx = x * x - 4;
    const dfx = 2 * x;
    const sx = toSvgX(x);
    const sy = toSvgY(fx);
    const yAxis0 = toSvgY(0);

    if (traceDot) {
      traceDot.setAttribute('cx', sx.toFixed(2));
      traceDot.setAttribute('cy', sy.toFixed(2));
    }
    if (traceV) {
      traceV.setAttribute('x1', sx.toFixed(2));
      traceV.setAttribute('x2', sx.toFixed(2));
      traceV.setAttribute('y1', yAxis0.toFixed(2));
      traceV.setAttribute('y2', sy.toFixed(2));
    }
    if (traceLiveReadout) {
      traceLiveReadout.innerHTML = `x = <span>${formatSigned(x)}</span> &nbsp;&middot;&nbsp; f(x) = <span>${formatSigned(fx)}</span> &nbsp;&middot;&nbsp; f&prime;(x) = <span>${formatSigned(dfx)}</span>`;
    }
  }

  buildParabolaGeometry();

  if (graphTrack && !reducedMotion && hasGSAP) {
    window.ScrollTrigger.create({
      trigger: graphTrack,
      start: 'top 72%',
      once: true,
      onEnter: () => {
        if (graphProgress >= 1) return;
        const proxy = { p: graphProgress };
        graphAnimTween = window.gsap.to(proxy, {
          p: 1,
          duration: 1.55,
          ease: 'power2.out',
          onUpdate: () => applyGraphProgress(proxy.p),
        });
      },
    });
  } else {
    applyGraphProgress(1);
  }

  function finishGraphImmediately() {
    userInteractedTrace = true;
    if (graphAnimTween) graphAnimTween.kill();
    if (graphProgress < 1) applyGraphProgress(1);
  }

  if (graphTraceRange) {
    graphTraceRange.addEventListener('input', (e) => {
      finishGraphImmediately();
      updateTraceCursor(e.target.value);
    });
  }

  if (graphZoomIn) {
    graphZoomIn.addEventListener('click', () => {
      graphZoom = clamp(graphZoom + 0.2, 0.75, 1.55);
      finishGraphImmediately();
      buildParabolaGeometry();
    });
  }

  if (graphZoomOut) {
    graphZoomOut.addEventListener('click', () => {
      graphZoom = clamp(graphZoom - 0.2, 0.75, 1.55);
      finishGraphImmediately();
      buildParabolaGeometry();
    });
  }

  if (graphReset) {
    graphReset.addEventListener('click', () => {
      graphZoom = 1.0;
      finishGraphImmediately();
      if (graphTraceRange) graphTraceRange.value = '0';
      buildParabolaGeometry();
      updateTraceCursor(0);
    });
  }

  /* ------------------------------------------------------------------------
     8. Waitlist Form
     ------------------------------------------------------------------------ */
  const waitlistForm = document.getElementById('waitlistForm');
  const waitlistEmail = document.getElementById('waitlistEmail');
  const waitlistFeedback = document.getElementById('waitlistFeedback');

  if (waitlistForm && waitlistEmail && waitlistFeedback) {
    waitlistForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = waitlistEmail.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      waitlistFeedback.classList.remove('is-success', 'is-error');
      if (!valid) {
        waitlistFeedback.textContent = 'Ingresa un correo electrónico válido para solicitar acceso anticipado.';
        waitlistFeedback.classList.add('is-error');
        waitlistEmail.focus();
        return;
      }

      try {
        localStorage.setItem('vector_vec01_updates_email', email);
      } catch (_) {}

      waitlistFeedback.textContent = `¡Listo! Guardamos ${email} en este navegador para avisarte de novedades y acceso anticipado a VECTOR VEC-01.`;
      waitlistFeedback.classList.add('is-success');
      waitlistEmail.value = '';
    });
  }

  /* ------------------------------------------------------------------------
     9. Resize Recalculation
     ------------------------------------------------------------------------ */
  let resizeTimer = null;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildParabolaGeometry();
        if (hasGSAP) window.ScrollTrigger.refresh();
      }, 160);
    },
    { passive: true }
  );
})();
