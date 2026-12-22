'use client'
import { useEffect } from 'react'

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label'

/**
 * Moves the hand-drawn arrow (`.hand-cursor`) with the mouse. It follows exactly (no lag), so clicks land where the tip is.
 * Over a link or button it leans in (`is-link`), and it dips while the button is held (`is-down`); the look is in globals.css.
 */
export function useCursor() {
  useEffect(() => {
    // Only activate on desktop with mouse — skip touch/stylus/narrow-viewport devices
    if (!window.matchMedia('(pointer: fine) and (hover: hover) and (min-width: 1025px)').matches) return

    const cursor = document.querySelector('.hand-cursor') as HTMLElement | null
    if (!cursor) return

    let x = -100, y = -100, raf = 0

    const onMove = (e: MouseEvent) => { x = e.clientX; y = e.clientY }
    // Position through a transform inside rAF: compositor-only, no reflow. The tip of the arrow sits 2px in from the corner.
    const tick = () => {
      cursor.style.transform = `translate(${x - 2}px, ${y - 2}px)`
      raf = requestAnimationFrame(tick)
    }

    // Event delegation on the document: nothing to attach to each element, nothing to leak.
    const onOver = (e: MouseEvent) => {
      if ((e.target as Element)?.closest(INTERACTIVE)) cursor.classList.add('is-link')
    }
    const onOut = (e: MouseEvent) => {
      const related = e.relatedTarget as Element | null
      if ((e.target as Element)?.closest(INTERACTIVE) && !related?.closest(INTERACTIVE)) cursor.classList.remove('is-link')
    }
    const onDown = () => cursor.classList.add('is-down')
    const onUp   = () => cursor.classList.remove('is-down')

    document.addEventListener('mouseover', onOver)
    document.addEventListener('mouseout', onOut)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('mouseup', onUp)
    window.addEventListener('mousemove', onMove)
    raf = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('mouseup', onUp)
      cancelAnimationFrame(raf)
    }
  }, [])
}
