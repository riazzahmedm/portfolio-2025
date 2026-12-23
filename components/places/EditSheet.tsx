'use client'
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

/** An edit form in a bottom sheet: Escape closes it, focus moves in and stays inside until it closes. */
export default function EditSheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })   // always the latest, without re-running the focus setup below

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    sheet.current?.focus()
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { closeRef.current(); return }
      if (e.key !== 'Tab' || !sheet.current) return
      const items = [...sheet.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      if (items.length === 0) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); before?.focus() }
  }, [])

  return (
    <div className="dy-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className="dy-sheet-body" ref={sheet} tabIndex={-1} onClick={e => e.stopPropagation()}>
        <button type="button" className="dy-sheet-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {children}
      </div>
    </div>
  )
}
