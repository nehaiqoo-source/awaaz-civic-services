'use client'

import { useState, useSyncExternalStore } from 'react'
import { bookmarkletFor } from '@/lib/load-overlay'

const noopSubscribe = () => () => {}

function useBookmarklet(): string {
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => '')
  return origin ? bookmarkletFor(origin) : ''
}

/** The bookmark code with a Copy button (phones). */
export function BookmarkletCopy() {
  const code = useBookmarklet()
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied('yes')
    } catch {
      setCopied('no')
    }
  }

  return (
    <div className="bm-copy">
      <div>
        <button type="button" className="primary bm-copy-button" onClick={copy} disabled={!code}>
          Copy code · कोड कॉपी करें
        </button>
      </div>
      {copied === 'yes' && (
        <p role="status">
          Copied. Now follow the steps for your phone below. <span lang="hi">कॉपी हो गया। अब नीचे अपने फ़ोन के कदम देखें।</span>
        </p>
      )}
      {copied === 'no' && (
        <p role="alert" className="error">
          Could not copy. Press and hold inside the box below, choose Select all, then Copy.
        </p>
      )}
      <details>
        <summary>See the code · कोड देखें</summary>
        <textarea readOnly rows={4} value={code} aria-label="Bookmark code" onFocus={(e) => e.currentTarget.select()} />
      </details>
    </div>
  )
}

/** A link to drag onto the bookmarks bar (computers). */
export function BookmarkletDrag() {
  const code = useBookmarklet()
  // React refuses javascript: URLs as props, so the href is set directly on the element.
  const setLink = (node: HTMLAnchorElement | null) => {
    if (node && code) node.setAttribute('href', code)
  }
  return (
    <p>
      <a ref={setLink} className="bookmarklet" onClick={(e) => e.preventDefault()}>
        Awaaz आवाज़
      </a>
    </p>
  )
}
