// Comprehensive utility functions for Language AI

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };
    
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span class="toast-message">${escapeHtml(message)}</span>
        <button class="toast-close" aria-label="Close">&times;</button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    
    const closeToast = () => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    };
    
    toast.querySelector('.toast-close').addEventListener('click', closeToast);
    setTimeout(closeToast, duration);
    
    return toast;
}

// ==================== MODAL SYSTEM ====================
function createModal(title, content, options = {}) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'modal-title');
    
    const { showClose = true, size = 'medium', onClose = null } = options;
    
    modal.innerHTML = `
        <div class="modal-content modal-${size}">
            <div class="modal-header">
                <h2 id="modal-title">${escapeHtml(title)}</h2>
                ${showClose ? '<button class="modal-close" aria-label="Close modal">&times;</button>' : ''}
            </div>
            <div class="modal-body">
                ${typeof content === 'string' ? content : content.outerHTML}
            </div>
            ${options.footer ? `<div class="modal-footer">${options.footer}</div>` : ''}
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    const closeModal = () => {
        modal.classList.add('closing');
        setTimeout(() => {
            modal.remove();
            document.body.style.overflow = '';
            if (onClose) onClose();
        }, 300);
    };
    
    modal.querySelector('.modal-close')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.body.contains(modal)) {
            closeModal();
        }
    });
    
    setTimeout(() => modal.classList.add('show'), 10);
    
    return { modal, close: closeModal };
}

// ==================== LOADING INDICATORS ====================
function showLoading(target = null) {
    const loader = document.createElement('div');
    loader.className = 'loading-spinner';
    loader.setAttribute('aria-label', 'Loading');
    loader.innerHTML = '<div class="spinner"></div><span>Loading...</span>';
    
    if (target) {
        target.appendChild(loader);
        target.style.position = 'relative';
    } else {
        loader.classList.add('loading-overlay');
        document.body.appendChild(loader);
    }
    
    return loader;
}

function hideLoading(loader) {
    if (loader && loader.parentNode) {
        loader.classList.add('fade-out');
        setTimeout(() => loader.remove(), 300);
    }
}

// ==================== FORM VALIDATION ====================
function validateForm(form) {
    const errors = [];
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    
    inputs.forEach(input => {
        const errorMsg = validateField(input);
        if (errorMsg) {
            errors.push({ field: input, message: errorMsg });
            showFieldError(input, errorMsg);
        } else {
            clearFieldError(input);
        }
    });
    
    return errors.length === 0;
}

function validateField(field) {
    const value = field.value.trim();
    const type = field.type;
    const required = field.hasAttribute('required');
    
    if (required && !value) {
        return `${field.labels?.[0]?.textContent || field.name || 'This field'} is required`;
    }
    
    if (value) {
        if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            return 'Please enter a valid email address';
        }
        if (type === 'url' && !/^https?:\/\/.+/.test(value)) {
            return 'Please enter a valid URL';
        }
        if (field.hasAttribute('minlength') && value.length < parseInt(field.getAttribute('minlength'))) {
            return `Minimum length is ${field.getAttribute('minlength')} characters`;
        }
        if (field.hasAttribute('maxlength') && value.length > parseInt(field.getAttribute('maxlength'))) {
            return `Maximum length is ${field.getAttribute('maxlength')} characters`;
        }
    }
    
    return null;
}

function showFieldError(field, message) {
    clearFieldError(field);
    field.classList.add('error');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    errorDiv.setAttribute('role', 'alert');
    field.parentNode.insertBefore(errorDiv, field.nextSibling);
}

function clearFieldError(field) {
    field.classList.remove('error');
    const errorDiv = field.parentNode.querySelector('.field-error');
    if (errorDiv) errorDiv.remove();
}

// ==================== DEBOUNCE & THROTTLE ====================
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ==================== SMOOTH SCROLLING ====================
function smoothScrollTo(target, offset = 0) {
    const element = typeof target === 'string' ? document.querySelector(target) : target;
    if (!element) return;
    
    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - offset;
    
    window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
    });
}

// ==================== ACCORDION ====================
function initAccordion(container) {
    const items = container.querySelectorAll('.accordion-item');
    
    items.forEach(item => {
        const header = item.querySelector('.accordion-header');
        const content = item.querySelector('.accordion-content');
        
        if (!header || !content) return;
        
        header.setAttribute('role', 'button');
        header.setAttribute('aria-expanded', 'false');
        header.setAttribute('tabindex', '0');
        
        header.addEventListener('click', () => toggleAccordion(item));
        header.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleAccordion(item);
            }
        });
    });
}

function toggleAccordion(item) {
    const isOpen = item.classList.contains('active');
    const header = item.querySelector('.accordion-header');
    const content = item.querySelector('.accordion-content');
    
    item.classList.toggle('active');
    header.setAttribute('aria-expanded', !isOpen);
    
    if (isOpen) {
        content.style.maxHeight = null;
    } else {
        content.style.maxHeight = content.scrollHeight + 'px';
    }
}

// ==================== TABS ====================
function initTabs(container) {
    const tabs = container.querySelectorAll('.tab-button');
    const panels = container.querySelectorAll('.tab-panel');
    
    tabs.forEach((tab, index) => {
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', index === 0);
        tab.setAttribute('tabindex', index === 0 ? '0' : '-1');
        
        tab.addEventListener('click', () => switchTab(container, index));
        tab.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                const direction = e.key === 'ArrowRight' ? 1 : -1;
                const newIndex = (index + direction + tabs.length) % tabs.length;
                switchTab(container, newIndex);
                tabs[newIndex].focus();
            }
        });
    });
    
    panels.forEach((panel, index) => {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-hidden', index !== 0);
        if (index === 0) panel.classList.add('active');
    });
}

function switchTab(container, index) {
    const tabs = container.querySelectorAll('.tab-button');
    const panels = container.querySelectorAll('.tab-panel');
    
    tabs.forEach((tab, i) => {
        const isActive = i === index;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive);
        tab.setAttribute('tabindex', isActive ? '0' : '-1');
    });
    
    panels.forEach((panel, i) => {
        const isActive = i === index;
        panel.classList.toggle('active', isActive);
        panel.setAttribute('aria-hidden', !isActive);
    });
}

// ==================== CAROUSEL ====================
function initCarousel(container, options = {}) {
    const { autoplay = false, interval = 5000, loop = true } = options;
    const slides = container.querySelectorAll('.carousel-slide');
    const prevBtn = container.querySelector('.carousel-prev');
    const nextBtn = container.querySelector('.carousel-next');
    const indicators = container.querySelectorAll('.carousel-indicator');
    
    let currentIndex = 0;
    let autoplayInterval = null;
    
    function showSlide(index) {
        slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === index);
            slide.setAttribute('aria-hidden', i !== index);
        });
        
        indicators.forEach((indicator, i) => {
            indicator.classList.toggle('active', i === index);
        });
        
        currentIndex = index;
    }
    
    function nextSlide() {
        const next = loop ? (currentIndex + 1) % slides.length : Math.min(currentIndex + 1, slides.length - 1);
        showSlide(next);
    }
    
    function prevSlide() {
        const prev = loop ? (currentIndex - 1 + slides.length) % slides.length : Math.max(currentIndex - 1, 0);
        showSlide(prev);
    }
    
    nextBtn?.addEventListener('click', nextSlide);
    prevBtn?.addEventListener('click', prevSlide);
    
    indicators.forEach((indicator, index) => {
        indicator.addEventListener('click', () => showSlide(index));
    });
    
    if (autoplay) {
        autoplayInterval = setInterval(nextSlide, interval);
        container.addEventListener('mouseenter', () => clearInterval(autoplayInterval));
        container.addEventListener('mouseleave', () => {
            autoplayInterval = setInterval(nextSlide, interval);
        });
    }
    
    // Keyboard navigation
    container.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') prevSlide();
        if (e.key === 'ArrowRight') nextSlide();
    });
    
    showSlide(0);
    
    return { next: nextSlide, prev: prevSlide, goTo: showSlide };
}

// ==================== LAZY LOADING ====================
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        });
        
        images.forEach(img => imageObserver.observe(img));
    } else {
        // Fallback for older browsers
        images.forEach(img => {
            img.src = img.dataset.src;
            img.classList.add('loaded');
        });
    }
}

// ==================== SCROLL ANIMATIONS ====================
function initScrollAnimations() {
    const animatedElements = document.querySelectorAll('[data-animate]');
    
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animated');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        
        animatedElements.forEach(el => observer.observe(el));
    }
}

// ==================== KEYBOARD NAVIGATION ====================
function initKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
        // Skip navigation if user is typing in input/textarea
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        // Escape key closes modals
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal-overlay.show');
            if (openModal) {
                openModal.querySelector('.modal-close')?.click();
            }
        }
    });
}

// ==================== COOKIE CONSENT ====================
function initCookieConsent() {
    if (localStorage.getItem('cookieConsent') === 'accepted') return;
    
    const banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.innerHTML = `
        <div class="cookie-content">
            <p>We use cookies to enhance your experience. By continuing to visit this site you agree to our use of cookies.</p>
            <div class="cookie-actions">
                <button class="cookie-accept">Accept</button>
                <button class="cookie-decline">Decline</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(banner);
    
    banner.querySelector('.cookie-accept').addEventListener('click', () => {
        localStorage.setItem('cookieConsent', 'accepted');
        banner.classList.add('hide');
        setTimeout(() => banner.remove(), 300);
    });
    
    banner.querySelector('.cookie-decline').addEventListener('click', () => {
        localStorage.setItem('cookieConsent', 'declined');
        banner.classList.add('hide');
        setTimeout(() => banner.remove(), 300);
    });
}

// ==================== UTILITY FUNCTIONS ====================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(date) {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(new Date(date));
}

function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!', 'success');
        });
    } else {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('Copied to clipboard!', 'success');
    }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
    initLazyLoading();
    initScrollAnimations();
    initKeyboardNavigation();
    initCookieConsent();
    
    // Initialize accordions
    document.querySelectorAll('.accordion').forEach(initAccordion);
    
    // Initialize tabs
    document.querySelectorAll('.tabs').forEach(initTabs);
    
    // Initialize carousels
    document.querySelectorAll('.carousel').forEach(carousel => initCarousel(carousel));
});

// Export for use in other scripts
window.utils = {
    showToast,
    createModal,
    showLoading,
    hideLoading,
    validateForm,
    validateField,
    debounce,
    throttle,
    smoothScrollTo,
    initAccordion,
    initTabs,
    initCarousel,
    escapeHtml,
    formatDate,
    copyToClipboard
};

