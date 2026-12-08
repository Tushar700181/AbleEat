import React from 'react';

const Button = React.forwardRef(({ className = "", variant = "default", size = "default", ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:pointer-events-none disabled:opacity-50 ring-offset-background";

    const variants = {
        default: "bg-indigo-600 text-white hover:bg-indigo-700",
        outline: "border border-white/20 bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm",
        ghost: "hover:bg-white/10 text-white",
    };

    const sizes = {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        icon: "h-10 w-10 rounded-full",
    };

    return (
        <button
            ref={ref}
            className={`${baseStyles} ${variants[variant] || variants.default} ${sizes[size] || sizes.default} ${className}`}
            {...props}
        />
    );
});

Button.displayName = "Button";

export { Button };
