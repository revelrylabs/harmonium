// Harmonium browser behavior for the harmonium_ex Phoenix components.
//
// Dependency-free ES module, no build step. Import it once from your app's
// JavaScript (or load it with <script type="module">). It defines custom
// elements that the hm_* components render as `display: contents` wrappers,
// so the behavior attaches in controller-rendered pages and LiveView alike,
// including markup LiveView patches in later:
//
//   <hm-overlay>  hm_dialog, hm_drawer: focus trap, initial focus, focus
//                 return, scroll lock, labelling by the dialog header
//   <hm-popover>  hm_popover: toggle, Escape / outside click, positioning
//   <hm-tooltip>  hm_tooltip: hover / focus, Escape, positioning
//   <hm-toast>    hm_toast: auto-dismiss after `duration`, paused on hover/focus
//
// The primitives below (focus trap, dismissal, positioning) are exported for
// other components and tests.

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',')

const OPPOSITE = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'}

let uid = 0
const nextId = (prefix) => `${prefix}-${++uid}`

// ---------------------------------------------------------------------------
// Focus
// ---------------------------------------------------------------------------

/** Elements inside `container` that Tab can reach, in DOM order. */
export function tabbables(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.closest('[hidden], [inert]') &&
      (typeof el.checkVisibility !== 'function' || el.checkVisibility()),
  )
}

/**
 * Keeps Tab and Shift+Tab inside `container`. Call it from a keydown handler;
 * it does nothing for other keys.
 */
export function trapTab(container, event) {
  if (event.key !== 'Tab') return
  const items = tabbables(container)
  const active = document.activeElement
  if (items.length === 0) {
    event.preventDefault()
    container.focus()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  const inside = container.contains(active) && active !== container
  if (event.shiftKey && (!inside || active === first)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (!inside || active === last)) {
    event.preventDefault()
    first.focus()
  }
}

/** Focuses `[autofocus]`, else the first tabbable element, else `container`. */
export function focusFirst(container) {
  const target =
    container.querySelector('[autofocus]') ||
    tabbables(container)[0] ||
    container
  target.focus({preventScroll: false})
}

/**
 * Returns a function that puts focus back on whatever had it now, if focus
 * was lost (it is on <body>) or is still inside `container`.
 */
export function rememberFocus(container) {
  const opener = document.activeElement
  return () => {
    const active = document.activeElement
    const lost =
      !active ||
      active === document.body ||
      (container && container.contains(active))
    if (lost && opener && opener !== document.body && opener.isConnected) {
      opener.focus({preventScroll: true})
    }
  }
}

// ---------------------------------------------------------------------------
// Dismissal
// ---------------------------------------------------------------------------

/**
 * Calls `onDismiss(reason)` on Escape inside `root` (`'escape'`) or a pointer
 * press outside `root` (`'outside'`). Escape is stopped from bubbling, so an
 * enclosing dialog's `phx-window-keydown` doesn't also close. Returns a
 * cleanup function.
 */
export function dismissable(root, onDismiss) {
  const onKeydown = (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    onDismiss('escape')
  }
  const onPointerdown = (event) => {
    if (!root.contains(event.target)) onDismiss('outside')
  }
  root.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onPointerdown, true)
  return () => {
    root.removeEventListener('keydown', onKeydown)
    document.removeEventListener('pointerdown', onPointerdown, true)
  }
}

// ---------------------------------------------------------------------------
// Positioning
// ---------------------------------------------------------------------------

const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

/**
 * Where to put a floating box of `size` ({width, height}) next to `anchor`
 * (a DOMRect) on `side`, inside a viewport of {width, height}. Flips to the
 * opposite side when `side` doesn't fit and the opposite does, then clamps
 * so the box stays at least `padding` px inside the viewport on both axes.
 * Returns {x, y, side}.
 */
export function computePosition(anchor, size, side, viewport, padding = 8) {
  const room = {
    top: anchor.top - padding,
    bottom: viewport.height - anchor.bottom - padding,
    left: anchor.left - padding,
    right: viewport.width - anchor.right - padding,
  }
  const need = (s) => (s === 'top' || s === 'bottom' ? size.height : size.width)
  if (room[side] < need(side) && room[OPPOSITE[side]] >= need(side))
    side = OPPOSITE[side]

  let x
  let y
  if (side === 'top' || side === 'bottom') {
    x = anchor.left + anchor.width / 2 - size.width / 2
    y = side === 'top' ? anchor.top - size.height : anchor.bottom
  } else {
    x = side === 'left' ? anchor.left - size.width : anchor.right
    y = anchor.top + anchor.height / 2 - size.height / 2
  }
  return {
    x: clamp(x, padding, viewport.width - size.width - padding),
    y: clamp(y, padding, viewport.height - size.height - padding),
    side,
  }
}

function viewportSize() {
  const root = document.documentElement
  return {
    width: root.clientWidth || window.innerWidth,
    height: root.clientHeight || window.innerHeight,
  }
}

/**
 * Positions `positioner` (position: fixed) next to `anchor` on `side` and
 * keeps it there on scroll and resize. Sets `data-side` on the positioner and
 * its first child to the side actually used. Returns a cleanup function.
 */
export function autoPosition(anchor, positioner, side) {
  const content = positioner.firstElementChild
  const update = () => {
    const style = positioner.style
    style.position = 'fixed'
    style.left = '0px'
    style.top = '0px'
    // Measure with the requested side's margin; flipping swaps it for the
    // same margin on the other side, so the size doesn't change.
    if (content) content.setAttribute('data-side', side)
    const box = positioner.getBoundingClientRect()
    const place = computePosition(
      anchor.getBoundingClientRect(),
      {width: box.width, height: box.height},
      side,
      viewportSize(),
    )
    positioner.setAttribute('data-side', place.side)
    if (content) content.setAttribute('data-side', place.side)
    style.left = `${place.x}px`
    style.top = `${place.y}px`
    // A transformed ancestor makes `fixed` relative to it; correct for that.
    const actual = positioner.getBoundingClientRect()
    const dx = actual.left - place.x
    const dy = actual.top - place.y
    if (dx || dy) {
      style.left = `${place.x - dx}px`
      style.top = `${place.y - dy}px`
    }
  }
  update()
  window.addEventListener('scroll', update, true)
  window.addEventListener('resize', update)
  return () => {
    window.removeEventListener('scroll', update, true)
    window.removeEventListener('resize', update)
  }
}

// ---------------------------------------------------------------------------
// Scroll lock
// ---------------------------------------------------------------------------

let scrollLocks = 0
let savedBodyStyle = null

/** Locks page scroll until the returned function is called (nests). */
export function lockScroll() {
  const body = document.body
  if (scrollLocks++ === 0) {
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    savedBodyStyle = {
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    }
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
  }
  let released = false
  return () => {
    if (released) return
    released = true
    if (--scrollLocks === 0 && savedBodyStyle) {
      body.style.overflow = savedBodyStyle.overflow
      body.style.paddingRight = savedBodyStyle.paddingRight
      savedBodyStyle = null
    }
  }
}

// ---------------------------------------------------------------------------
// Custom elements
// ---------------------------------------------------------------------------

/**
 * Base class: runs `setup()` once the element and its children are in the
 * document, and the cleanups registered with `onCleanup()` once it has
 * really left it (not when it is only moved).
 */
class HmElement extends HTMLElement {
  connectedCallback() {
    if (this._active) return
    this._active = true
    this._cleanups = []
    if (document.readyState === 'loading') {
      document.addEventListener(
        'DOMContentLoaded',
        () => this._active && this.isConnected && this.setup(),
        {once: true},
      )
    } else {
      this.setup()
    }
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || !this._active) return
      this._active = false
      for (const cleanup of this._cleanups.splice(0).reverse()) cleanup()
    })
  }

  onCleanup(fn) {
    this._cleanups.push(fn)
  }

  listen(target, type, handler, options) {
    target.addEventListener(type, handler, options)
    this.onCleanup(() => target.removeEventListener(type, handler, options))
  }

  setup() {}
}

const openOverlays = []

/**
 * <hm-overlay> wraps a modal dialog or drawer that the server renders while
 * it is open. Escape and click-outside stay with the component's
 * `phx-window-keydown` / `phx-click-away` (`on_close`), so they run exactly
 * once; this element manages focus and scroll.
 */
class HmOverlay extends HmElement {
  setup() {
    const panel =
      this.querySelector('.hm-dialog, .hm-drawer') ||
      this.querySelector('[role="dialog"]')
    if (!panel) return
    const restoreFocus = rememberFocus(this)
    openOverlays.push(this)
    this.onCleanup(() => {
      openOverlays.splice(openOverlays.indexOf(this), 1)
      restoreFocus()
    })
    this.onCleanup(lockScroll())

    // Label the dialog by its header, as React's DialogHeader does. Re-run
    // after LiveView patches, which drop attributes the server didn't render.
    let autoLabel = null
    const label = () => {
      const current = panel.getAttribute('aria-labelledby')
      if (
        panel.hasAttribute('aria-label') ||
        (current && current !== autoLabel)
      )
        return
      const header = panel.querySelector('.hm-dialog-header')
      if (!header) return
      if (!header.id) header.id = autoLabel || nextId('hm-dialog-title')
      autoLabel = header.id
      if (current !== autoLabel)
        panel.setAttribute('aria-labelledby', autoLabel)
    }
    label()
    const observer = new MutationObserver(label)
    observer.observe(panel, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['id', 'aria-labelledby', 'aria-label'],
    })
    this.onCleanup(() => observer.disconnect())

    const isTop = () => openOverlays[openOverlays.length - 1] === this
    this.listen(this, 'keydown', (event) => {
      if (isTop()) trapTab(panel, event)
    })
    this.listen(document, 'focusin', (event) => {
      if (isTop() && !this.contains(event.target)) focusFirst(panel)
    })

    if (!panel.contains(document.activeElement)) focusFirst(panel)
  }
}

/**
 * <hm-popover side="bottom"> wraps hm_popover: the trigger toggles the
 * content, which is positioned next to it and closes on Escape, an outside
 * click or when focus leaves.
 */
class HmPopover extends HmElement {
  setup() {
    const trigger = this.querySelector('.hm-popover-trigger')
    const positioner = this.querySelector('.hm-popover-positioner')
    const content = this.querySelector('.hm-popover-content')
    if (!trigger || !positioner || !content) return
    const side = this.getAttribute('side') || 'bottom'
    let closeOpen = null

    const close = (returnFocus) => {
      if (!closeOpen) return
      closeOpen()
      closeOpen = null
      positioner.hidden = true
      positioner.removeAttribute('data-open')
      trigger.setAttribute('aria-expanded', 'false')
      trigger.removeAttribute('data-popup-open')
      if (returnFocus) trigger.focus()
    }

    const open = () => {
      if (closeOpen) return
      positioner.hidden = false
      positioner.setAttribute('data-open', '')
      trigger.setAttribute('aria-expanded', 'true')
      trigger.setAttribute('data-popup-open', '')
      const cleanups = [
        autoPosition(trigger, positioner, side),
        dismissable(this, (reason) => {
          if (reason === 'escape') return close(true)
          close(false)
          // After an outside press that left focus nowhere, go back to the
          // trigger (the browser moves focus after pointerdown).
          setTimeout(() => {
            const active = document.activeElement
            if (!active || active === document.body)
              trigger.focus({preventScroll: true})
          })
        }),
      ]
      const onFocusout = (event) => {
        if (event.relatedTarget && !this.contains(event.relatedTarget))
          close(false)
      }
      this.addEventListener('focusout', onFocusout)
      cleanups.push(() => this.removeEventListener('focusout', onFocusout))
      closeOpen = () => cleanups.forEach((fn) => fn())
      focusFirst(content)
    }

    this.listen(trigger, 'click', () => (closeOpen ? close(true) : open()))
    this.onCleanup(() => close(false))
  }
}

/**
 * <hm-tooltip side="top" delay="0"> wraps hm_tooltip. The first element in
 * it (or the first focusable element inside that) is the trigger; it gets
 * `aria-describedby` pointing at the tooltip. Shows on hover after `delay`
 * ms and immediately on focus; hides on mouse leave (unless the trigger has
 * focus), blur and Escape.
 */
class HmTooltip extends HmElement {
  setup() {
    const positioner = this.querySelector('.hm-tooltip-positioner')
    const content = this.querySelector('.hm-tooltip-content')
    const first = positioner && positioner.parentElement.firstElementChild
    if (!positioner || !content || !first || first === positioner) return
    const trigger = first.matches(FOCUSABLE)
      ? first
      : first.querySelector(FOCUSABLE) || first
    const side = this.getAttribute('side') || 'top'
    const delay = Number(this.getAttribute('delay')) || 0
    if (!content.id) content.id = nextId('hm-tooltip')

    // Keep the description on the trigger across LiveView patches.
    const describe = () => {
      const ids = (trigger.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter(Boolean)
      if (!ids.includes(content.id)) {
        trigger.setAttribute('aria-describedby', [...ids, content.id].join(' '))
      }
    }
    describe()
    const observer = new MutationObserver(describe)
    observer.observe(trigger, {
      attributes: true,
      attributeFilter: ['aria-describedby'],
    })
    this.onCleanup(() => observer.disconnect())

    let timer = null
    let stopPositioning = null
    const show = () => {
      clearTimeout(timer)
      if (stopPositioning) return
      positioner.hidden = false
      positioner.setAttribute('data-open', '')
      stopPositioning = autoPosition(trigger, positioner, side)
    }
    const hide = () => {
      clearTimeout(timer)
      if (!stopPositioning) return
      stopPositioning()
      stopPositioning = null
      positioner.hidden = true
      positioner.removeAttribute('data-open')
    }

    this.listen(trigger, 'pointerenter', () => {
      clearTimeout(timer)
      if (delay > 0) timer = setTimeout(show, delay)
      else show()
    })
    this.listen(trigger, 'pointerleave', () => {
      if (document.activeElement !== trigger) hide()
      else clearTimeout(timer)
    })
    this.listen(trigger, 'focus', show)
    this.listen(trigger, 'blur', hide)
    this.listen(this, 'keydown', (event) => {
      if (event.key === 'Escape' && stopPositioning) {
        event.stopPropagation()
        hide()
      }
    })
    this.onCleanup(hide)
  }
}

/**
 * <hm-toast duration="5000"> wraps hm_toast and dismisses it after
 * `duration` ms (0 keeps it open), pausing while it is hovered or focused or
 * the page is hidden. Dismissing clicks the toast's dismiss button when it
 * has a `phx-click` (so `on_dismiss` runs), and otherwise removes the toast.
 */
class HmToast extends HmElement {
  setup() {
    const duration = Number(this.getAttribute('duration'))
    if (!(duration > 0) || !Number.isFinite(duration)) return
    let remaining = duration
    let startedAt = 0
    let timer = null
    let hovered = false
    let focused = false

    const dismiss = () => {
      timer = null
      const button = this.querySelector('.hm-toast-dismiss')
      if (button && button.hasAttribute('phx-click')) button.click()
      else this.remove()
    }
    const update = () => {
      const paused = hovered || focused || document.visibilityState === 'hidden'
      if (paused && timer) {
        clearTimeout(timer)
        timer = null
        remaining -= Date.now() - startedAt
      } else if (!paused && !timer && remaining !== null) {
        startedAt = Date.now()
        timer = setTimeout(
          () => {
            remaining = null
            dismiss()
          },
          Math.max(0, remaining),
        )
      }
    }
    const outside = (event) =>
      !event.relatedTarget || !this.contains(event.relatedTarget)

    this.listen(this, 'mouseover', () => {
      hovered = true
      update()
    })
    this.listen(this, 'mouseout', (event) => {
      if (outside(event)) {
        hovered = false
        update()
      }
    })
    this.listen(this, 'focusin', () => {
      focused = true
      update()
    })
    this.listen(this, 'focusout', (event) => {
      if (outside(event)) {
        focused = false
        update()
      }
    })
    this.listen(document, 'visibilitychange', update)
    this.onCleanup(() => clearTimeout(timer))
    update()
  }
}

const elements = {
  'hm-overlay': HmOverlay,
  'hm-popover': HmPopover,
  'hm-tooltip': HmTooltip,
  'hm-toast': HmToast,
}

// Importing twice (e.g. a bundle and a <script> tag) is harmless.
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) customElements.define(name, element)
}
