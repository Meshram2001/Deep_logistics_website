/* ============================================================
   DEEP LOGISTICS — MOBILE-OPTIMIZED JAVASCRIPT
   Enhanced with: Touch events, scroll animations, smooth UX
   ============================================================ */

(function() {
    'use strict';

    // Smooth-scroll instance (set by initSmoothEngine when Lenis is available)
    var lenis = null;

    // --------------------------------------------------------
    // 1. SPLASH SCREEN — Mobile-aware timing
    // --------------------------------------------------------
    function initSplashScreen() {
        var splashScreen = document.getElementById('splash-screen');
        if (!splashScreen) return 0;

        // Only show splash once per browser session
        if (sessionStorage.getItem('dl-splash-seen')) {
            return 0;
        }

        var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion) {
            sessionStorage.setItem('dl-splash-seen', '1');
            return 0;
        }

        // Show the splash (it's hidden by default in HTML)
        splashScreen.style.display = 'flex';

        var splashDuration = window.innerWidth < 576 ? 1000 : 1500;

        setTimeout(function() {
            splashScreen.style.opacity = '0';
            splashScreen.style.transition = 'opacity 0.8s ease-out';
            setTimeout(function() {
                splashScreen.style.display = 'none';
                document.body.style.overflow = '';
            }, 800);
        }, splashDuration);

        document.body.style.overflow = 'hidden';
        sessionStorage.setItem('dl-splash-seen', '1');
        return splashDuration + 300;
    }

    // --------------------------------------------------------
    // 2. NAVBAR — Mobile enhancements
    // --------------------------------------------------------
    function initNavbar() {
        var navbarToggler = document.querySelector('.navbar-toggler');
        var navbarCollapse = document.getElementById('navbarCollapse');

        if (!navbarToggler || !navbarCollapse) return;

        var navLinks = navbarCollapse.querySelectorAll('.nav-link-modern');
        navLinks.forEach(function(link) {
            link.addEventListener('click', function() {
                if (window.innerWidth < 992) {
                    var bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
                    if (bsCollapse) bsCollapse.hide();
                }
            });
        });

        document.addEventListener('click', function(e) {
            if (window.innerWidth < 992) {
                var isNavbar = e.target.closest('.navbar');
                var isToggler = e.target.closest('.navbar-toggler');
                if (!isNavbar && !isToggler) {
                    var bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
                    if (bsCollapse && navbarCollapse.classList.contains('show')) {
                        bsCollapse.hide();
                    }
                }
            }
        });

        return navLinks;
    }

    // --------------------------------------------------------
    // CONSOLIDATED SCROLL HANDLER — single rAF-throttled listener
    // --------------------------------------------------------
    function initConsolidatedScroll(navLinks, toggleBackToTop) {
        var ticking = false;
        var header = document.querySelector('.site-header');

        function onScroll() {
            if (!ticking) {
                requestAnimationFrame(function() {
                    if (toggleBackToTop) toggleBackToTop();
                    if (navLinks) updateActiveNavLink(navLinks);
                    if (header) {
                        if (window.scrollY > 10) {
                            header.classList.add('scrolled');
                        } else {
                            header.classList.remove('scrolled');
                        }
                    }
                    ticking = false;
                });
                ticking = true;
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    function updateActiveNavLink(navLinks) {
        var sections = document.querySelectorAll('[data-nav-section]');
        if (!sections.length || !navLinks) return;
        var scrollPos = window.scrollY + 100;
        sections.forEach(function(section) {
            var top = section.offsetTop;
            var bottom = top + section.offsetHeight;
            var id = section.getAttribute('id');
            if (scrollPos >= top && scrollPos < bottom) {
                navLinks.forEach(function(link) {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === '#' + id) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    // --------------------------------------------------------
    // 3. BACK TO TOP BUTTON
    // --------------------------------------------------------
    function initBackToTop() {
        var backToTop = document.querySelector('.back-to-top');
        if (!backToTop) return;

        var toggleVisibility = function() {
            if (window.scrollY > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
        };

        toggleVisibility();

        backToTop.addEventListener('click', function(e) {
            e.preventDefault();
            scrollToPosition(0);
        });

        return toggleVisibility;
    }

    // --------------------------------------------------------
    // 4. SMOOTH SCROLL FOR ANCHOR LINKS
    // --------------------------------------------------------
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
            anchor.addEventListener('click', function(e) {
                var href = this.getAttribute('href');
                if (href === '#' || href === '') return;

                var target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    scrollToPosition(target, -80);
                }
            });
        });
    }

    // --------------------------------------------------------
    // 5. CONSIGNMENT TRACKING
    // --------------------------------------------------------
    function initTracking() {
        const trackingForm = document.getElementById('tracking-form');
        if (!trackingForm) return;

        trackingForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const input = this.querySelector('.tracking-input');
            const consignmentNumber = input ? input.value.trim() : '';
            const resultDiv = document.getElementById('tracking-result');

            if (!consignmentNumber) {
                if (resultDiv) {
                    resultDiv.innerHTML = '<div class="alert alert-warning">Please enter a consignment number.</div>';
                }
                return;
            }

            // Show loading state
            const submitBtn = this.querySelector('.tracking-button');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Tracking...';
            }

            fetch(`${window.location.pathname}?consignment_number=${encodeURIComponent(consignmentNumber)}`)
                .then(response => response.json())
                .then(data => {
                    if (resultDiv) {
                        if (data.status === 'success') {
                            const c = data.consignment;
                            resultDiv.innerHTML = `
                                <div class="alert alert-success" role="alert">
                                    <h5 style="font-weight:700;margin-bottom:12px;">
                                        <i class="fas fa-check-circle me-2"></i>Tracking Details
                                    </h5>
                                    <p><strong>Consignment:</strong> ${c.consignment_number}</p>
                                    <p><strong>Status:</strong>
                                        <span class="badge bg-${c.status === 'Delivered' ? 'success' : 'info'}">${c.status}</span>
                                    </p>
                                    <p><strong>Origin:</strong> ${c.origin}</p>
                                    <p><strong>Destination:</strong> ${c.destination}</p>
                                    <p><strong>Current Location:</strong> ${c.current_location}</p>
                                    <p><strong>Estimated Delivery:</strong> ${c.estimated_delivery}</p>
                                    <p class="mb-0"><em>Last Updated: ${c.updated_at}</em></p>
                                </div>
                            `;
                        } else {
                            resultDiv.innerHTML = `<div class="alert alert-danger" role="alert">${data.message || 'No details found for this consignment number.'}</div>`;
                        }
                    }
                })
                .catch(error => {
                    console.error('Tracking error:', error);
                    if (resultDiv) {
                        resultDiv.innerHTML = `<div class="alert alert-danger" role="alert">Unable to track. Please try again later.</div>`;
                    }
                })
                .finally(() => {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Track';
                    }
                });
        });
    }

    // --------------------------------------------------------
    // 6. HOME PAGE TRACKING
    // --------------------------------------------------------
    function initHomeTracking() {
        const homeTrackingForm = document.getElementById('home-tracking-form');
        if (!homeTrackingForm) return;

        homeTrackingForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const trackingId = document.getElementById('home-tracking-id');
            if (trackingId && trackingId.value.trim()) {
                window.location.href = `/track-consignment/?consignment_number=${encodeURIComponent(trackingId.value.trim())}`;
            }
        });
    }

    // --------------------------------------------------------
    // 7. TOUCH EVENT OPTIMIZATION
    // --------------------------------------------------------
    function initTouchOptimization() {
        if ('ontouchstart' in window) {
            document.addEventListener('touchstart', function() {}, { passive: true });
        }

        document.addEventListener('touchstart', function(e) {
            var el = e.target.closest('.btn, .service-card, .location-card, .ethics-item');
            if (el) el.style.transition = 'transform 0.1s ease';
        }, { passive: true });

        document.addEventListener('touchend', function(e) {
            var el = e.target.closest('.btn, .service-card, .location-card, .ethics-item');
            if (el) el.style.transform = '';
        }, { passive: true });
    }

    // --------------------------------------------------------
    // 9. FORM ENHANCEMENTS
    // --------------------------------------------------------
    function initFormEnhancements() {
        // Add floating label effect for all inputs
        const formInputs = document.querySelectorAll('.form-input-custom, .join-input');
        formInputs.forEach(input => {
            // Auto-dismiss keyboard on enter for single line inputs
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' && this.type !== 'textarea') {
                    this.blur();
                }
            });
        });

        // Prevent zoom on focus for iOS
        document.querySelectorAll('input, select, textarea').forEach(el => {
            el.style.fontSize = '16px';
        });
    }

    // --------------------------------------------------------
    // 10. CLIENT LOGO PAUSE ON HOVER/TOUCH
    // --------------------------------------------------------
    function initClientSlider() {
        const slider = document.getElementById('client-slider');
        if (!slider) return;

        slider.addEventListener('mouseenter', () => {
            slider.style.animationPlayState = 'paused';
        });

        slider.addEventListener('mouseleave', () => {
            slider.style.animationPlayState = 'running';
        });

        // Touch support for mobile
        slider.addEventListener('touchstart', () => {
            slider.style.animationPlayState = 'paused';
        }, { passive: true });

        slider.addEventListener('touchend', () => {
            // Resume after a short delay
            setTimeout(() => {
                slider.style.animationPlayState = 'running';
            }, 2000);
        }, { passive: true });
    }

    // --------------------------------------------------------
    // 11. SCROLL ANIMATIONS (Intersection Observer; GSAP effects live in section 14)
    // --------------------------------------------------------
    function initScrollAnimations() {
        // Intersection Observer for fade-in sections
        var animatedElements = document.querySelectorAll('.fade-in-on-scroll');
        if (animatedElements.length && 'IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function(entries) {
                entries.forEach(function(entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            });

            animatedElements.forEach(function(el) { observer.observe(el); });
        }
    }

    // --------------------------------------------------------
    // 12. ENHANCED DATA-ANIMATE OBSERVER
    // --------------------------------------------------------
    function markVisible(el) {
        el.classList.add('animate-visible');
        if (el.hasAttribute('data-animate-delay') || el.hasAttribute('data-animate-threshold')) {
            // The stagger delay is only wanted for the entrance, not for hover
            setTimeout(function() { el.style.transitionDelay = '0s'; }, 1400);
        }
    }

    function initEnhancedObserver() {
        var targets = document.querySelectorAll('[data-animate]');
        if (!targets.length || !('IntersectionObserver' in window)) {
            targets.forEach(function(el) { markVisible(el); });
            return;
        }

        var observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    markVisible(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -20px 0px'
        });

        targets.forEach(function(el) {
            // If element is already in viewport on load, show it immediately
            var rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                markVisible(el);
                return;
            }

            var customThreshold = el.getAttribute('data-animate-threshold');
            if (customThreshold) {
                var customObserver = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        if (entry.isIntersecting) {
                            markVisible(entry.target);
                            customObserver.unobserve(entry.target);
                        }
                    });
                }, {
                    threshold: parseFloat(customThreshold),
                    rootMargin: '0px 0px -20px 0px'
                });
                customObserver.observe(el);
            } else {
                observer.observe(el);
            }
        });
    }

    // --------------------------------------------------------
    // 13. COUNTER ANIMATION
    // --------------------------------------------------------
    function initCounters() {
        var counters = document.querySelectorAll('[data-count-to]');
        if (!counters.length) return;

        var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function animateCounter(el) {
            var target = parseInt(el.getAttribute('data-count-to'), 10);
            var suffix = el.getAttribute('data-count-suffix') || '';
            var duration = prefersReducedMotion ? 0 : 2000;
            var startTime = null;

            if (duration === 0) {
                el.textContent = target + suffix;
                return;
            }

            function step(timestamp) {
                if (!startTime) startTime = timestamp;
                var progress = Math.min((timestamp - startTime) / duration, 1);
                // Ease out cubic
                var eased = 1 - Math.pow(1 - progress, 3);
                var current = Math.floor(eased * target);
                el.textContent = current + suffix;
                if (progress < 1) {
                    requestAnimationFrame(step);
                } else {
                    el.textContent = target + suffix;
                }
            }

            requestAnimationFrame(step);
        }

        if ('IntersectionObserver' in window) {
            var counterObserver = new IntersectionObserver(function(entries) {
                entries.forEach(function(entry) {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        counterObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.3 });

            counters.forEach(function(el) { counterObserver.observe(el); });
        } else {
            counters.forEach(function(el) { animateCounter(el); });
        }
    }

    // --------------------------------------------------------
    // 12. RESPONSIVE VIDEO HANDLING
    // --------------------------------------------------------
    function initVideoHandling() {
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            // Ensure videos don't autoplay on mobile data saver
            if ('connection' in navigator) {
                if (navigator.connection.saveData === true) {
                    video.pause();
                    video.removeAttribute('autoplay');
                }
            }

            // Pause video when not visible (save battery)
            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            if (entry.target.dataset.paused) {
                                entry.target.play();
                                delete entry.target.dataset.paused;
                            }
                        } else {
                            if (!entry.target.paused) {
                                entry.target.pause();
                                entry.target.dataset.paused = 'true';
                            }
                        }
                    });
                }, { threshold: 0.3 });

                observer.observe(video);
            }
        });
    }

    // --------------------------------------------------------
    // 14. PREMIUM MOTION LAYER (Lenis + GSAP ScrollTrigger)
    // Progressive enhancement: if a CDN script fails to load, or the
    // visitor prefers reduced motion, the site keeps its original behavior.
    // --------------------------------------------------------
    function canUseMotion() {
        return document.documentElement.classList.contains('has-motion') &&
               typeof gsap !== 'undefined' &&
               typeof ScrollTrigger !== 'undefined';
    }

    function unmaskWords(words) {
        words.forEach(function(word) {
            if (word.parentNode) word.parentNode.classList.add('is-done');
        });
    }

    // Wraps each word in a mask so it can slide up into view
    function splitWords(el) {
        if (!el) return [];
        if (el.getAttribute('data-split') === 'done') {
            return Array.prototype.slice.call(el.querySelectorAll('.split-word'));
        }
        if (el.children.length) return [];

        var text = el.textContent.replace(/\s+/g, ' ').trim();
        if (!text) return [];

        el.setAttribute('aria-label', text);
        el.setAttribute('data-split', 'done');
        el.textContent = '';

        var words = [];
        var parts = text.split(' ');
        parts.forEach(function(part, i) {
            var mask = document.createElement('span');
            mask.className = 'split-mask';
            mask.setAttribute('aria-hidden', 'true');
            var inner = document.createElement('span');
            inner.className = 'split-word';
            inner.textContent = part;
            mask.appendChild(inner);
            el.appendChild(mask);
            if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
            words.push(inner);
        });
        return words;
    }

    function scrollToPosition(target, offset) {
        if (lenis) {
            lenis.scrollTo(target, { offset: offset || 0, duration: 1.4 });
            return;
        }
        var y = (typeof target === 'number')
            ? target
            : target.getBoundingClientRect().top + window.scrollY + (offset || 0);
        window.scrollTo({ top: y, behavior: 'smooth' });
    }

    function initSmoothEngine(splashDelay) {
        if (!canUseMotion()) return false;

        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });

        if (typeof Lenis !== 'undefined') {
            lenis = new Lenis({
                lerp: 0.085,            // lower = floatier. 0.1 is crisp, 0.06 is very soft
                wheelMultiplier: 1,
                smoothWheel: true
            });
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add(function(time) { lenis.raf(time * 1000); });
            gsap.ticker.lagSmoothing(0);

            if (splashDelay > 0) {
                lenis.stop();
                setTimeout(function() { lenis.start(); }, splashDelay + 300);
            }
        }

        // Images and fonts change layout height, so re-measure once they settle
        window.addEventListener('load', function() { ScrollTrigger.refresh(); });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function() { ScrollTrigger.refresh(); });
        }
        return true;
    }

    function initScrollProgress() {
        var bar = document.querySelector('.scroll-progress__bar');
        if (!bar) return;
        var setScale = gsap.quickSetter(bar, 'scaleX');
        ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: function(self) { setScale(self.progress); }
        });
    }

    // Header slides away while reading down, returns as soon as you scroll up
    function initHeaderAutoHide() {
        var header = document.querySelector('.site-header');
        var menu = document.getElementById('navbarCollapse');
        if (!header) return;

        ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: function(self) {
                var menuOpen = menu && menu.classList.contains('show');
                if (self.scroll() < 160 || self.direction === -1 || menuOpen) {
                    header.classList.remove('header--hidden');
                } else if (self.direction === 1) {
                    header.classList.add('header--hidden');
                }
            }
        });
    }

    // Hero (home) and page headers (inner pages): one orchestrated entrance,
    // then gentle parallax while scrolling away.
    function initHeroMotion(splashDelay, entering) {
        var delay = (splashDelay / 1000) + (entering ? 0.5 : 0.05);
        var hero = document.querySelector('.jumbotron');

        // 3D truck scene (hero3d.js) drives in alongside the headline
        if (window.DLHero3D && typeof window.DLHero3D.start === 'function') {
            window.DLHero3D.start(delay);
        }

        if (hero) {
            var bg = hero.querySelector('.bg-slide');
            var title = hero.querySelector('.jumbotron-title');
            var inner = hero.querySelector('.jumbotron-inner');
            var indicator = hero.querySelector('.scroll-indicator');
            var words = splitWords(title);
            var rest = Array.prototype.slice.call(
                hero.querySelectorAll('.jumbotron-inner > *:not(.jumbotron-title)')
            );

            if (words.length) gsap.set(words, { yPercent: 115 });
            if (title) gsap.set(title, { visibility: 'visible' });
            if (rest.length) gsap.set(rest, { y: 28, opacity: 0 });
            if (bg) gsap.set(bg, { scale: 1.18 });

            var tl = gsap.timeline({ delay: delay, defaults: { ease: 'power3.out' } });
            if (bg) tl.to(bg, { scale: 1, duration: 2.6, ease: 'power2.out' }, 0);
            if (rest.length) tl.to(rest[0], { y: 0, opacity: 1, duration: 0.8 }, 0.05);
            if (words.length) {
                tl.to(words, {
                    yPercent: 0,
                    duration: 1.15,
                    stagger: 0.09,
                    ease: 'power4.out',
                    onComplete: function() { unmaskWords(words); }
                }, 0.15);
            }
            if (rest.length > 1) {
                tl.to(rest.slice(1), { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, 0.75);
            }

            if (bg) {
                gsap.fromTo(bg, { yPercent: -6 }, {
                    yPercent: 6,
                    ease: 'none',
                    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
                });
            }
            if (inner) {
                gsap.to(inner, {
                    y: -70,
                    opacity: 0.1,
                    ease: 'none',
                    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 25%', scrub: true }
                });
            }
            if (indicator) {
                gsap.to(indicator, {
                    opacity: 0,
                    ease: 'none',
                    scrollTrigger: { trigger: hero, start: 'top top', end: '+=140', scrub: true }
                });
            }
        }

        document.querySelectorAll('.page-header').forEach(function(header) {
            var headerBg = header.querySelector('.bg-slide');
            var headerTitle = header.querySelector('.page-header-title');
            var crumb = header.querySelector('.page-header-breadcrumb');
            var headerWords = splitWords(headerTitle);

            if (headerWords.length) gsap.set(headerWords, { yPercent: 115 });
            if (headerTitle) gsap.set(headerTitle, { visibility: 'visible' });
            if (crumb) gsap.set(crumb, { y: 16, opacity: 0 });
            if (headerBg) gsap.set(headerBg, { scale: 1.15 });

            var headerTl = gsap.timeline({ delay: delay, defaults: { ease: 'power3.out' } });
            if (headerBg) headerTl.to(headerBg, { scale: 1, duration: 2.2, ease: 'power2.out' }, 0);
            if (headerWords.length) {
                headerTl.to(headerWords, {
                    yPercent: 0,
                    duration: 1,
                    stagger: 0.1,
                    ease: 'power4.out',
                    onComplete: function() { unmaskWords(headerWords); }
                }, 0);
            }
            if (crumb) headerTl.to(crumb, { y: 0, opacity: 1, duration: 0.8 }, 0.3);

            if (headerBg) {
                gsap.fromTo(headerBg, { yPercent: -5 }, {
                    yPercent: 5,
                    ease: 'none',
                    scrollTrigger: { trigger: header, start: 'top top', end: 'bottom top', scrub: true }
                });
            }
        });
    }

    // Section headings: words rise out of a mask as they enter the viewport
    function initTextReveals() {
        var selector = '.section-content h1, .section-heading, .route-title, .cta-heading, .founder-name';
        document.querySelectorAll(selector).forEach(function(el) {
            var words = splitWords(el);
            if (!words.length) return;

            gsap.set(words, { yPercent: 115 });
            ScrollTrigger.create({
                trigger: el,
                start: 'top 90%',
                once: true,
                onEnter: function() {
                    gsap.to(words, {
                        yPercent: 0,
                        duration: 0.95,
                        ease: 'power4.out',
                        stagger: 0.06,
                        onComplete: function() { unmaskWords(words); }
                    });
                }
            });
        });
    }

    // Section images: wipe in from the outer edge, then drift inside their frame
    function initImageReveals() {
        document.querySelectorAll('.section-row').forEach(function(row) {
            var wrap = row.querySelector('.section-image-wrapper');
            if (!wrap) return;

            var reverse = row.classList.contains('row-reverse');
            var hidden = reverse
                ? 'inset(0% 0% 0% 100% round 15px)'
                : 'inset(0% 100% 0% 0% round 15px)';

            gsap.set(wrap, { clipPath: hidden });
            ScrollTrigger.create({
                trigger: wrap,
                start: 'top 85%',
                once: true,
                onEnter: function() {
                    gsap.to(wrap, {
                        clipPath: 'inset(0% 0% 0% 0% round 15px)',
                        duration: 1.3,
                        ease: 'power4.inOut',
                        onComplete: function() { gsap.set(wrap, { clearProps: 'clipPath' }); }
                    });
                }
            });

            var img = wrap.querySelector('img.img-fluid.w-100');
            if (img && img.parentNode === wrap && !img.style.maxWidth) {
                var frame = document.createElement('div');
                frame.className = 'parallax-frame';
                var radius = window.getComputedStyle(img).borderRadius;
                if (radius) frame.style.borderRadius = radius;
                wrap.insertBefore(frame, img);
                frame.appendChild(img);

                gsap.fromTo(img, { yPercent: -6, scale: 1.16 }, {
                    yPercent: 6,
                    scale: 1.16,
                    ease: 'none',
                    scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
                });
            }
        });
    }

    // Home video: the frame eases up as it arrives (the footage itself is never cropped or zoomed,
    // because the map labels baked into the video must stay fully visible)
    function initVideoReveal() {
        var section = document.querySelector('.video-section');
        if (!section) return;
        gsap.fromTo(section, { scale: 0.94 }, {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: section, start: 'top 95%', end: 'top 30%', scrub: true }
        });

        var title = section.querySelector('.video-overlay-title');
        var text = section.querySelector('.video-overlay-text');
        var words = splitWords(title);
        if (words.length) {
            gsap.set(words, { yPercent: 115 });
            if (text) gsap.set(text, { y: 20, opacity: 0 });
            ScrollTrigger.create({
                trigger: section,
                start: 'top 55%',
                once: true,
                onEnter: function() {
                    gsap.to(words, {
                        yPercent: 0,
                        duration: 0.95,
                        ease: 'power4.out',
                        stagger: 0.08,
                        onComplete: function() { unmaskWords(words); }
                    });
                    if (text) gsap.to(text, { y: 0, opacity: 1, duration: 0.9, delay: 0.4, ease: 'power3.out' });
                }
            });
        }
    }

    // Route timeline: the truck follows the scroll and lights each stop it reaches
    function initRouteTimeline() {
        var route = document.querySelector('[data-route]');
        if (!route) return;

        var steps = Array.prototype.slice.call(route.querySelectorAll('.route-step'));
        var dots = steps.map(function(step) { return step.querySelector('.route-step__dot'); });
        if (!steps.length) return;

        var thresholds = [];

        function measure() {
            var vertical = window.matchMedia('(max-width: 991.98px)').matches;
            var routeRect = route.getBoundingClientRect();
            var centers = dots.map(function(dot) {
                var r = dot.getBoundingClientRect();
                return vertical
                    ? r.top + r.height / 2 - routeRect.top
                    : r.left + r.width / 2 - routeRect.left;
            });
            var start = centers[0];
            var length = centers[centers.length - 1] - start;

            if (vertical) {
                route.style.setProperty('--route-top', start + 'px');
                route.style.setProperty('--route-len', length + 'px');
            } else {
                route.style.removeProperty('--route-top');
                route.style.removeProperty('--route-len');
            }
            thresholds = centers.map(function(c) { return length > 0 ? (c - start) / length : 0; });
        }

        function update(progress) {
            route.style.setProperty('--route-p', progress.toFixed(4));
            steps.forEach(function(step, i) {
                step.classList.toggle('is-active', progress >= thresholds[i] - 0.001);
            });
        }

        measure();
        update(0);

        ScrollTrigger.create({
            trigger: route,
            start: 'top 65%',
            end: 'bottom 55%',
            onUpdate: function(self) { update(self.progress); },
            onRefresh: function(self) { measure(); update(self.progress); }
        });
    }

    // Duplicates the client logos once so the CSS marquee loops without a jump
    function initClientMarquee() {
        var track = document.querySelector('.client-marquee__track');
        if (!track || track.getAttribute('data-cloned')) return;

        Array.prototype.slice.call(track.children).forEach(function(node) {
            var clone = node.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            clone.setAttribute('alt', '');
            clone.removeAttribute('loading');
            track.appendChild(clone);
        });
        track.setAttribute('data-cloned', 'true');
    }

    // Buttons lean toward the cursor (pointer devices only)
    function initMagneticButtons() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

        document.querySelectorAll('.hero-cta-btn, .cta-btn, .quick-action-btn, .btn-cta-nav').forEach(function(btn) {
            var xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
            var yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });

            btn.addEventListener('pointermove', function(e) {
                var r = btn.getBoundingClientRect();
                xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
                yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
            });
            btn.addEventListener('pointerleave', function() {
                xTo(0);
                yTo(0);
            });
        });
    }

    // Cursor glow on cards, plus a subtle tilt on service cards
    function initCardInteractions() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

        document.querySelectorAll('.service-card, .address-card-item, .fleet-card').forEach(function(card) {
            var tilt = card.classList.contains('service-card');

            card.addEventListener('pointermove', function(e) {
                var r = card.getBoundingClientRect();
                var px = (e.clientX - r.left) / r.width;
                var py = (e.clientY - r.top) / r.height;
                card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
                if (tilt) {
                    card.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
                    card.style.setProperty('--ry', ((px - 0.5) * 8).toFixed(2) + 'deg');
                }
            });
            card.addEventListener('pointerleave', function() {
                card.style.removeProperty('--rx');
                card.style.removeProperty('--ry');
            });
        });
    }

    // Curtain wipe between pages (internal links only)
    function initPageTransitions() {
        var curtain = document.querySelector('.page-curtain');
        if (!curtain) return;

        var root = document.documentElement;
        var fileLink = /\.(pdf|zip|docx?|xlsx?|pptx?|png|jpe?g|gif|webp|svg|mp4)$/i;

        if (root.classList.contains('is-entering')) {
            gsap.set(curtain, { yPercent: 0, visibility: 'visible' });
            root.classList.remove('is-entering');
            gsap.to(curtain, {
                yPercent: -100,
                duration: 0.9,
                delay: 0.15,
                ease: 'power4.inOut',
                onComplete: function() { gsap.set(curtain, { yPercent: 100, visibility: 'hidden' }); }
            });
        } else {
            gsap.set(curtain, { yPercent: 100, visibility: 'hidden' });
        }

        document.addEventListener('click', function(e) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            var link = e.target.closest('a[href]');
            if (!link) return;
            if (link.target && link.target !== '_self') return;
            if (link.hasAttribute('download')) return;

            var url;
            try {
                url = new URL(link.href, window.location.href);
            } catch (err) {
                return;
            }
            if (!/^https?:$/.test(url.protocol)) return;
            if (url.origin !== window.location.origin) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search) {
                var anchorTarget = url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
                if (anchorTarget) {
                    e.preventDefault();
                    scrollToPosition(anchorTarget, -80);
                }
                return;
            }
            if (fileLink.test(url.pathname)) return;

            e.preventDefault();
            try { sessionStorage.setItem('dl-curtain', '1'); } catch (err) {}
            if (lenis) lenis.stop();

            gsap.set(curtain, { visibility: 'visible' });
            gsap.fromTo(curtain, { yPercent: 100 }, {
                yPercent: 0,
                duration: 0.65,
                ease: 'power4.inOut',
                onComplete: function() { window.location.href = url.href; }
            });
        });

        // Coming back via the browser's back button restores the page from cache
        window.addEventListener('pageshow', function(e) {
            if (!e.persisted) return;
            gsap.set(curtain, { yPercent: 100, visibility: 'hidden' });
            if (lenis) lenis.start();
        });
    }

    // --------------------------------------------------------
    // 15. WHATSAPP QUOTE FORM
    // Builds a ready-to-send message and opens WhatsApp for the Deep Logistics team.
    // --------------------------------------------------------
    var WHATSAPP_NUMBER = '917666161907';

    function initQuoteForm() {
        var form = document.getElementById('quoteForm');
        if (!form) return;

        var status = form.querySelector('.quote-status');
        var vehicleSelect = form.elements.vehicle;

        // "Request this vehicle" on the fleet cards pre-selects the vehicle
        document.querySelectorAll('[data-vehicle]').forEach(function(link) {
            link.addEventListener('click', function() {
                if (vehicleSelect) vehicleSelect.value = link.getAttribute('data-vehicle');
            });
        });

        function setError(name, message) {
            var field = form.elements[name];
            var holder = field && field.closest('.quote-field');
            var error = form.querySelector('[data-error-for="' + name + '"]');
            if (holder) holder.classList.toggle('has-error', !!message);
            if (field) field.setAttribute('aria-invalid', message ? 'true' : 'false');
            if (error) error.textContent = message || '';
        }

        function clean(value) {
            return (value || '').replace(/\s+/g, ' ').trim();
        }

        function validate(values) {
            var ok = true;
            var digits = values.phone.replace(/\D/g, '');
            var phoneOk = /^[6-9]\d{9}$/.test(digits) || /^91[6-9]\d{9}$/.test(digits);

            var checks = [
                ['name', values.name.length >= 2, 'Please enter your name.'],
                ['phone', phoneOk, 'Enter a valid 10-digit mobile number.'],
                ['pickup', values.pickup.length >= 2, 'Where should we pick up from?'],
                ['drop', values.drop.length >= 2, 'Where should we deliver to?'],
                ['load', values.load !== '', 'Please choose a load type.']
            ];
            var firstInvalid = null;
            checks.forEach(function(check) {
                var valid = check[1];
                setError(check[0], valid ? '' : check[2]);
                if (!valid) {
                    ok = false;
                    if (!firstInvalid) firstInvalid = form.elements[check[0]];
                }
            });
            if (firstInvalid) firstInvalid.focus();
            return ok;
        }

        form.addEventListener('input', function(e) {
            if (e.target.name) setError(e.target.name, '');
        });

        form.addEventListener('submit', function(e) {
            e.preventDefault();

            var values = {
                name: clean(form.elements.name.value),
                phone: clean(form.elements.phone.value),
                pickup: clean(form.elements.pickup.value),
                drop: clean(form.elements.drop.value),
                load: form.elements.load.value,
                weight: clean(form.elements.weight.value),
                vehicle: form.elements.vehicle.value,
                notes: clean(form.elements.notes.value)
            };
            if (!validate(values)) {
                if (status) status.textContent = '';
                return;
            }

            var lines = [
                'Hello Deep Logistics, I would like a quotation.',
                '',
                'Name: ' + values.name,
                'Phone: ' + values.phone,
                'Pickup: ' + values.pickup,
                'Drop: ' + values.drop,
                'Load: ' + values.load
            ];
            if (values.weight) lines.push('Weight: ' + values.weight);
            if (values.vehicle) lines.push('Vehicle: ' + values.vehicle);
            if (values.notes) lines.push('Notes: ' + values.notes);
            lines.push('', '(Sent from the Deep Logistics website)');

            var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));

            if (status) {
                status.textContent = 'Opening WhatsApp... ';
                var again = document.createElement('a');
                again.href = url;
                again.target = '_blank';
                again.rel = 'noopener';
                again.textContent = 'Tap here if it does not open.';
                status.appendChild(again);
            }

            var opened = window.open(url, '_blank');
            if (opened) {
                opened.opener = null;
            } else {
                window.location.href = url;
            }
        });
    }

    // --------------------------------------------------------
    // 16. VIDEO CONTROLS (sound toggle + fullscreen)
    // --------------------------------------------------------
    function initVideoControls() {
        var frame = document.querySelector('[data-video-frame]');
        if (!frame) return;

        var video = frame.querySelector('video');
        var soundBtn = frame.querySelector('[data-video-sound]');
        var fullBtn = frame.querySelector('[data-video-fullscreen]');
        if (!video) return;

        function syncSound() {
            if (!soundBtn) return;
            var on = !video.muted;
            soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            soundBtn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
            var icon = soundBtn.querySelector('i');
            if (icon) icon.className = on ? 'fa fa-volume-high' : 'fa fa-volume-xmark';
        }

        if (soundBtn) {
            soundBtn.addEventListener('click', function() {
                video.muted = !video.muted;
                if (!video.muted) {
                    video.volume = 1;
                    var p = video.play();
                    if (p && p.catch) p.catch(function() {});
                }
                syncSound();
            });
        }

        if (fullBtn) {
            fullBtn.addEventListener('click', function() {
                var request = video.requestFullscreen || video.webkitRequestFullscreen || video.msRequestFullscreen;
                video.muted = false;
                video.controls = true;
                if (request) {
                    request.call(video);
                } else if (video.webkitEnterFullscreen) {
                    video.webkitEnterFullscreen();   // iPhone Safari
                }
                syncSound();
            });
        }

        function onFullscreenChange() {
            var active = document.fullscreenElement || document.webkitFullscreenElement;
            if (!active) {
                video.controls = false;
                video.muted = true;
                syncSound();
            }
        }
        document.addEventListener('fullscreenchange', onFullscreenChange);
        document.addEventListener('webkitfullscreenchange', onFullscreenChange);
        video.addEventListener('webkitendfullscreen', onFullscreenChange);

        syncSound();
    }

    // --------------------------------------------------------
    // 17. NETWORK SYNC
    // The state / city panel follows the Deep_Record.mp4 timeline.
    // Each card carries data-start / data-end (seconds) for its part of the video.
    // --------------------------------------------------------
    function initNetworkSync() {
        var section = document.querySelector('[data-network]');
        var video = section && section.querySelector('video');
        var tabsHolder = section && section.querySelector('[data-network-tabs]');
        if (!section || !video || !tabsHolder) return;

        var cards = Array.prototype.slice.call(section.querySelectorAll('.network-card')).map(function(el) {
            return {
                el: el,
                start: parseFloat(el.getAttribute('data-start')),
                end: parseFloat(el.getAttribute('data-end')),
                chips: Array.prototype.slice.call(el.querySelectorAll('.network-card__cities li')),
                shown: 0,
                tab: null,
                bar: null,
                intro: el.hasAttribute('data-intro')
            };
        });
        if (!cards.length) return;

        // one tab per state; clicking jumps the video to that state
        cards.forEach(function(card) {
            if (card.intro) return;
            var tab = document.createElement('button');
            tab.type = 'button';
            tab.className = 'network-tab';
            tab.textContent = card.el.getAttribute('data-state').replace(/&amp;/g, '&');
            var bar = document.createElement('span');
            bar.className = 'network-tab__bar';
            tab.appendChild(bar);
            tab.addEventListener('click', function() {
                video.currentTime = card.start + 0.05;
                var p = video.play();
                if (p && p.catch) p.catch(function() {});
                sync();
            });
            tabsHolder.appendChild(tab);
            card.tab = tab;
            card.bar = bar;
        });

        section.classList.add('is-synced');

        var active = -1;
        var raf = 0;

        function setShown(card, count) {
            if (card.shown === count) return;
            for (var i = 0; i < card.chips.length; i++) {
                card.chips[i].classList.toggle('is-shown', i < count);
            }
            card.shown = count;
        }

        function setActive(index) {
            cards.forEach(function(card, i) {
                var on = i === index;
                card.el.classList.toggle('is-active', on);
                if (card.tab) {
                    card.tab.classList.toggle('is-active', on);
                    card.tab.setAttribute('aria-pressed', on ? 'true' : 'false');
                }
                if (!on) setShown(card, 0);
            });
            active = index;
        }

        function sync() {
            var t = video.currentTime || 0;
            var index = 0;
            for (var i = 0; i < cards.length; i++) {
                if (t >= cards[i].start && t < cards[i].end) { index = i; break; }
            }
            if (index !== active) setActive(index);

            var card = cards[index];
            var span = Math.min(card.end, video.duration || card.end) - card.start;
            var fraction = span > 0 ? Math.min(1, Math.max(0, (t - card.start) / span)) : 0;
            if (card.bar) card.tab.style.setProperty('--p', fraction.toFixed(3));
            // names appear one by one, finishing about 70% of the way through the state's part of the video
            var count = Math.ceil(Math.min(1, fraction / 0.7) * card.chips.length);
            setShown(card, count);
        }

        function loop() {
            sync();
            raf = requestAnimationFrame(loop);
        }

        video.addEventListener('play', function() { if (!raf) loop(); });
        video.addEventListener('pause', function() {
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            sync();
        });
        video.addEventListener('seeked', sync);
        video.addEventListener('loadedmetadata', sync);
        video.addEventListener('timeupdate', sync);

        sync();
        if (!video.paused) loop();
    }

    // --------------------------------------------------------
    // 18. FOOTER REVEAL + SCROLL-LIT TEXT
    // --------------------------------------------------------
    var footerRevealOn = false;

    // Desktop: the page slides up and uncovers a footer pinned underneath it.
    // Skipped on small screens and when the footer is too tall to fit in one screen.
    function initFooterReveal() {
        var footer = document.getElementById('siteFooter');
        var root = document.documentElement;
        if (!footer || !root.classList.contains('has-motion')) return;

        var wide = window.matchMedia('(min-width: 992px)');

        function apply() {
            root.classList.remove('footer-reveal');          // measure the footer in normal flow
            var h = footer.offsetHeight;
            var enable = wide.matches && h > 0 && h <= window.innerHeight * 0.86;
            if (enable) {
                root.style.setProperty('--footer-h', h + 'px');
                root.classList.add('footer-reveal');
            }
            if (enable !== footerRevealOn) {
                footerRevealOn = enable;
                if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
            }
        }

        apply();
        var timer = 0;
        window.addEventListener('resize', function() {
            clearTimeout(timer);
            timer = setTimeout(apply, 120);
        });
        window.addEventListener('load', apply);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);

        // keyboard users tabbing into a footer that is still hidden: scroll it into view
        footer.addEventListener('focusin', function() {
            if (footerRevealOn) scrollToPosition(document.documentElement.scrollHeight);
        });
    }

    // Footer columns rise and the wordmark fades up as the footer is uncovered
    function initFooterMotion() {
        var footer = document.getElementById('siteFooter');
        if (!footer) return;

        var columns = footer.querySelectorAll('.footer-top > *');
        var wordmark = footer.querySelector('.footer-wordmark');

        function startPos() {
            var max = ScrollTrigger.maxScroll(window);
            if (footerRevealOn) return Math.max(0, max - footer.offsetHeight);
            var top = footer.getBoundingClientRect().top + window.scrollY;
            return Math.max(0, Math.min(max, top - window.innerHeight * 0.9));
        }

        var tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { start: startPos, end: 'max', scrub: true, invalidateOnRefresh: true }
        });
        if (columns.length) tl.fromTo(columns, { y: 48, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 1 }, 0);
        if (wordmark) tl.fromTo(wordmark, { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4 }, 0.1);
    }

    // Long paragraphs: each word lights up as it scrolls into the reading zone
    function initScrubText() {
        document.querySelectorAll('.scrub-text').forEach(function(p) {
            if (p.children.length) return;
            var text = p.textContent.replace(/\s+/g, ' ').trim();
            if (!text) return;

            p.textContent = '';
            var words = [];
            var parts = text.split(' ');
            parts.forEach(function(part, i) {
                var span = document.createElement('span');
                span.className = 'scrub-word';
                span.textContent = part;
                p.appendChild(span);
                if (i < parts.length - 1) p.appendChild(document.createTextNode(' '));
                words.push(span);
            });

            gsap.set(words, { opacity: 0.18 });
            gsap.to(words, {
                opacity: 1,
                ease: 'none',
                duration: 1,
                stagger: 0.15,
                scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 55%', scrub: true }
            });
        });
    }

    // --------------------------------------------------------
    // INITIALIZE — DOM Ready
    // --------------------------------------------------------
    document.addEventListener('DOMContentLoaded', function() {
        var splashDelay = initSplashScreen();
        var entering = document.documentElement.classList.contains('is-entering');
        var navLinks = initNavbar();
        var toggleBackToTop = initBackToTop();
        if (document.querySelector('[data-nav-section]') || toggleBackToTop) {
            initConsolidatedScroll(navLinks || null, toggleBackToTop || null);
        }
        initSmoothScroll();
        initTracking();
        initHomeTracking();
        initTouchOptimization();
        initFormEnhancements();
        initClientSlider();
        initEnhancedObserver();
        initScrollAnimations();
        initCounters();
        initVideoHandling();
        initQuoteForm();
        initVideoControls();
        initNetworkSync();

        // Premium motion layer (needs GSAP + ScrollTrigger; skipped for reduced motion)
        var root = document.documentElement;
        if (root.classList.contains('has-motion') && !canUseMotion()) {
            // A CDN script did not load: drop the motion styles so nothing stays hidden
            root.classList.remove('has-motion', 'is-entering');
        }
        initFooterReveal();
        if (initSmoothEngine(splashDelay)) {
            initPageTransitions();
            initScrollProgress();
            initHeaderAutoHide();
            initHeroMotion(splashDelay, entering);
            initTextReveals();
            initImageReveals();
            initVideoReveal();
            initRouteTimeline();
            initClientMarquee();
            initMagneticButtons();
            initCardInteractions();
            initScrubText();
            initFooterMotion();
        }
    });

    // --------------------------------------------------------
    // WINDOW EVENTS
    // --------------------------------------------------------
    // Handle orientation change
    let orientationTimeout;
    window.addEventListener('orientationchange', function() {
        clearTimeout(orientationTimeout);
        orientationTimeout = setTimeout(() => {
            // Re-measure scroll animations after orientation change
            if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        }, 300);
    });

    // Handle resize (debounced)
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            // Recalculate any dynamic layouts
        }, 250);
    });

})();
