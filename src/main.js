// CSS loaded via index.html link tag
/**
 * NEXUS ARENA - Interactive Website Script
 * High performance animations and interactions using vanilla JS
 */

document.addEventListener('DOMContentLoaded', () => {
  initScrollAnimations();
  initCardTiltEffect();
  initConnectorLineAnimation();
});

/**
 * 1. Scroll-triggered slide-up.
 * Sections are readable without this script. It only offsets the ones still below the fold, then slides them in.
 */
function initScrollAnimations() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('await-reveal');
        observer.unobserve(entry.target); // Run animation once
      }
    });
  }, { threshold: 0.1 }); // Triggers when 10% of the element is visible

  document.querySelectorAll('.fade-up').forEach(el => {
    if (el.closest('.hero') || el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('await-reveal');
    observer.observe(el);
  });
}

/**
 * 2. 3D Tilt Effect and Dynamic Spotlight Gradient on Tournament Cards
 */
function initCardTiltEffect() {
  const cards = document.querySelectorAll('[data-tilt]');
  
  // Disable tilt effect on small screens to prevent layout bugs and optimize touch interactions
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  if (isMobile) return;

  // Respect reduced-motion preference: skip the 3D tilt effect
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left; // Mouse position X within card
      const y = e.clientY - rect.top;  // Mouse position Y within card
      
      // Update custom properties for CSS gradient spotlight
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
      
      // Calculate rotation based on cursor offset from card center
      const width = rect.width;
      const height = rect.height;
      const rotateX = ((y - height / 2) / height) * -12; // Max rotation angle: 12 degrees
      const rotateY = ((x - width / 2) / width) * 12;
      
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;
    });

    card.addEventListener('mouseleave', () => {
      // Smooth reset on mouse leave
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      card.style.setProperty('--mouse-x', '50%');
      card.style.setProperty('--mouse-y', '0%');
    });
  });
}

/**
 * 3. SVG Connector Line Drawing Animation on Scroll
 */
function initConnectorLineAnimation() {
  const glowPath = document.getElementById('glow-path');
  const howSection = document.getElementById('how-section');
  
  if (!glowPath || !howSection) return;

  const pathLength = glowPath.getTotalLength();
  
  // Configure SVG stroke dash settings
  glowPath.style.strokeDasharray = pathLength;
  glowPath.style.strokeDashoffset = pathLength;

  let ticking = false;

  function animateConnector() {
    const rect = howSection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    
    // Check if the section is in view
    if (rect.top < viewportHeight && rect.bottom > 0) {
      // Calculate how far into the section the user has scrolled
      const elementHeight = rect.height;
      const scrolled = viewportHeight - rect.top;
      
      // Normalize percentage (0 to 1) relative to section scroll range
      // Starts drawing as section enters viewport, finishes drawing when half-way through
      const percent = Math.min(Math.max(scrolled / (elementHeight + 100), 0), 1);
      
      // Set line fill progress
      const drawOffset = pathLength - (percent * pathLength);
      glowPath.style.strokeDashoffset = drawOffset;
    }
  }

  // Bind scroll handler with requestAnimationFrame throttle
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        animateConnector();
        ticking = false;
      });
      ticking = true;
    }
  });

  // Run initial calculation in case section is already loaded in viewport
  animateConnector();
}

