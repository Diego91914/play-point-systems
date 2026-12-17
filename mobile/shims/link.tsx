import type { AnchorHTMLAttributes, MouseEvent } from "react";

// Adapter for the shared game clients' Next Link component.
export default function Link({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !href.startsWith("/")) return;
    event.preventDefault();
    window.history.pushState(null, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
  const { prefetch: _prefetch, ...anchor } = props;
  return <a {...anchor} href={href} onClick={follow} />;
}
