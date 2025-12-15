// Animation utilities for smooth, premium interactions
// All animations respect prefers-reduced-motion

export const animations = {
  // Button press animation - scale down then spring back
  buttonPress: {
    whileTap: { scale: 0.96 },
    transition: { 
      type: "spring", 
      stiffness: 400, 
      damping: 17 
    }
  },

  // Card hover - subtle lift
  cardHover: {
    whileHover: { 
      y: -4,
      transition: { duration: 0.2, ease: "easeOut" }
    }
  },

  // Page transition - fade + slide
  pageTransition: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.3, ease: "easeInOut" }
  },

  // Staggered children animation
  staggerContainer: {
    animate: {
      transition: {
        staggerChildren: 0.08
      }
    }
  },

  // Individual stagger item
  staggerItem: {
    initial: { opacity: 0, y: 20 },
    animate: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" }
    }
  },

  // Smooth morph for state changes
  morph: {
    layout: true,
    transition: { type: "spring", stiffness: 300, damping: 25 }
  },

  // Swipe reveal
  swipeReveal: {
    drag: "x",
    dragConstraints: { left: -100, right: 0 },
    dragElastic: 0.1,
    transition: { type: "spring", stiffness: 300, damping: 30 }
  }
};

// CSS class generators for animation
export const animationClasses = {
  // GPU-accelerated smooth transition
  smooth: "transition-all duration-300 ease-in-out will-change-transform",
  
  // Button interaction
  buttonInteractive: "transition-transform duration-150 ease-out active:scale-96 will-change-transform",
  
  // Card entrance
  cardEntrance: "animate-in fade-in slide-in-from-bottom-4 duration-500",
  
  // Subtle fade
  fade: "transition-opacity duration-300 ease-in-out",
  
  // Spring bounce
  spring: "transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
};

// Respect reduced motion preference
export const shouldReduceMotion = () => {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// Get appropriate animation duration based on user preference
export const getAnimationDuration = (normalDuration) => {
  return shouldReduceMotion() ? 0 : normalDuration;
};

// Stagger delay calculator
export const getStaggerDelay = (index, baseDelay = 50) => {
  return shouldReduceMotion() ? 0 : index * baseDelay;
};
