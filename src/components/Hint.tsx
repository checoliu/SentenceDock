import {
  cloneElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
export function Hint({
  children,
  content,
  clickToToggle = false,
  enabled = true,
  className = "",
}: {
  children: ReactElement<{
    "aria-describedby"?: string;
    "aria-expanded"?: boolean;
  }>;
  content: ReactNode;
  clickToToggle?: boolean;
  enabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null),
    tip = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touch = useRef(false);
  const [phase, setPhase] = useState<"idle" | "pending" | "open">("idle");
  const open = phase === "open";
  const [position, setPosition] = useState({ left: 12, top: 12 });
  function clear() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }
  function close() {
    clear();
    setPhase("idle");
  }
  function schedule() {
    clear();
    if (enabled && !touch.current) {
      setPhase("pending");
      timer.current = setTimeout(() => {
        timer.current = null;
        setPhase("open");
      }, 700);
    }
  }
  useEffect(() => () => clear(), []);
  useEffect(() => {
    if (!enabled) close();
  }, [enabled]);
  useEffect(() => {
    if (phase === "idle") return;
    const outside = (event: PointerEvent) => {
      if (!anchor.current?.contains(event.target as Node)) close();
    };
    const dismiss = () => close();
    const owner=anchor.current?.ownerDocument??document;
    const ownerWindow=owner.defaultView??window;
    owner.addEventListener("pointerdown", outside);
    ownerWindow.addEventListener("scroll", dismiss, true);
    ownerWindow.addEventListener("resize", dismiss);
    return () => {
      owner.removeEventListener("pointerdown", outside);
      ownerWindow.removeEventListener("scroll", dismiss, true);
      ownerWindow.removeEventListener("resize", dismiss);
    };
  }, [phase]);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const a = anchor.current?.getBoundingClientRect(),
        t = tip.current?.getBoundingClientRect();
      if (!a || !t) return;
      const ownerWindow=anchor.current?.ownerDocument.defaultView??window;
      const left = Math.max(
        12,
        Math.min(
          a.left + a.width / 2 - t.width / 2,
          ownerWindow.innerWidth - t.width - 12,
        ),
      );
      const top =
        a.top - t.height - 10 >= 12
          ? a.top - t.height - 10
          : Math.min(a.bottom + 10, ownerWindow.innerHeight - t.height - 12);
      setPosition({ left, top: Math.max(12, top) });
    };
    place();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    if (tip.current) observer?.observe(tip.current);
    return () => observer?.disconnect();
  }, [open]);
  const visible = open && enabled;
  return (
    <span
      ref={anchor}
      className={"hint-anchor " + className}
      onPointerEnter={(event) => {
        touch.current = event.pointerType === "touch";
        schedule();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") close();
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "touch") {
          touch.current = true;
          clear();
        }
      }}
      onFocus={() => schedule()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          touch.current = false;
          close();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && phase !== "idle") {
          close();
          // A visible tooltip owns Escape. A queued tooltip has no visible
          // surface to dismiss, so let the containing card or window close.
          if (visible) event.stopPropagation();
        }
      }}
      onClick={() => {
        clear();
        if (clickToToggle && enabled)
          setPhase((value) => (value === "open" ? "idle" : "open"));
        else setPhase("idle");
      }}
    >
      {cloneElement(children, {
        "aria-describedby": visible
          ? [children.props["aria-describedby"], id].filter(Boolean).join(" ")
          : children.props["aria-describedby"],
        ...(clickToToggle ? { "aria-expanded": visible } : {}),
      })}
      {visible &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            ref={tip}
            className="hint-bubble"
            style={position}
          >
            {content}
          </div>,
          anchor.current?.ownerDocument.body??document.body,
        )}
    </span>
  );
}
export function HelpTip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Hint content={children} clickToToggle>
      <button
        type="button"
        className="icon-button help-trigger"
        aria-label={label}
      >
        <Icon name="info" size={16} />
      </button>
    </Hint>
  );
}
