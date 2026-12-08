import React from "react";
import { ArrowDown } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAutoScroll } from "../../hooks/useAutoScroll";

const ChatMessageList = React.forwardRef(
    // eslint-disable-next-line no-unused-vars
    ({ className = "", children, smooth = false, ...props }, _ref) => {
        const {
            scrollRef,
            isAtBottom,
            scrollToBottom,
            disableAutoScroll,
        } = useAutoScroll({
            smooth,
            content: children,
        });

        return (
            <div className="relative w-full h-full">
                <div
                    className={`flex flex-col w-full h-full p-4 overflow-y-auto ${className} scroll-smooth`}
                    ref={scrollRef}
                    onWheel={disableAutoScroll}
                    onTouchMove={disableAutoScroll}
                    {...props}
                >
                    <div className="flex flex-col gap-6">{children}</div>
                </div>

                {!isAtBottom && (
                    <Button
                        onClick={() => {
                            scrollToBottom();
                        }}
                        size="icon"
                        variant="outline"
                        className="absolute bottom-4 left-1/2 transform -translate-x-1/2 inline-flex rounded-full shadow-lg border-white/20 bg-indigo-600 text-white hover:bg-indigo-700"
                        aria-label="Scroll to bottom"
                    >
                        <ArrowDown className="h-5 w-5" />
                    </Button>
                )}
            </div>
        );
    }
);

ChatMessageList.displayName = "ChatMessageList";

export { ChatMessageList };
