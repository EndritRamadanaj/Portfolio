// =========================================================
// EmailJS (library is loaded with `defer` before this file)
// =========================================================
if (window.emailjs) {
    emailjs.init({ publicKey: "fLbGgjggEjVeQzR7r" });
}

// =========================================================
// Navigation
// =========================================================
const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.getElementById('navLinks');

function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    navLinks.classList.toggle('is-open', open);
}

menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
});

// Close the mobile menu after choosing a link, on Escape, or on outside click
navLinks.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false);
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
    }
});

document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) setMenu(false);
});


// Mark the nav link of the section currently in view
const linkFor = new Map(
    [...navLinks.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a])
);

if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            linkFor.forEach((a) => a.removeAttribute('aria-current'));
            const link = linkFor.get(entry.target.id);
            if (link) link.setAttribute('aria-current', 'true');
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));
}

// =========================================================
// Scroll-driven motion
// One rAF-throttled scroll handler drives everything below.
// With prefers-reduced-motion, nothing moves: CSS shows the
// finished, static state.
// =========================================================
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

const scene = document.querySelector('.scene');

// Illustrations that play along with scroll: --p goes 0 -> 1 from the
// moment one enters the bottom of the screen until its centre is 60%
// of the way down.
const progressEls = [...document.querySelectorAll('[data-progress]')];

let ticking = false;

function update() {
    ticking = false;
    const vh = window.innerHeight;

    header.classList.toggle('is-scrolled', window.scrollY > 8);

    if (reduceMotion.matches) {
        progressEls.forEach((el) => el.style.removeProperty('--p'));
        scene.style.removeProperty('--open');
        return;
    }

    progressEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return; // far off screen: skip
        const p = clamp((vh - r.top) / (vh * 0.4 + r.height * 0.5));
        el.style.setProperty('--p', p.toFixed(3));
    });

    // Scene: the lid opens as the laptop comes into view.
    const rect = scene.getBoundingClientRect();
    const open = clamp((vh - rect.top) / (vh * 0.75));
    scene.style.setProperty('--open', open.toFixed(3));
}

function requestUpdate() {
    if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
    }
}

window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate);
reduceMotion.addEventListener('change', requestUpdate);
update();

// Headlines marked [data-reveal] slide in line by line, once.
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -12% 0px' });

    document.querySelectorAll('[data-reveal]').forEach((el) => revealObserver.observe(el));
} else {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
}

// =========================================================
// Contact form (validation + EmailJS)
// =========================================================
const contactForm = document.getElementById('contactForm');
const submitBtn = contactForm.querySelector('.submit-btn');
const submitLabel = submitBtn.querySelector('.submit-btn__label');
const formMessage = document.getElementById('formMessage');
const FALLBACK_EMAIL = 'endritramadanaj@hotmail.com';

const fields = {
    name: {
        input: document.getElementById('name'),
        check: (v) => (!v ? 'Please enter your name.' : v.length < 2 ? 'Name must be at least 2 characters.' : ''),
    },
    email: {
        input: document.getElementById('email'),
        check: (v) => (!v ? 'Please enter your email address.' : !isValidEmail(v) ? 'Please enter a valid email address.' : ''),
    },
    message: {
        input: document.getElementById('message'),
        check: (v) => (!v ? 'Please enter a message.' : v.length < 10 ? 'Message must be at least 10 characters.' : ''),
    },
};

function setFieldError(field, text) {
    const errorEl = document.getElementById(field.input.getAttribute('aria-describedby'));
    errorEl.textContent = text;
    if (text) field.input.setAttribute('aria-invalid', 'true');
    else field.input.removeAttribute('aria-invalid');
}

// Clear a field's error as soon as it is fixed
Object.values(fields).forEach((field) => {
    field.input.addEventListener('input', () => {
        if (field.input.getAttribute('aria-invalid') === 'true') {
            setFieldError(field, field.check(field.input.value.trim()));
        }
    });
});

function showFormMessage(text, type, withEmailLink = false) {
    formMessage.className = `form-message is-${type}`;
    formMessage.textContent = text;
    if (withEmailLink) {
        const link = document.createElement('a');
        link.href = `mailto:${FALLBACK_EMAIL}`;
        link.textContent = FALLBACK_EMAIL;
        formMessage.append(' ', link, '.');
    }
}

function setSending(sending) {
    submitBtn.disabled = sending;
    submitLabel.textContent = sending ? 'Sending…' : 'Send message';
}

contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    formMessage.textContent = '';
    formMessage.className = 'form-message';

    // Validate every field, then focus the first one with a problem
    let firstInvalid = null;
    Object.values(fields).forEach((field) => {
        const error = field.check(field.input.value.trim());
        setFieldError(field, error);
        if (error && !firstInvalid) firstInvalid = field.input;
    });
    if (firstInvalid) {
        firstInvalid.focus();
        return;
    }

    // Spam trap filled in: pretend it worked and send nothing
    if (document.getElementById('company').value) {
        showFormMessage('Thanks, your message has been sent.', 'success');
        contactForm.reset();
        return;
    }

    if (!window.emailjs) {
        showFormMessage('The form could not load. Please email me directly at', 'error', true);
        return;
    }

    setSending(true);

    const templateParams = {
        from_name: fields.name.input.value.trim(),
        from_email: fields.email.input.value.trim(),
        message: fields.message.input.value.trim(),
        to_name: 'Endrit',
    };

    emailjs.send('service_c5t4mad', 'template_gk7cc4n', templateParams)
        .then(() => {
            showFormMessage('Thanks, your message has been sent.', 'success');
            contactForm.reset();
        }, (error) => {
            console.error('EmailJS error:', error);
            showFormMessage('The message could not be sent. Please try again, or email me directly at', 'error', true);
        })
        .finally(() => setSending(false));
});

function isValidEmail(email) {
    const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(String(email).toLowerCase());
}

// Keep the footer year current
document.getElementById('year').textContent = new Date().getFullYear();
