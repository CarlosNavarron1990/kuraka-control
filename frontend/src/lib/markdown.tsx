import type { CSSProperties, ReactNode } from "react";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import "../components/md-body.css";

/**
 * markdown.tsx — shared markdown-rendering config for every `.md-body` render
 * site (REQ-20260903-S7b Story F; config itself frozen at Story E, freeze §1
 * D6, §7 I-E1..I-E5). Extracted so `LayerPreview`, `RetroTabContent`,
 * `TriageDetailPage` and `Showcase` consume ONE definition instead of four —
 * the security guarantees below hold by construction at every call site,
 * not by four independent copies staying in sync.
 *
 * Safe by construction, not by convention: `react-markdown` builds React
 * nodes from the AST and has no path to `innerHTML` — no `rehype-raw`, no
 * `dangerouslySetInnerHTML`, no `skipHtml`, `urlTransform` left at its
 * default (empties `javascript:`/`data:` hrefs).
 *   - `img` never mounts an `<img>` — the only default-render node that would
 *     fetch from a remote URL sourced in someone else's file. It becomes a
 *     text placeholder instead (ENMIENDA-E1).
 *   - `a` opens EXTERNAL links (`http(s)://`) in a new tab with a hardened
 *     `rel`; an internal link (`#anchor`, a relative path) navigates the SPA
 *     in place — `target="_blank"` on those opened a new tab onto a route
 *     that 404s outside the app shell (F9).
 */
function _isExternalHref(href: string | undefined): boolean {
  return /^https?:\/\//.test(href ?? "");
}

export const MD_COMPONENTS: Components = {
  img: ({ alt, src }) => <span>{`[imagen: ${alt ?? ""} — ${src ?? ""}]`}</span>,
  a: ({ children, href }) => {
    const external = _isExternalHref(href);
    return (
      <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
        {children}
      </a>
    );
  },
};

const MD_REMARK_PLUGINS = [remarkGfm];

/**
 * Render cap (F1, REQ-20260903-S7b fix-run). `remark-gfm`'s table parser is
 * superlinear: measured 75ms→2549ms for a GFM table going 16 KiB→128 KiB
 * (34x for 8x the input) while plain text over the same range stayed linear
 * (6ms→33ms). The backend read cap (`MAX_READ_BYTES`, boundedRead.ts) is
 * 1 MiB — 8x the worst measured case — so a large table anywhere in the
 * vault or a registered project can freeze the tab. Above this size,
 * `MarkdownBody` skips the parser and shows the raw text instead.
 */
export const MD_RENDER_MAX_BYTES = 64 * 1024;

interface MarkdownBodyProps {
  children: string;
  className?: string;
  style?: CSSProperties;
}

/** Renders `children` as markdown inside the token-styled `.md-body` scope (AC8). */
export function MarkdownBody({ children, className, style }: MarkdownBodyProps): ReactNode {
  const cls = className ? `md-body ${className}` : "md-body";

  if (children.length > MD_RENDER_MAX_BYTES) {
    return (
      <div className={cls} style={style}>
        <p className="md-body-too-large-notice">
          Fichero demasiado grande para renderizar con formato; se muestra en crudo · File too large to render with
          formatting; showing raw text
        </p>
        <pre className="md-body-raw">{children}</pre>
      </div>
    );
  }

  return (
    <div className={cls} style={style}>
      <Markdown remarkPlugins={MD_REMARK_PLUGINS} components={MD_COMPONENTS}>
        {children}
      </Markdown>
    </div>
  );
}
