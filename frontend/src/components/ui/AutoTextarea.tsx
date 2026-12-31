import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "../../lib/utils";

interface AutoTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  minHeight?: number;
  maxHeight?: number;
}

export const AutoTextarea = forwardRef<HTMLTextAreaElement, AutoTextareaProps>(
  function AutoTextarea(
    { value, className, minHeight = 44, maxHeight, onChange, ...props },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLTextAreaElement>(null);

    useImperativeHandle(forwardedRef, () => innerRef.current as HTMLTextAreaElement);

    useLayoutEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      el.style.height = "auto";
      const nextHeight = Math.max(el.scrollHeight, minHeight);
      const clampedHeight = maxHeight ? Math.min(nextHeight, maxHeight) : nextHeight;
      el.style.height = `${clampedHeight}px`;
      el.style.overflowY = maxHeight && nextHeight > maxHeight ? "auto" : "hidden";
    }, [value, minHeight, maxHeight]);

    return (
      <textarea
        ref={innerRef}
        value={value}
        onChange={onChange}
        rows={1}
        className={cn("resize-none overflow-hidden", className)}
        {...props}
      />
    );
  },
);
