import { useEffect, useState } from "react";

export interface ViewportBox {
  /** Top edge and height of the area the player can actually see. */
  top: number;
  height: number;
  /** The full height without an on-screen keyboard, kept so the 3D scene does not resize. */
  fullHeight: number;
  /** True while an on-screen keyboard covers a good part of the page. */
  keyboard: boolean;
}

/**
 * Follows the visual viewport so the interface stays inside the visible area when a
 * mobile keyboard opens (iOS leaves the layout viewport alone and scrolls it instead).
 */
export function useVisualViewport(): ViewportBox | null {
  const [box, setBox] = useState<ViewportBox | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let baseline = Math.max(window.innerHeight, vv.height + vv.offsetTop);
    let baselineWidth = window.innerWidth;

    const update = () => {
      // A new width means rotation or a resized window, not a keyboard.
      if (window.innerWidth !== baselineWidth) {
        baselineWidth = window.innerWidth;
        baseline = Math.max(window.innerHeight, vv.height + vv.offsetTop);
      }
      const keyboard = vv.height < baseline * 0.75;
      if (!keyboard) baseline = Math.max(window.innerHeight, vv.height + vv.offsetTop);
      setBox((prev) => {
        const next = { top: vv.offsetTop, height: vv.height, fullHeight: baseline, keyboard };
        return prev &&
          prev.top === next.top &&
          prev.height === next.height &&
          prev.fullHeight === next.fullHeight &&
          prev.keyboard === next.keyboard
          ? prev
          : next;
      });
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return box;
}
