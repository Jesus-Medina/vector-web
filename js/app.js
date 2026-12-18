/* ==========================================================================
   VECTOR (VEC-01) — Deep Field Labs
   Scroll-driven hardware storytelling, dynamic OLED UI & interactive graphing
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
     2. Hero & Editorial Scroll Reveals (GSAP)
     ------------------------------------------------------------------------ */
  if (hasGSAP && !reducedMotion) {
    const gsap = window.gsap;

    // Cinematic Hero entrance
    gsap.from('.reveal-hero', {
      y: 22,
      opacity: 0,
      duration: 0.9,
      stagger: 0.09,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    gsap.from('.vector-rule', {
      scaleX: 0,
      duration: 0.95,
      delay: 0.25,
      ease: 'power3.out',
      clearProps: 'transform',
    });

    gsap.from('#heroDevice', {
      y: 32,
      opacity: 0,
      scale: 0.96,
      duration: 1.15,
      delay: 0.12,
      ease: 'power3.out',
      clearProps: 'opacity,scale',
    });

    // Subtle Hero parallax on scroll away
    gsap.to('#heroDevice', {
      y: -44,
      ease: 'none',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    // Editorial reveal-up blocks
    gsap.utils.toArray('.reveal-up').forEach((el) => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.8,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      });
    });

    // Moderate parallax on keyboard macro
    gsap.utils.toArray('.parallax-img').forEach((img) => {
      gsap.fromTo(
        img,
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: img.parentElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    });
  }

  /* ------------------------------------------------------------------------
     3. Dos Modos. Un Dispositivo. — Scroll-Synced Mode Transition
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

  function applyModesProgress(p) {
    const t = clamp(p);
    const fade = clamp((t - 0.36) / 0.24);
    const isAdv = t >= 0.48;
    const isPulsing = t >= 0.30 && t <= 0.54;

    if (modeImgAdv) modeImgAdv.style.opacity = fade.toFixed(4);
    if (modeKeyPulse) modeKeyPulse.classList.toggle('is-pulsing', isPulsing);
    if (modesProgressFill) modesProgressFill.style.width = `${(t * 100).toFixed(1)}%`;

    if (modesPhaseLabel) {
      if (isPulsing) modesPhaseLabel.textContent = 'PULSANDO MODE';
      else modesPhaseLabel.textContent = isAdv ? 'MODO AVANZADO' : 'MODO CIENTÍFICO';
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

  if (modesTrack && !reducedMotion && hasGSAP) {
    window.ScrollTrigger.create({
      trigger: modesTrack,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => applyModesProgress(self.progress),
    });
  } else {
    applyModesProgress(0);
  }

  function jumpToMode(targetMode) {
    const isAdv = targetMode === 'advanced';
    if (reducedMotion || !modesTrack || !hasGSAP) {
      applyModesProgress(isAdv ? 1 : 0);
      return;
    }
    const rect = modesTrack.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const travel = Math.max(1, modesTrack.offsetHeight - window.innerHeight);
    const targetY = trackTop + travel * (isAdv ? 0.85 : 0.08);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }

  if (modeBtnSci) modeBtnSci.addEventListener('click', () => jumpToMode('scientific'));
  if (modeBtnAdv) modeBtnAdv.addEventListener('click', () => jumpToMode('advanced'));

  /* ------------------------------------------------------------------------
     4. Asistente IA — 6-Stage Sticky Scroll + Bounded Zoom + In-Screen Scroll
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
  const vsFollowupTag = document.getElementById('vsFollowupTag');
  const vsFollowupQ = document.getElementById('vsFollowupQ');
  const vsFollowupA = document.getElementById('vsFollowupA');

  const queryFull = 'Calcula el pH de una solución de HCl 0,025 M';
  const kbdKeys = vsKbd ? Array.from(vsKbd.querySelectorAll('[data-k]')) : [];
  let lastPressedKeyEl = null;
  let activeAiStage = -1;
  let replyVariantIndex = 0;

  const replyVariants = [
    {
      tag: 'CONTINUAR CONVERSACIÓN',
      q: '› ¿Y cuál es el pOH a 25 °C?',
      a: 'pOH = 14 − 1,60 = <strong>12,40</strong>',
    },
    {
      tag: 'CONTINUAR CONVERSACIÓN',
      q: '› ¿Cuál es la concentración [OH⁻]?',
      a: '[OH⁻] = 10⁻¹²·⁴⁰ ≈ <strong>4,0 × 10⁻¹³ M</strong>',
    },
  ];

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
          const targetLeft = Math.max(0, li.offsetLeft - 16);
          list.scrollTo({ left: targetLeft, behavior: 'smooth' });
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

    // Bounded progressive zoom toward screen (hard cap so chassis stays framed)
    if (aiDeviceRig) {
      if (reducedMotion) {
        aiDeviceRig.style.transform = 'none';
      } else {
        const isMobile = window.innerWidth <= 820;
        const maxScale = isMobile ? 1.22 : 1.46;
        const zoomT = easeOutCubic(clamp((t - 0.10) / 0.28));
        const scale = 1 + (maxScale - 1) * zoomT;
        const shiftY = (isMobile ? 2 : 5) * zoomT;
        aiDeviceRig.style.transform = `translate3d(0, ${shiftY.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
      }
    }

    // 6-stage screen state machine
    if (t < 0.15) {
      // Stage 1: Assistant menu
      setActiveStepIndex(0);
      setScreenView(vsViewMenu);
      const focusWrite = t >= 0.075;
      if (vsTilePhoto) vsTilePhoto.classList.toggle('is-selected', !focusWrite);
      if (vsTileWrite) vsTileWrite.classList.toggle('is-selected', focusWrite);
      setBottomControls(
        '<span class="vs-key">&larr; &rarr;</span> Navegar <span class="vs-sep">|</span> <span class="vs-key">=</span> Abrir <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        ''
      );
    } else if (t < 0.35) {
      // Stage 2: Virtual keyboard typing
      setActiveStepIndex(1);
      setScreenView(vsViewKeyboard);
      const kt = clamp((t - 0.15) / 0.175);
      const count = Math.round(kt * queryFull.length);
      const typed = queryFull.slice(0, count);
      if (vsTypedText) vsTypedText.textContent = typed;
      const pressSend = t >= 0.328;
      highlightKbdChar(count > 0 ? typed[count - 1] : '', pressSend);
      setBottomControls(
        '<span class="vs-key">&uarr;&darr;&larr;&rarr;</span> Tecla <span class="vs-sep">|</span> <span class="vs-key">=</span> Escribir <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
        ''
      );
    } else if (t < 0.49) {
      // Stage 3: Processing query
      setActiveStepIndex(2);
      setScreenView(vsViewProcessing);
      const pt = clamp((t - 0.35) / 0.14);
      if (vsProcFill) vsProcFill.style.width = `${(15 + pt * 85).toFixed(1)}%`;
      setBottomControls('<span class="vs-key">MODE</span> Cancelar', '');
    } else {
      // Stages 4, 5 & 6: 3 exact screen-height pages scrolling strictly inside physical screen
      setScreenView(vsViewResponse);

      if (t < 0.65) {
        // Stage 4: Direct result (Slide 1 -> 0%)
        setActiveStepIndex(3);
        if (vsScrollContent) vsScrollContent.style.transform = 'translate3d(0, 0%, 0)';
        setBottomControls(
          '<span class="vs-key">&darr;</span> Ver desarrollo <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
          '01/03'
        );
      } else if (t < 0.85) {
        // Stage 5: Step-by-step development scrolling smoothly from 0% -> -100%
        setActiveStepIndex(4);
        const st = easeOutCubic(clamp((t - 0.65) / 0.11));
        const pct = -(st * 100);
        if (vsScrollContent) {
          vsScrollContent.style.transform = `translate3d(0, ${pct.toFixed(2)}%, 0)`;
        }
        setBottomControls(
          '<span class="vs-key">&uarr;&darr;</span> Desplazar <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
          '02/03'
        );
      } else {
        // Stage 6: Conversation continuation + Responder / Fotografiar / Opciones (-100% -> -200%)
        setActiveStepIndex(5);
        const ct = easeOutCubic(clamp((t - 0.85) / 0.08));
        const pct = -(100 + ct * 100);
        if (vsScrollContent) {
          vsScrollContent.style.transform = `translate3d(0, ${pct.toFixed(2)}%, 0)`;
        }
        setBottomControls(
          '<span class="vs-key">&larr;&rarr;</span> Acción <span class="vs-sep">|</span> <span class="vs-key">=</span> Abrir <span class="vs-sep">|</span> <span class="vs-key">MODE</span> Volver',
          '03/03'
        );
      }
    }
  }

  // ScrollTrigger binding for AI 6-stage sticky choreography
  if (aiTrack && !reducedMotion && hasGSAP) {
    window.ScrollTrigger.create({
      trigger: aiTrack,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => applyAiProgress(self.progress),
    });
    applyAiProgress(0);
  } else {
    // Reduced-motion default: show result ready & allow step button clicking
    applyAiProgress(0.56);
  }

  // Click any of the 6 step items to jump directly to that stage
  const stageProgressTargets = [0.06, 0.29, 0.42, 0.56, 0.76, 0.96];
  aiJumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpStep);
      const targetP = stageProgressTargets[idx] ?? 0;
      if (reducedMotion || !aiTrack || !hasGSAP) {
        applyAiProgress(targetP);
        return;
      }
      const rect = aiTrack.getBoundingClientRect();
      const trackTop = window.scrollY + rect.top;
      const travel = Math.max(1, aiTrack.offsetHeight - window.innerHeight);
      window.scrollTo({ top: trackTop + travel * targetP, behavior: 'smooth' });
    });
  });

  // Interactive Stage 6 Actions: Responder, Fotografiar, Opciones
  const actionButtons = Array.from(document.querySelectorAll('[data-ai-action]'));

  function triggerAiAction(actionName) {
    actionButtons.forEach((btn) => {
      const match = btn.dataset.aiAction === actionName;
      if (btn.classList.contains('action-pill')) btn.classList.toggle('is-active', match);
      if (btn.classList.contains('vs-act-chip')) btn.classList.toggle('is-focused', match);
    });

    if (actionName === 'reply') {
      const v = replyVariants[replyVariantIndex % replyVariants.length];
      replyVariantIndex += 1;
      if (vsFollowupTag) vsFollowupTag.textContent = v.tag;
      if (vsFollowupQ) vsFollowupQ.textContent = v.q;
      if (vsFollowupA) vsFollowupA.innerHTML = v.a;
    } else if (actionName === 'photo') {
      if (vsFollowupTag) vsFollowupTag.textContent = 'MODO CÁMARA · ESTUDIO AUTORIZADO';
      if (vsFollowupQ) vsFollowupQ.textContent = 'Sensor trasero listo para capturar enunciado.';
      if (vsFollowupA) vsFollowupA.innerHTML = 'Ejemplo de física disponible en <strong>Asistencia visual &darr;</strong>';
    } else if (actionName === 'options') {
      if (vsFollowupTag) vsFollowupTag.textContent = 'OPCIONES DE RESPUESTA';
      if (vsFollowupQ) vsFollowupQ.textContent = '• Guardar en Notas   • Copiar pH = 1,60';
      if (vsFollowupA) vsFollowupA.innerHTML = '• <strong>Nueva consulta</strong>   • Limpiar historial';
    }

    // Ensure the user sees Stage 6 inside the screen
    if (activeAiStage !== 5) {
      if (reducedMotion || !aiTrack || !hasGSAP) {
        applyAiProgress(0.96);
      } else {
        const rect = aiTrack.getBoundingClientRect();
        const trackTop = window.scrollY + rect.top;
        const travel = Math.max(1, aiTrack.offsetHeight - window.innerHeight);
        window.scrollTo({ top: trackTop + travel * 0.96, behavior: 'smooth' });
      }
    }
  }

  actionButtons.forEach((btn) => {
    btn.addEventListener('click', () => triggerAiAction(btn.dataset.aiAction));
  });

  /* ------------------------------------------------------------------------
     5. Asistencia Visual — Interactive Physics Verification Tabs
     ------------------------------------------------------------------------ */
  const physicsTabs = Array.from(document.querySelectorAll('.physics-tab'));
  const physicsPanes = Array.from(document.querySelectorAll('.physics-pane'));

  physicsTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.physics;
      physicsTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      physicsPanes.forEach((pane) => {
        pane.classList.toggle('is-active', pane.dataset.physicsPane === key);
      });
    });
  });

  /* ------------------------------------------------------------------------
     6. Gráficos Matemáticos — Scroll-Synced + Interactive f(x) = x² − 4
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
  let graphZoom = 1.0; // 1.0 = default domain x in [-5.8, 5.8], y in [-5.4, 3.6]
  let graphScrollProgress = reducedMotion || window.innerWidth <= 820 ? 1 : 0;
  let userInteractedTrace = false;
  let curveTotalLength = 300;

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

    // 1. Cartesian Grid
    let gridMarkup = '';
    const minGX = Math.ceil(-halfX);
    const maxGX = Math.floor(halfX);
    for (let gx = minGX; gx <= maxGX; gx++) {
      const px = toSvgX(gx).toFixed(1);
      gridMarkup += `<line x1="${px}" y1="0" x2="${px}" y2="${SVG_H}"/>`;
    }
    const minGY = Math.ceil(yMin);
    const maxGY = Math.floor(yMax);
    for (let gy = minGY; gy <= maxGY; gy++) {
      const py = toSvgY(gy).toFixed(1);
      gridMarkup += `<line x1="0" y1="${py}" x2="${SVG_W}" y2="${py}"/>`;
    }
    svgGrid.innerHTML = gridMarkup;

    // 2. X & Y Axes with crisp arrowheads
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

    // 3. Parabola path f(x) = x² - 4
    const maxPlotX = Math.min(halfX, Math.sqrt(yMax + 4.4));
    const samples = 110;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const x = -maxPlotX + (2 * maxPlotX * i) / samples;
      const y = x * x - 4;
      const sx = toSvgX(x).toFixed(2);
      const sy = toSvgY(y).toFixed(2);
      d += (i === 0 ? 'M' : 'L') + sx + ' ' + sy + ' ';
    }
    svgCurve.setAttribute('d', d.trim());
    curveTotalLength = svgCurve.getTotalLength ? svgCurve.getTotalLength() : 320;
    svgCurve.style.strokeDasharray = `${curveTotalLength}`;

    // 4. Key Points: Roots (-2, 0), (2, 0) & Vertex (0, -4)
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

    applyGraphProgress(graphScrollProgress);
    updateTraceCursor(Number(graphTraceRange ? graphTraceRange.value : 0));
  }

  function applyGraphProgress(p) {
    graphScrollProgress = clamp(p);
    const drawT = easeOutCubic(clamp((graphScrollProgress - 0.08) / 0.56));
    const rootsT = clamp((graphScrollProgress - 0.62) / 0.16);
    const vertexT = clamp((graphScrollProgress - 0.78) / 0.16);

    if (svgCurve) {
      svgCurve.style.strokeDashoffset = (curveTotalLength * (1 - drawT)).toFixed(2);
    }
    if (svgRoots) svgRoots.setAttribute('opacity', rootsT.toFixed(3));
    if (svgVertex) svgVertex.setAttribute('opacity', vertexT.toFixed(3));
    if (svgSymmetry) svgSymmetry.setAttribute('opacity', (vertexT * 0.75).toFixed(3));

    if (mathStatFn) mathStatFn.classList.toggle('is-lit', drawT > 0.08);
    if (mathStatRoots) mathStatRoots.classList.toggle('is-lit', rootsT > 0.4);
    if (mathStatVertex) mathStatVertex.classList.toggle('is-lit', vertexT > 0.4);

    if (svgTrace) {
      const showTrace = userInteractedTrace || vertexT > 0.75;
      svgTrace.setAttribute('opacity', showTrace ? '1' : '0');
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

  if (graphTrack && !reducedMotion && hasGSAP && window.innerWidth > 820) {
    window.ScrollTrigger.create({
      trigger: graphTrack,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => applyGraphProgress(self.progress),
    });
  } else {
    applyGraphProgress(1);
  }

  if (graphTraceRange) {
    graphTraceRange.addEventListener('input', (e) => {
      userInteractedTrace = true;
      if (graphScrollProgress < 1) applyGraphProgress(1);
      updateTraceCursor(e.target.value);
    });
  }

  if (graphZoomIn) {
    graphZoomIn.addEventListener('click', () => {
      graphZoom = clamp(graphZoom + 0.2, 0.75, 1.55);
      userInteractedTrace = true;
      if (graphScrollProgress < 1) applyGraphProgress(1);
      buildParabolaGeometry();
    });
  }

  if (graphZoomOut) {
    graphZoomOut.addEventListener('click', () => {
      graphZoom = clamp(graphZoom - 0.2, 0.75, 1.55);
      userInteractedTrace = true;
      if (graphScrollProgress < 1) applyGraphProgress(1);
      buildParabolaGeometry();
    });
  }

  if (graphReset) {
    graphReset.addEventListener('click', () => {
      graphZoom = 1.0;
      if (graphTraceRange) graphTraceRange.value = '0';
      buildParabolaGeometry();
      updateTraceCursor(0);
    });
  }

  /* ------------------------------------------------------------------------
     7. Waitlist / Development Updates Form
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
        waitlistFeedback.textContent = 'Ingresa un correo electrónico válido para recibir novedades de VEC-01.';
        waitlistFeedback.classList.add('is-error');
        waitlistEmail.focus();
        return;
      }

      try {
        localStorage.setItem('vector_vec01_updates_email', email);
      } catch (_) {
        // Ignore storage restrictions
      }

      waitlistFeedback.textContent = `Registro confirmado en este navegador (${email}). Publicaremos hitos reales de ingeniería y disponibilidad de VEC-01 desde Deep Field Labs.`;
      waitlistFeedback.classList.add('is-success');
      waitlistEmail.value = '';
    });
  }

  /* ------------------------------------------------------------------------
     8. Resize Recalculation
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
