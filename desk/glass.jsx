import React from "react";
import { createRoot } from "react-dom/client";
import { Glass } from "glisse";

// Keep the native controls usable even if this optional enhancement fails.
for (const host of document.querySelectorAll("footer > .glass")) {
  const slot = document.createElement("div");
  slot.className = "lens-slot";
  slot.setAttribute("aria-hidden", "true");
  host.prepend(slot);
  createRoot(slot).render(
    <>
      <Glass
        variant="clear"
        className="desk-lens"
        ref={(node) => {
          host.classList.toggle("enhanced", Boolean(node));
        }}
      />
      {host.matches("nav") && (
        <Glass variant="clear" className="desk-lens selection" />
      )}
    </>,
  );
}
