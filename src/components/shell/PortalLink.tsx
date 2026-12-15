"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentPropsWithRef } from "react";

export const PortalPreviewNavigation = createContext<{
  routes: readonly string[];
  navigate: (href: string) => void;
} | null>(null);

export function PortalLink({ href, onClick, ...props }: ComponentPropsWithRef<"a"> & { href: string }) {
  const preview = useContext(PortalPreviewNavigation);
  if (!preview) return <Link href={href} onClick={onClick} {...props} />;

  if (!preview.routes.includes(href)) {
    return <a role="link" aria-disabled="true" {...props}>{props.children}</a>;
  }
  return <a {...props} href={`#${href.slice(1)}`} data-preview-link={href} onClick={event => {
    event.preventDefault();
    preview.navigate(href);
    onClick?.(event);
  }} onAuxClick={event => event.preventDefault()} />;
}
