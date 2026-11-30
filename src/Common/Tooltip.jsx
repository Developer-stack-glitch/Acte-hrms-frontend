import React, { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';

const MotionDiv = motion.div;

const ARROW_BASE_CLASSES = {
  top: 'top-full -translate-x-1/2 border-t-gray-900 border-x-transparent border-b-transparent',
  bottom: 'bottom-full -translate-x-1/2 border-b-gray-900 border-x-transparent border-t-transparent',
  left: 'left-full top-1/2 -translate-y-1/2 border-l-gray-900 border-y-transparent border-r-transparent',
  right: 'right-full top-1/2 -translate-y-1/2 border-r-gray-900 border-y-transparent border-l-transparent'
};

const Tooltip = ({ children, text, position = 'top' }) => {
  const [show, setShow] = useState(false);
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const arrowRef = useRef(null);

  const updateCoords = useCallback(() => {
    const triggerEl = triggerRef.current;
    const ttEl = tooltipRef.current;
    if (!triggerEl || !ttEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const ttWidth = ttEl.offsetWidth || 0;
    const ttHeight = ttEl.offsetHeight || 0;
    const margin = 8;

    let actualPosition = position;
    let top = 0;
    let left = 0;
    let arrowOffset = null;

    if (position === 'top' || position === 'bottom') {
      const fitsTop = rect.top - ttHeight - 10 >= margin;
      const fitsBottom = rect.bottom + ttHeight + 10 <= window.innerHeight - margin;

      if (position === 'top' && !fitsTop && fitsBottom) {
        actualPosition = 'bottom';
      } else if (position === 'bottom' && !fitsBottom && fitsTop) {
        actualPosition = 'top';
      }

      top = actualPosition === 'top'
        ? Math.max(margin, rect.top - ttHeight - 8)
        : Math.min(window.innerHeight - ttHeight - margin, rect.bottom + 8);

      const anchorX = rect.left + rect.width / 2;
      left = Math.max(margin, Math.min(anchorX - ttWidth / 2, window.innerWidth - ttWidth - margin));
      arrowOffset = Math.max(10, Math.min(anchorX - left, ttWidth - 10));
    } else if (position === 'left') {
      const fitsLeft = rect.left - ttWidth - 10 >= margin;
      if (!fitsLeft && rect.right + ttWidth + 10 <= window.innerWidth - margin) {
        actualPosition = 'right';
      }
      left = actualPosition === 'left'
        ? Math.max(margin, rect.left - ttWidth - 8)
        : Math.min(window.innerWidth - ttWidth - margin, rect.right + 8);
      top = Math.max(margin, Math.min(rect.top + rect.height / 2 - ttHeight / 2, window.innerHeight - ttHeight - margin));
    } else {
      const fitsRight = rect.right + ttWidth + 10 <= window.innerWidth - margin;
      if (!fitsRight && rect.left - ttWidth - 10 >= margin) {
        actualPosition = 'left';
      }
      left = actualPosition === 'right'
        ? Math.min(window.innerWidth - ttWidth - margin, rect.right + 8)
        : Math.max(margin, rect.left - ttWidth - 8);
      top = Math.max(margin, Math.min(rect.top + rect.height / 2 - ttHeight / 2, window.innerHeight - ttHeight - margin));
    }

    ttEl.style.top = `${top}px`;
    ttEl.style.left = `${left}px`;
    ttEl.style.visibility = 'visible';

    if (arrowRef.current) {
      arrowRef.current.className = `absolute border-4 ${ARROW_BASE_CLASSES[actualPosition] || ARROW_BASE_CLASSES.top}`;
      arrowRef.current.style.left = arrowOffset !== null ? `${arrowOffset}px` : '';
    }
  }, [position]);

  useLayoutEffect(() => {
    if (show) {
      updateCoords();
    }
  }, [show, text, updateCoords]);

  useEffect(() => {
    if (!show) return;
    const interval = setInterval(updateCoords, 100);
    window.addEventListener('scroll', updateCoords, true);
    window.addEventListener('resize', updateCoords);
    return () => {
      clearInterval(interval);
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords);
    };
  }, [show, updateCoords]);

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-block"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      >
        {children}
      </div>
      {createPortal(
        <AnimatePresence>
          {show && (
            <MotionDiv
              ref={tooltipRef}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.1, ease: 'easeOut' }}
              style={{
                top: 0,
                left: 0,
                position: 'fixed',
                visibility: 'hidden'
              }}
              className="z-[9999999] px-3 py-1.5 bg-gray-900 text-white text-[11px] font-medium rounded-md shadow-2xl whitespace-nowrap pointer-events-none drop-shadow-md max-w-[calc(100vw-16px)]"
            >
              {text}
              <div
                ref={arrowRef}
                className={`absolute border-4 ${ARROW_BASE_CLASSES[position] || ARROW_BASE_CLASSES.top}`}
              />
            </MotionDiv>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default Tooltip;
