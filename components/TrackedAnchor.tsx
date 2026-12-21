'use client';

import type { CSSProperties, ReactNode } from 'react';
import { trackClient } from './PageViewTracker';

/**
 * A plain <a> that records the click before the browser leaves the page.
 *
 * TrackedCta wraps next/link, which is for routes inside this app. This one is
 * for targets that are not: HMRC's OAuth authorize URL and mailto: links. The
 * event goes out with sendBeacon (see trackClient), so it survives the
 * navigation away.
 */
export default function TrackedAnchor({
  href,
  placement,
  event = 'activation_cta_click',
  exp,
  className,
  style,
  children,
}: {
  href: string;
  /** Where on the site this control lives, e.g. 'hmrc_connect_page'. */
  placement: string;
  event?: string;
  /** Growth experiment id (agent/EXPERIMENTS.md), e.g. 'E-261221-02'. */
  exp?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      style={style}
      // Never send the OAuth URL itself: it carries the client id and redirect.
      onClick={() => trackClient(event, { placement, ...(exp ? { exp } : {}) })}
    >
      {children}
    </a>
  );
}
