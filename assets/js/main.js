document.addEventListener('DOMContentLoaded', () => {
    // Mobile menu
    const toggle = document.getElementById('menuToggle');
    const nav = document.getElementById('nav');
    toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open);
    });
    nav.querySelectorAll('.nav__dropdown-trigger').forEach(trigger => {
        trigger.addEventListener('click', e => {
            if (window.innerWidth <= 860) {
                e.preventDefault();
                const parent = trigger.closest('.nav__dropdown');
                const open = parent.classList.toggle('is-open');
                trigger.setAttribute('aria-expanded', open);
            }
        });
    });
    nav.querySelectorAll('a:not(.nav__dropdown-trigger)').forEach(a => a.addEventListener('click', () => {
        nav.classList.remove('open'); toggle.classList.remove('open');
        nav.querySelectorAll('.nav__dropdown.is-open').forEach(d => d.classList.remove('is-open'));
    }));

    // Home hero background video (responsive desktop/mobile source) with fallback image
    const heroVideo = document.querySelector('.hero--home .hero__video');
    if (heroVideo) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const slowNet = Boolean(conn && (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g'));
        const mobileQuery = window.matchMedia('(max-width: 768px)');
        const desktopSrc = heroVideo.dataset.srcDesktop;
        const mobileSrc = heroVideo.dataset.srcMobile;
        let currentSrc = '';

        const fallbackToImage = () => {
            heroVideo.classList.remove('is-ready');
            heroVideo.pause();
            heroVideo.removeAttribute('src');
            heroVideo.querySelectorAll('source').forEach(s => s.remove());
            heroVideo.load();
        };

        const loadHeroVideo = () => {
            const targetSrc = (mobileQuery.matches && mobileSrc) ? mobileSrc : desktopSrc;
            if (!targetSrc || targetSrc === currentSrc) return;
            currentSrc = targetSrc;
            heroVideo.classList.remove('is-ready');
            heroVideo.src = targetSrc;
            heroVideo.load();
            const playPromise = heroVideo.play();
            if (playPromise && typeof playPromise.then === 'function') {
                playPromise.then(() => {
                    if (!heroVideo.paused && heroVideo.readyState >= 2) {
                        heroVideo.classList.add('is-ready');
                    }
                }).catch(() => {
                    heroVideo.classList.remove('is-ready');
                });
            }
        };

        if (reducedMotion || slowNet) {
            fallbackToImage();
        } else {
            heroVideo.addEventListener('playing', () => heroVideo.classList.add('is-ready'));
            heroVideo.addEventListener('error', fallbackToImage);
            loadHeroVideo();
            if (mobileQuery.addEventListener) {
                mobileQuery.addEventListener('change', loadHeroVideo);
            } else if (mobileQuery.addListener) {
                mobileQuery.addListener(loadHeroVideo);
            }
        }
    }

    // Testimonials slider
    const track = document.getElementById('sliderTrack');
    const dots = document.getElementById('dots');
    if (track && dots) {
        const slides = [...track.children];
        let current = 0, timer;

        slides.forEach((_, i) => {
            const b = document.createElement('button');
            b.setAttribute('aria-label', 'Slide ' + (i + 1));
            b.addEventListener('click', () => { go(i); restart(); });
            dots.appendChild(b);
        });

        function go(i) {
            current = (i + slides.length) % slides.length;
            const n = slides.length;
            const step = slides[0].offsetWidth + 40;
            slides.forEach(s => { s.style.height = 'auto'; });
            const maxHeight = Math.max(...slides.map(s => s.offsetHeight));
            slides.forEach(s => { s.style.height = maxHeight + 'px'; });
            track.style.height = maxHeight + 'px';
            slides.forEach((el, idx) => {
                // relative position wrapped so active is centre, others sit left/right
                let d = ((idx - current) % n + n) % n;
                if (d > n / 2) d -= n;
                el.style.transform = `translateX(${d * step}px)`;
                el.style.visibility = Math.abs(d) > 1 ? 'hidden' : 'visible';
                el.classList.toggle('active', d === 0);
            });
            [...dots.children].forEach((d, n) => d.classList.toggle('active', n === current));
        }
        function restart() { clearInterval(timer); timer = setInterval(() => go(current + 1), 5000); }
        window.addEventListener('resize', () => go(current));
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => go(current));
        }
        go(0); restart();
    }

    // Form validation
    const form = document.getElementById('callbackForm');
    const msg = document.getElementById('formMsg');
    form.addEventListener('submit', e => {
        e.preventDefault();
        let valid = true;
        form.querySelectorAll('input[required]').forEach(inp => {
            const ok = inp.type === 'checkbox' ? inp.checked
                : inp.type === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value)
                : inp.value.trim() !== '';
            inp.closest('.field')?.classList.toggle('error', !ok);
            if (!ok) valid = false;
        });
        msg.className = 'form-msg ' + (valid ? 'ok' : 'err');
        msg.textContent = valid ? 'Thank you! We will get back to you shortly.' : 'Please fill all required fields and accept consent.';
        if (valid) form.reset();
    });

    // Smooth count-up animation for trust stats
    const counters = document.querySelectorAll('[data-count]');
    if (counters.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const animateCount = el => {
            const target = parseInt(el.dataset.count, 10);
            const suffix = el.dataset.suffix || '';
            const duration = 1600;
            const start = performance.now();
            const step = now => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = Math.round(eased * target) + suffix;
                if (progress < 1) requestAnimationFrame(step);
            };
            el.textContent = '0' + suffix;
            requestAnimationFrame(step);
        };
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCount(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.35 });
        counters.forEach(el => observer.observe(el));
    }

    // Architecture process steps scroll-driven progress fill & sticky SVG morph animation
    const processSteps = [...document.querySelectorAll('#processList .process__step')];
    if (processSteps.length) {
        const stage = document.getElementById('processStage');
        const stageIcons = stage ? [...stage.querySelectorAll('.process__stage-icon')] : [];
        const stageDot = stage ? stage.querySelector('.process__dot') : null;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Pre-measure every SVG stroke for smooth scroll-driven line draw / undraw
        const iconStrokes = stageIcons.map(icon => {
            const shapes = [...icon.querySelectorAll('path, rect, circle, line, polyline, polygon')];
            return shapes.map(el => {
                let len = 120;
                try { len = el.getTotalLength() || 120; } catch (_) {}
                el.style.strokeDasharray = len.toFixed(2);
                el.style.strokeDashoffset = '0';
                return { el, len };
            });
        });

        let targetPos = 0;
        let currentPos = 0;
        let rafId = null;

        const renderIcons = pos => {
            if (!stageIcons.length) return;
            if (reducedMotion) {
                const nearest = Math.round(pos);
                stageIcons.forEach((icon, idx) => {
                    const active = idx === nearest;
                    icon.classList.toggle('is-active', active);
                    icon.style.opacity = active ? '1' : '0';
                    icon.style.visibility = active ? 'visible' : 'hidden';
                    icon.style.transform = 'none';
                });
                if (stageDot) stageDot.style.opacity = '0';
                return;
            }

            // Center red transition dot peaks cleanly at the midpoint between two steps
            if (stageDot) {
                const frac = pos - Math.floor(pos);
                const maxPos = stageIcons.length - 1;
                const dotPower = (pos > 0.05 && pos < maxPos - 0.05)
                    ? Math.max(0, 1 - Math.abs(frac - 0.5) * 6.2)
                    : 0;
                const dotEase = dotPower * dotPower * (3 - 2 * dotPower);
                stageDot.style.opacity = dotEase.toFixed(3);
                stageDot.style.transform = `scale(${(0.35 + dotEase * 0.95).toFixed(3)})`;
            }

            stageIcons.forEach((icon, idx) => {
                const diff = pos - idx;
                const dist = Math.abs(diff);

                if (dist >= 0.48) {
                    icon.style.opacity = '0';
                    icon.style.visibility = 'hidden';
                    icon.classList.remove('is-active');
                    iconStrokes[idx].forEach(({ el, len }) => {
                        el.style.strokeDashoffset = len.toFixed(2);
                    });
                    return;
                }

                // 0..0.16 = full hold; 0.16..0.48 = smooth stroke draw / collapse morph
                const raw = dist <= 0.16 ? 1 : 1 - (dist - 0.16) / 0.32;
                const ease = raw * raw * (3 - 2 * raw);
                const strokes = iconStrokes[idx];
                const total = strokes.length || 1;

                strokes.forEach(({ el, len }, j) => {
                    const start = (j / total) * 0.36;
                    const local = Math.max(0, Math.min(1, (ease - start) / (1 - start)));
                    el.style.strokeDashoffset = (len * (1 - local)).toFixed(2);
                });

                const scale = 0.78 + 0.22 * ease;
                const rotate = diff * -12;
                icon.style.visibility = 'visible';
                icon.style.opacity = Math.min(1, ease * 1.45).toFixed(3);
                icon.style.transform = `scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`;
                icon.classList.toggle('is-active', dist < 0.5);
            });
        };

        const computeScrollState = () => {
            const triggerY = window.innerHeight * 0.52;
            const centers = processSteps.map(step => {
                const r = step.getBoundingClientRect();
                return r.top + r.height * 0.42;
            });

            // Vertical red progress line fill
            processSteps.forEach(step => {
                const rect = step.getBoundingClientRect();
                const progress = Math.max(0, Math.min(1, (triggerY - rect.top) / rect.height));
                step.style.setProperty('--fill', (progress * 100).toFixed(2) + '%');
            });

            // Continuous position across steps [0 .. N-1] for scroll-scrubbed icon morphing
            if (centers[0] >= triggerY) {
                targetPos = 0;
            } else if (centers[centers.length - 1] <= triggerY) {
                targetPos = centers.length - 1;
            } else {
                for (let i = 0; i < centers.length - 1; i++) {
                    if (centers[i] <= triggerY && centers[i + 1] >= triggerY) {
                        const span = Math.max(1, centers[i + 1] - centers[i]);
                        targetPos = i + (triggerY - centers[i]) / span;
                        break;
                    }
                }
            }

            // Keep active step highlight synced with the right-side icon transition
            const activeIdx = Math.round(targetPos);
            processSteps.forEach((step, idx) => {
                step.classList.toggle('active', idx === activeIdx);
            });
        };

        const animate = () => {
            computeScrollState();
            const delta = targetPos - currentPos;
            if (reducedMotion || Math.abs(delta) < 0.001) {
                currentPos = targetPos;
                renderIcons(currentPos);
                rafId = null;
            } else {
                currentPos += delta * 0.16;
                renderIcons(currentPos);
                rafId = requestAnimationFrame(animate);
            }
        };

        const onScroll = () => {
            if (!rafId) rafId = requestAnimationFrame(animate);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        processSteps.forEach(step => {
            step.addEventListener('click', () => {
                step.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });

        computeScrollState();
        currentPos = targetPos;
        renderIcons(currentPos);
    }

    // Details for Your Review sticky cards active highlight on scroll
    const reviewCards = [...document.querySelectorAll('.review__card')];
    if (reviewCards.length) {
        let reviewTicking = false;
        const updateReviewCards = () => {
            reviewTicking = false;
            let activeIdx = 0;
            reviewCards.forEach((card, idx) => {
                const stickyTop = parseFloat(getComputedStyle(card).top) || 120;
                if (card.getBoundingClientRect().top <= stickyTop + 60) activeIdx = idx;
            });
            reviewCards.forEach((card, idx) => {
                card.classList.toggle('is-active', idx === activeIdx);
            });

            // Keep stacked cards 1..5 (and desktop left heading) locked with the last card as the section exits upward
            const lastCard = reviewCards[reviewCards.length - 1];
            const lastStickyTop = parseFloat(getComputedStyle(lastCard).top) || 0;
            const pushUp = Math.min(0, lastCard.getBoundingClientRect().top - lastStickyTop);
            const reviewLeft = document.querySelector('.review__left');
            if (reviewLeft) reviewLeft.style.transform = window.innerWidth > 1100 && pushUp < 0 ? `translateY(${pushUp.toFixed(1)}px)` : '';
            reviewCards.slice(0, -1).forEach(card => {
                card.style.transform = pushUp < 0 ? `translateY(${pushUp.toFixed(1)}px)` : '';
            });
        };
        const onReviewScroll = () => {
            if (!reviewTicking) {
                reviewTicking = true;
                requestAnimationFrame(updateReviewCards);
            }
        };
        window.addEventListener('scroll', onReviewScroll, { passive: true });
        window.addEventListener('resize', onReviewScroll);
        updateReviewCards();
    }

    // Why Red Elephant icons sequential reveal animation on scroll
    const whySection = document.querySelector('.why');
    const whyList = whySection ? whySection.querySelector('.why__list') : null;
    if (whyList && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        whyList.classList.add('is-ready');
        const whyObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    whyList.classList.add('is-visible');
                    whyObserver.unobserve(whySection);
                }
            });
        }, { threshold: 0.35, rootMargin: '0px 0px -60px 0px' });
        whyObserver.observe(whySection);
    }

    // Our Culture gallery sequential reveal animation on scroll
    const cultureGallery = document.querySelector('.culture__gallery');
    if (cultureGallery && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cultureGallery.classList.add('is-ready');
        const cultureObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    cultureGallery.classList.add('is-visible');
                    cultureObserver.unobserve(cultureGallery);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        cultureObserver.observe(cultureGallery);
    }
});

