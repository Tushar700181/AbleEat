import { useRef, useState, useEffect, useCallback } from 'react';

export function useAutoScroll({ content, smooth = false }) {
    const scrollRef = useRef(null);
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);

    const scrollToBottom = useCallback(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({
                top: scrollRef.current.scrollHeight,
                behavior: smooth ? 'smooth' : 'auto',
            });
        }
        // We re-enable auto-scroll when manually scrolling to bottom
        setAutoScrollEnabled(true);
    }, [smooth]);

    const handleScroll = useCallback(() => {
        if (scrollRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
            // Allow a small threshold (e.g. 20px) to consider "at bottom"
            const distanceToBottom = scrollHeight - scrollTop - clientHeight;
            const atBottom = distanceToBottom < 20;

            setIsAtBottom(atBottom);

            // If user scrolls up significantly, disable auto-scroll
            if (!atBottom && autoScrollEnabled) {
                // Only disable if we are really moving away from bottom
                if (distanceToBottom > 50) {
                    setAutoScrollEnabled(false);
                }
            } else if (atBottom && !autoScrollEnabled) {
                // If we are at the bottom again, re-enable
                setAutoScrollEnabled(true);
            }
        }
    }, [autoScrollEnabled]);

    useEffect(() => {
        const element = scrollRef.current;
        if (element) {
            element.addEventListener('scroll', handleScroll);
            return () => element.removeEventListener('scroll', handleScroll);
        }
    }, [handleScroll]);

    // Scroll on content change if enabled
    useEffect(() => {
        if (autoScrollEnabled) {
            // Use a timeout to allow layout to update
            const timeoutId = setTimeout(() => {
                scrollToBottom();
            }, 100);
            return () => clearTimeout(timeoutId);
        }
    }, [content, autoScrollEnabled, scrollToBottom]);

    return {
        scrollRef,
        isAtBottom,
        autoScrollEnabled,
        scrollToBottom,
        disableAutoScroll: () => setAutoScrollEnabled(false),
    };
}
