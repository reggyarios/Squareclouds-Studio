"use client";

import { useEffect, useRef, useState } from "react";

const MIN_THUMB_HEIGHT = 36;
const MIN_TRACK_HEIGHT = MIN_THUMB_HEIGHT * 4;

// The page footer is the last <footer> in the document (the landing Footer).
// Pages without one keep a track that runs to the bottom of the viewport.
function findPageFooter() {
  const footers = document.querySelectorAll("footer");
  return footers.length > 0 ? footers[footers.length - 1] : null;
}

export function CustomScrollbar() {
  const [scrollbar, setScrollbar] = useState({
    top: 0,
    height: 0,
    trackHeight: 0,
    visible: false,
  });
  const draggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartScrollYRef = useRef(0);
  const dragMaxThumbTopRef = useRef(1);

  useEffect(() => {
    let frameId = 0;
    let observedFooter: Element | null = null;

    const measure = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const viewportHeight = window.innerHeight;
        const documentHeight = document.documentElement.scrollHeight;
        const maxScroll = Math.max(0, documentHeight - viewportHeight);

        const footer = findPageFooter();
        if (footer !== observedFooter) {
          if (observedFooter) resizeObserver?.unobserve(observedFooter);
          if (footer) resizeObserver?.observe(footer);
          observedFooter = footer;
        }

        // The track has a fixed length: the space left above the footer when the page is
        // scrolled to the bottom. The thumb moves linearly over it, so its bottom touches the
        // footer top exactly at the end of the page and never overlaps the footer before that.
        let trackHeight = viewportHeight;
        if (footer) {
          const footerTopAtEnd =
            footer.getBoundingClientRect().top + window.scrollY - maxScroll;
          trackHeight = Math.max(0, Math.min(viewportHeight, footerTopAtEnd));
          // When the footer (almost) fills the viewport, e.g. on phones or short windows,
          // there is no room above it; fall back to the full-height track.
          if (trackHeight < MIN_TRACK_HEIGHT) trackHeight = viewportHeight;
        }

        const thumbHeight = Math.min(
          trackHeight,
          Math.max(
            MIN_THUMB_HEIGHT,
            (viewportHeight / Math.max(documentHeight, viewportHeight)) * trackHeight,
          ),
        );
        const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;

        const next = {
          top: progress * maxThumbTop,
          height: thumbHeight,
          trackHeight,
          visible: maxScroll > 0,
        };
        setScrollbar((prev) =>
          prev.top === next.top &&
          prev.height === next.height &&
          prev.trackHeight === next.trackHeight &&
          prev.visible === next.visible
            ? prev
            : next,
        );
      });
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => measure()) : null;
    const handleScroll = () => measure();
    const handleResize = () => measure();

    measure();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    resizeObserver?.observe(document.body);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    draggingRef.current = true;
    dragStartYRef.current = event.clientY;
    dragStartScrollYRef.current = window.scrollY;
    dragMaxThumbTopRef.current = Math.max(1, scrollbar.trackHeight - scrollbar.height);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;

    const viewportHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;
    const maxScroll = Math.max(0, documentHeight - viewportHeight);
    const scrollDelta =
      ((event.clientY - dragStartYRef.current) / dragMaxThumbTopRef.current) * maxScroll;

    window.scrollTo({
      top: dragStartScrollYRef.current + scrollDelta,
      behavior: "auto",
    });
  };

  const stopDragging = () => {
    draggingRef.current = false;
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-1 z-[9999] w-2"
      style={{
        height: scrollbar.trackHeight,
        opacity: scrollbar.visible ? 1 : 0,
        transition: "opacity 160ms ease",
      }}
    >
      <div
        className="pointer-events-auto absolute right-0 w-1.5 cursor-grab rounded-full bg-[#4ea8de] active:cursor-grabbing"
        style={{
          top: scrollbar.top,
          height: scrollbar.height,
          touchAction: "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
      />
    </div>
  );
}
