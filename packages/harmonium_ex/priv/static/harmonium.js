// Harmonium browser behavior for the harmonium_ex Phoenix components.
//
// Dependency-free ES module, no build step. Import it once from your app's
// JavaScript (or load it with <script type="module">). It defines custom
// elements that the hm_* components render as `display: contents` wrappers,
// so the behavior attaches in controller-rendered pages and LiveView alike,
// including markup LiveView patches in later:
//
//   <hm-overlay>  hm_dialog, hm_drawer: focus trap and return, Escape and
//                 backdrop press, scroll lock, labelling by the dialog header
//   <hm-popover>  hm_popover: toggle, Escape / outside click, positioning
//   <hm-tooltip>  hm_tooltip: hover / focus, Escape, positioning
//   <hm-toast>    hm_toast: auto-dismiss after `duration`, paused on hover/focus
//   <hm-menu>     hm_menu: menu button pattern, arrow keys, typeahead, positioning
//   <hm-app-shell> hm_app_shell: the sidebar drawer below 768px (focus trap,
//                 Escape / backdrop / item click close, scroll lock)
//
// The positioning functions are exported for the tests; nothing here is public
// API but the elements.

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
function tabbables(container) {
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
function trapTab(container, event) {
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
function focusFirst(container) {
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
function rememberFocus(container) {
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
// Layers: what is open, newest last
// ---------------------------------------------------------------------------

const layers = []

/**
 * Adds an open popup or modal to the stack until the returned function is
 * called. Escape goes to the newest one only, wherever focus is: `onEscape`
 * returns false to let the key through.
 */
function addLayer(layer) {
  layers.push(layer)
  return () => {
    const index = layers.indexOf(layer)
    if (index !== -1) layers.splice(index, 1)
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing)
    return
  const top = layers.at(-1)
  if (!top || top.onEscape() === false) return
  event.preventDefault()
  event.stopPropagation()
})

/** Runs `focus` next tick if focus was left nowhere (after an outside press). */
function refocusIfLost(focus) {
  setTimeout(() => {
    const active = document.activeElement
    if (!active || active === document.body) focus()
  })
}

/**
 * Makes `panel` modal until the returned function is called: Tab stays in
 * it, focus that leaves `root` comes back (toasts excepted), page scroll is
 * locked, and `onDismiss` runs on Escape and on a press that starts and ends
 * on `backdrop`. Only the newest modal acts, so they can be stacked.
 */
function modal({panel, root = panel, backdrop, onDismiss}) {
  const layer = {modal: true, onEscape: onDismiss}
  const removeLayer = addLayer(layer)
  const isTop = () => layers.findLast((other) => other.modal) === layer
  let pressed = false
  const listeners = [
    [root, 'keydown', (event) => isTop() && trapTab(panel, event)],
    [
      document,
      'focusin',
      ({target}) => {
        if (isTop() && !root.contains(target) && !target.closest(TOASTS))
          focusFirst(panel)
      },
    ],
    // Capture, so a popup open in the panel is still in `layers`: the press
    // that closes the popup doesn't also close the modal.
    [
      document,
      'pointerdown',
      (event) => {
        pressed = event.target === backdrop && layers.at(-1) === layer
      },
      true,
    ],
    [
      document,
      'click',
      (event) => {
        if (pressed && event.target === backdrop) onDismiss()
        pressed = false
      },
    ],
  ]
  for (const [target, ...args] of listeners) target.addEventListener(...args)
  const unlockScroll = lockScroll()
  return () => {
    removeLayer()
    for (const [target, ...args] of listeners)
      target.removeEventListener(...args)
    unlockScroll()
  }
}

/** Shows or hides a positioner and, when given, its trigger's open state. */
function setOpen(open, positioner, trigger) {
  positioner.hidden = !open
  positioner.toggleAttribute('data-open', open)
  if (!trigger) return
  trigger.setAttribute('aria-expanded', String(open))
  trigger.toggleAttribute('data-popup-open', open)
}

/**
 * A popup that `trigger` opens inside `root`: positioned on `side`, closed by
 * Escape, an outside press or focus leaving. `onToggle(open)` runs after it
 * opens and closes.
 */
function popup({root, trigger, positioner, side, onToggle = () => {}}) {
  let cleanups = null
  const close = (returnFocus) => {
    if (!cleanups) return
    for (const cleanup of cleanups) cleanup()
    cleanups = null
    setOpen(false, positioner, trigger)
    onToggle(false)
    if (returnFocus) trigger.focus()
  }
  const onPointerdown = (event) => {
    if (root.contains(event.target)) return
    close()
    refocusIfLost(() => trigger.focus({preventScroll: true}))
  }
  const onFocusout = (event) => {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) close()
  }
  const open = () => {
    if (cleanups) return
    setOpen(true, positioner, trigger)
    document.addEventListener('pointerdown', onPointerdown, true)
    root.addEventListener('focusout', onFocusout)
    cleanups = [
      autoPosition(trigger, positioner, side),
      addLayer({onEscape: () => close(true)}),
      () => document.removeEventListener('pointerdown', onPointerdown, true),
      () => root.removeEventListener('focusout', onFocusout),
    ]
    onToggle(true)
  }
  return {open, close, isOpen: () => cleanups !== null}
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
 * keeps it there on scroll, resize and when either changes size. Sets `data-side` on the positioner and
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
  const sizes =
    typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
  sizes?.observe(anchor)
  sizes?.observe(positioner)
  return () => {
    sizes?.disconnect()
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
function lockScroll() {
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
 * Base class. `parts()` returns the elements the behavior attaches to and
 * `setup(...parts)` attaches it, once they are all in the document. A
 * LiveView patch can replace any of them and keep this wrapper, so when
 * `parts()` changes, the cleanups run and `setup()` runs again. Cleanups also
 * run once the element has really left the document (not when it is moved).
 */
class HmElement extends HTMLElement {
  connectedCallback() {
    if (this._watcher) return
    this._cleanups = []
    this._parts = []
    this._watcher = new MutationObserver(() => this._sync())
    this._watcher.observe(this, {childList: true, subtree: true})
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._sync(), {
        once: true,
      })
    } else {
      this._sync()
    }
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || !this._watcher) return
      this._watcher.disconnect()
      this._watcher = null
      this._stop()
    })
  }

  _sync() {
    if (!this._watcher || !this.isConnected) return
    const parts = this.parts()
    if (
      parts.length === this._parts.length &&
      parts.every((part, index) => part === this._parts[index])
    )
      return
    this._stop()
    this._parts = parts
    if (parts.every(Boolean)) this.setup(...parts)
  }

  _stop() {
    for (const cleanup of this._cleanups.splice(0).reverse()) cleanup()
    this._parts = []
  }

  onCleanup(fn) {
    this._cleanups.push(fn)
  }

  listen(target, type, handler, options) {
    target.addEventListener(type, handler, options)
    this.onCleanup(() => target.removeEventListener(type, handler, options))
  }

  observe(target, callback, options) {
    const observer = new MutationObserver(callback)
    observer.observe(target, options)
    this.onCleanup(() => observer.disconnect())
  }

  parts() {
    return [this]
  }

  setup() {}
}

/**
 * <hm-overlay> wraps a modal dialog or drawer that the server renders while
 * it is open. It manages focus and scroll, and runs `on_close` on Escape or a
 * press on the backdrop by clicking the hidden `[data-hm-close]` button,
 * whose `phx-click` it is. LiveView's own `phx-window-keydown` and
 * `phx-click-away` would run it for every open dialog, not just the top one.
 */
class HmOverlay extends HmElement {
  parts() {
    return [
      this.querySelector('.hm-dialog, .hm-drawer') ||
        this.querySelector('[role="dialog"]'),
    ]
  }

  setup(panel) {
    this.onCleanup(rememberFocus(this))
    this.onCleanup(
      modal({
        panel,
        root: this,
        backdrop: panel.parentElement,
        onDismiss: () => {
          const button = this.querySelector(':scope > [data-hm-close]')
          button?.click()
          return Boolean(button)
        },
      }),
    )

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
    this.observe(panel, label, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['id', 'aria-labelledby', 'aria-label'],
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
  parts() {
    return ['trigger', 'positioner', 'content'].map((part) =>
      this.querySelector(`.hm-popover-${part}`),
    )
  }

  setup(trigger, positioner, content) {
    const {open, close, isOpen} = popup({
      root: this,
      trigger,
      positioner,
      side: this.getAttribute('side') || 'bottom',
      onToggle: (opened) => opened && focusFirst(content),
    })
    this.listen(trigger, 'click', () => (isOpen() ? close(true) : open()))
    this.onCleanup(close)
  }
}

/** How long a tooltip stays after the pointer leaves, to let it move onto it. */
const TOOLTIP_GRACE_MS = 150

/**
 * <hm-tooltip side="top" delay="0"> wraps hm_tooltip. The first element in
 * it (or the first focusable element inside that) is the trigger; it gets
 * `aria-describedby` pointing at the tooltip. Shows on hover after `delay`
 * ms and immediately on keyboard focus; hides on Escape, blur, and when the
 * pointer leaves both the trigger and the tooltip.
 */
class HmTooltip extends HmElement {
  parts() {
    const positioner = this.querySelector('.hm-tooltip-positioner')
    const first = positioner?.parentElement.firstElementChild
    const trigger =
      !first || first === positioner || first.matches(FOCUSABLE)
        ? first
        : first.querySelector(FOCUSABLE) || first
    return [
      trigger === positioner ? null : trigger,
      positioner,
      this.querySelector('.hm-tooltip-content'),
    ]
  }

  setup(trigger, positioner, content) {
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
    this.observe(trigger, describe, {
      attributes: true,
      attributeFilter: ['aria-describedby'],
    })

    let timer = null
    let cleanups = null
    const show = () => {
      clearTimeout(timer)
      if (cleanups) return
      setOpen(true, positioner)
      cleanups = [
        autoPosition(trigger, positioner, side),
        addLayer({onEscape: hide}),
      ]
    }
    const hide = () => {
      clearTimeout(timer)
      if (!cleanups) return
      for (const cleanup of cleanups) cleanup()
      cleanups = null
      setOpen(false, positioner)
    }
    const leave = () => {
      clearTimeout(timer)
      if (!trigger.matches(':focus-visible'))
        timer = setTimeout(hide, TOOLTIP_GRACE_MS)
    }

    this.listen(trigger, 'pointerenter', () => {
      clearTimeout(timer)
      if (delay > 0) timer = setTimeout(show, delay)
      else show()
    })
    this.listen(trigger, 'pointerleave', leave)
    this.listen(positioner, 'pointerenter', () => clearTimeout(timer))
    this.listen(positioner, 'pointerleave', leave)
    this.listen(trigger, 'focus', () => {
      if (trigger.matches(':focus-visible')) show()
    })
    this.listen(trigger, 'blur', hide)
    this.onCleanup(hide)
  }
}

const TOASTS = '.hm-toast-container'
// What had focus before it moved into the toasts.
let beforeToasts = null

// F6 moves focus to the toasts, as in React (Base UI).
document.addEventListener('keydown', (event) => {
  if (event.key !== 'F6' || event.defaultPrevented) return
  const container = document.querySelector('hm-toast')?.closest(TOASTS)
  if (!container || container.contains(document.activeElement)) return
  event.preventDefault()
  beforeToasts = document.activeElement
  container.focus()
})

/**
 * <hm-toast duration="5000"> wraps hm_toast and dismisses it after
 * `duration` ms (0 keeps it open), pausing while it is hovered or focused or
 * the page is hidden. LiveView can reuse the element for another toast, so a
 * new message or duration starts the time again. Dismissing clicks the
 * toast's dismiss button when it has a `phx-click` (so `on_dismiss` runs),
 * and otherwise removes the toast. When a focused toast goes, focus moves to
 * the next one, or back to where it was.
 */
class HmToast extends HmElement {
  setup() {
    let remaining = 0
    let startedAt = 0
    let timer = null
    let hovered = false
    let focused = false

    const dismiss = () => {
      timer = null
      remaining = 0
      const button = this.querySelector('.hm-toast-dismiss')
      if (!button?.hasAttribute('phx-click')) return this.remove()
      // LiveView runs the page's phx-click-away bindings on any click whose
      // target is visible, and a timeout isn't the user clicking away.
      const {display} = button.style
      button.style.display = 'none'
      button.click()
      button.style.display = display
    }
    const update = () => {
      const paused = hovered || focused || document.visibilityState === 'hidden'
      if (paused && timer) {
        clearTimeout(timer)
        timer = null
        remaining = Math.max(1, remaining - (Date.now() - startedAt))
      } else if (!paused && !timer && remaining > 0) {
        startedAt = Date.now()
        timer = setTimeout(dismiss, remaining)
      }
    }
    const restart = () => {
      clearTimeout(timer)
      timer = null
      const duration = Number(this.getAttribute('duration'))
      remaining = duration > 0 && Number.isFinite(duration) ? duration : 0
      update()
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
    this.listen(this, 'focusin', ({relatedTarget}) => {
      focused = true
      if (relatedTarget && !relatedTarget.closest(TOASTS))
        beforeToasts = relatedTarget
      update()
    })
    this.listen(this, 'focusout', (event) => {
      // Focus is also lost, with no relatedTarget, when the toast is removed.
      if (outside(event)) {
        focused = !this.isConnected
        update()
      }
    })
    this.listen(document, 'visibilitychange', update)
    this.observe(this, restart, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['duration'],
    })
    this.onCleanup(() => {
      clearTimeout(timer)
      const active = document.activeElement
      if (!focused || (active && active !== document.body)) return
      const next =
        document.querySelector(`${TOASTS} .hm-toast-dismiss`) || beforeToasts
      if (next?.isConnected) next.focus({preventScroll: true})
    })
    restart()
  }
}

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

const MENU_ITEM = '[role="menuitem"]'
const TYPEAHEAD_RESET_MS = 500

/**
 * <hm-menu side="bottom"> wraps hm_menu. With a trigger (a button with
 * `aria-haspopup="menu"`) it is a dropdown, following the WAI-ARIA menu
 * button pattern; without one it is an inline menu with one tab stop. Both
 * move between enabled items with the arrow keys (wrapping), Home and End
 * and typeahead, and choose one with Enter or Space by clicking it, so its
 * `phx-click` or link runs.
 */
class HmMenu extends HmElement {
  setup() {
    const menu = this.querySelector('[role="menu"]')
    if (!menu) return
    const trigger = this.querySelector(':scope > [aria-haspopup="menu"]')
    const positioner = this.querySelector(':scope > .hm-menu-positioner')
    const dropdown = Boolean(trigger && positioner)
    const side = this.getAttribute('side') || 'bottom'
    let active = null
    let closeOpen = null

    const items = () =>
      Array.from(menu.querySelectorAll(MENU_ITEM)).filter(
        (item) => item.closest('[role="menu"]') === menu,
      )
    const enabled = () =>
      items().filter(
        (item) => !item.matches(':disabled, [aria-disabled="true"]'),
      )

    // One item is in the tab order (roving tabindex): the active one, or in
    // an inline menu the first enabled one. A dropdown also marks it
    // data-highlighted, as Base UI does.
    const sync = () => {
      const list = enabled()
      if (active && !list.includes(active)) active = null
      const current = active || (dropdown ? null : list[0])
      for (const item of items()) {
        const tabIndex = item === current ? 0 : -1
        if (item.tabIndex !== tabIndex || !item.hasAttribute('tabindex'))
          item.tabIndex = tabIndex
        if (dropdown) item.toggleAttribute('data-highlighted', item === active)
      }
    }
    const highlight = (item) => {
      active = item || null
      sync()
      if (active) active.focus()
    }

    let typed = ''
    let typedTimer = null
    const typeahead = (char) => {
      clearTimeout(typedTimer)
      typedTimer = setTimeout(() => (typed = ''), TYPEAHEAD_RESET_MS)
      typed += char.toLowerCase()
      const list = enabled()
      const index = list.indexOf(active)
      // Repeating one letter cycles through the items starting with it;
      // a longer string matches from the current item on.
      const same = [...typed].every((c) => c === typed[0])
      const search = same ? typed[0] : typed
      const start = same ? index + 1 : Math.max(index, 0)
      const ordered = [...list.slice(start), ...list.slice(0, start)]
      return ordered.find((item) =>
        item.textContent.trim().toLowerCase().startsWith(search),
      )
    }
    this.onCleanup(() => clearTimeout(typedTimer))

    const close = (returnFocus) => {
      if (!closeOpen) return
      closeOpen()
      closeOpen = null
      positioner.hidden = true
      positioner.removeAttribute('data-open')
      menu.removeAttribute('data-open')
      trigger.setAttribute('aria-expanded', 'false')
      trigger.removeAttribute('data-popup-open')
      active = null
      sync()
      if (returnFocus) trigger.focus()
    }

    // `focus` is 'first', 'last' or null (the menu itself, after a pointer
    // click, so no item looks chosen).
    const open = (focus) => {
      if (closeOpen) {
        if (focus) highlight(focus === 'last' ? enabled().at(-1) : enabled()[0])
        return
      }
      positioner.hidden = false
      positioner.setAttribute('data-open', '')
      menu.setAttribute('data-open', '')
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
            const focused = document.activeElement
            if (!focused || focused === document.body)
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
      const list = enabled()
      if (focus === 'first' && list.length) highlight(list[0])
      else if (focus === 'last' && list.length) highlight(list.at(-1))
      else {
        highlight(null)
        menu.focus()
      }
    }

    this.listen(menu, 'keydown', (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return
      const list = enabled()
      const item = event.target.closest(MENU_ITEM)
      const index = list.indexOf(item)
      let next
      switch (event.key) {
        case 'ArrowDown':
          next = list[(index + 1) % list.length]
          break
        case 'ArrowUp':
          next = list[(index - 1 + list.length) % list.length]
          break
        case 'Home':
        case 'PageUp':
          next = list[0]
          break
        case 'End':
        case 'PageDown':
          next = list.at(-1)
          break
        case 'Tab':
          // Let focus move on, then close behind it.
          if (dropdown && closeOpen) setTimeout(() => close(false))
          return
        case 'Enter':
        case ' ':
          if (event.key === ' ' && typed) {
            next = typeahead(' ')
            break
          }
          if (item && list.includes(item)) {
            event.preventDefault()
            item.click()
          }
          return
        default:
          if (event.key.length === 1 && /\S/.test(event.key))
            next = typeahead(event.key)
      }
      if (!next) return
      event.preventDefault()
      highlight(next)
    })

    this.listen(menu, 'focusin', (event) => {
      const item = event.target.closest(MENU_ITEM)
      if (item && item !== active && enabled().includes(item)) {
        active = item
        sync()
      }
    })

    // Re-sync when LiveView adds, removes or disables items.
    const observer = new MutationObserver(sync)
    observer.observe(menu, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled'],
    })
    this.onCleanup(() => observer.disconnect())
    sync()

    if (!dropdown) return

    this.listen(trigger, 'keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        open(event.key === 'ArrowUp' ? 'last' : 'first')
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (closeOpen) close(true)
        else open('first')
      }
    })
    // Pointer clicks (detail > 0) open on the menu; keyboard and assistive
    // tech clicks (detail 0) open on the first item.
    this.listen(trigger, 'click', (event) => {
      if (closeOpen) close(true)
      else open(event.detail === 0 ? 'first' : null)
    })

    // Choosing an item closes the menu, after its own click handlers.
    this.listen(menu, 'click', (event) => {
      const item = event.target.closest(MENU_ITEM)
      if (item && enabled().includes(item)) close(true)
    })

    // Highlight follows the pointer, as in Base UI.
    this.listen(menu, 'pointermove', (event) => {
      const item = event.target.closest(MENU_ITEM)
      if (item && item !== active && enabled().includes(item)) highlight(item)
    })
    this.listen(menu, 'pointerleave', () => {
      if (!closeOpen || !active) return
      highlight(null)
      menu.focus({preventScroll: true})
    })
    this.onCleanup(() => close(false))
  }
}

// ---------------------------------------------------------------------------
// App shell
// ---------------------------------------------------------------------------

/** Below the md breakpoint; matches the `767.98px` media query in the CSS. */
export const MOBILE_QUERY = '(max-width: 767.98px)'

/** Calls `done` once `el`'s running CSS transitions and animations end. */
function afterAnimations(el, done) {
  const animations =
    typeof el.getAnimations === 'function' ? el.getAnimations() : []
  if (animations.length === 0) return done()
  Promise.all(animations.map((animation) => animation.finished)).then(
    done,
    done,
  )
}

/**
 * <hm-app-shell> wraps hm_app_shell. Below 768px its
 * `.hm-app-shell-menu-button`s open `.hm-app-shell-sidebar` as a modal
 * drawer (as React's AppShell does): `data-open` on the sidebar and its
 * `.hm-app-shell-backdrop`, `role="dialog"`, focus trap, scroll lock, full
 * labels in a collapsed `.hm-sidebar`. Escape, a press outside, choosing a
 * `.hm-sidebar-item` or the screen growing past 768px close it, returning
 * focus to the menu button.
 */
class HmAppShell extends HmElement {
  setup() {
    const root = this.querySelector('.hm-app-shell')
    if (!root) return
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(MOBILE_QUERY)
        : null
    const mine = (el) => el.closest('hm-app-shell') === this
    const find = (selector) =>
      Array.from(this.querySelectorAll(selector)).find(mine) || null
    const buttons = () =>
      Array.from(this.querySelectorAll('.hm-app-shell-menu-button')).filter(
        mine,
      )
    let closeOpen = null
    let transition = 0

    const setButtons = (expanded) => {
      for (const button of buttons()) {
        button.setAttribute('aria-expanded', String(expanded))
        button.toggleAttribute('data-popup-open', expanded)
      }
    }

    const close = (returnFocus) => {
      if (!closeOpen) return
      const sidebar = find('.hm-app-shell-sidebar')
      closeOpen()
      closeOpen = null
      setButtons(false)
      root.removeAttribute('data-sidebar-open')
      const token = ++transition
      for (const el of [sidebar, find('.hm-app-shell-backdrop')]) {
        if (!el) continue
        el.removeAttribute('data-starting-style')
        el.setAttribute('data-ending-style', '')
        el.removeAttribute('data-open')
        afterAnimations(el, () => {
          if (token === transition) el.removeAttribute('data-ending-style')
        })
      }
      if (!returnFocus || !sidebar) return
      const focused = document.activeElement
      if (!focused || focused === document.body || sidebar.contains(focused)) {
        const button = buttons().find(
          (el) =>
            typeof el.checkVisibility !== 'function' || el.checkVisibility(),
        )
        if (button) button.focus({preventScroll: true})
      }
    }

    const open = () => {
      const sidebar = find('.hm-app-shell-sidebar')
      if (closeOpen || !sidebar || !media || !media.matches) return
      const backdrop = find('.hm-app-shell-backdrop')
      const token = ++transition
      const cleanups = []

      // Slide in from data-starting-style (forcing a style flush between).
      for (const el of [backdrop, sidebar]) {
        if (!el) continue
        el.removeAttribute('data-ending-style')
        el.setAttribute('data-starting-style', '')
        el.setAttribute('data-open', '')
      }
      void sidebar.offsetWidth
      for (const el of [backdrop, sidebar]) {
        if (el && token === transition)
          el.removeAttribute('data-starting-style')
      }

      // A modal dialog named "Navigation" unless the page names it.
      const named =
        sidebar.hasAttribute('aria-label') ||
        sidebar.hasAttribute('aria-labelledby')
      sidebar.setAttribute('role', 'dialog')
      sidebar.setAttribute('aria-modal', 'true')
      if (!named) sidebar.setAttribute('aria-label', 'Navigation')
      cleanups.push(() => {
        sidebar.removeAttribute('role')
        sidebar.removeAttribute('aria-modal')
        if (!named) sidebar.removeAttribute('aria-label')
      })

      // An icon rail makes no sense in the drawer: show the labels, also
      // after LiveView patches put data-collapsed back.
      const collapsed = new Set()
      const expand = () => {
        for (const nav of sidebar.querySelectorAll(
          '.hm-sidebar[data-collapsed]',
        )) {
          collapsed.add(nav)
          nav.removeAttribute('data-collapsed')
        }
      }
      expand()
      const observer = new MutationObserver(expand)
      observer.observe(sidebar, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-collapsed'],
      })
      cleanups.push(() => {
        observer.disconnect()
        for (const nav of collapsed) nav.setAttribute('data-collapsed', '')
      })

      cleanups.push(lockScroll())
      cleanups.push(
        dismissable(sidebar, (reason) => {
          if (reason === 'escape') return close(true)
          close(false)
          setTimeout(() => {
            const focused = document.activeElement
            if (!focused || focused === document.body) {
              const button = buttons()[0]
              if (button) button.focus({preventScroll: true})
            }
          })
        }),
      )
      const onKeydown = (event) => trapTab(sidebar, event)
      const onFocusin = (event) => {
        if (!sidebar.contains(event.target)) focusFirst(sidebar)
      }
      // Choosing an item closes the drawer, after the item's own handlers
      // (LiveView's link handling runs on window, later still).
      const onClick = (event) => {
        const item = event.target.closest('.hm-sidebar-item')
        if (
          item &&
          !event.defaultPrevented &&
          !item.matches(':disabled, [aria-disabled="true"]')
        )
          close(true)
      }
      sidebar.addEventListener('keydown', onKeydown)
      sidebar.addEventListener('click', onClick)
      document.addEventListener('focusin', onFocusin)
      cleanups.push(() => {
        sidebar.removeEventListener('keydown', onKeydown)
        sidebar.removeEventListener('click', onClick)
        document.removeEventListener('focusin', onFocusin)
      })

      closeOpen = () => cleanups.reverse().forEach((fn) => fn())
      root.setAttribute('data-sidebar-open', '')
      setButtons(true)
      focusFirst(sidebar)
    }

    this.listen(this, 'click', (event) => {
      const button = event.target.closest('.hm-app-shell-menu-button')
      if (!button || !mine(button)) return
      if (closeOpen) close(true)
      else open()
    })
    // Close when the screen grows past md, so it isn't open the next time
    // it shrinks.
    if (media) {
      this.listen(media, 'change', () => {
        if (!media.matches) close(false)
      })
    }
    this.onCleanup(() => close(false))
  }
}

// Collapsed sidebar: items show only their icons, so give each a tooltip
// (title) from its label, as React's Sidebar does. Titles the page set itself
// are left alone; re-applied after LiveView patches strip them.
const OWN_TITLE = 'data-hm-title'

class HmSidebar extends HmElement {
  setup() {
    const sync = () => {
      const nav = this.querySelector('.hm-sidebar')
      if (!nav) return
      const collapsed = nav.hasAttribute('data-collapsed')
      for (const item of nav.querySelectorAll('.hm-sidebar-item')) {
        const own = item.hasAttribute(OWN_TITLE)
        if (item.hasAttribute('title') && !own) continue
        const text = item
          .querySelector('.hm-sidebar-item-label')
          ?.textContent.trim()
        if (collapsed && text) {
          if (item.getAttribute('title') !== text)
            item.setAttribute('title', text)
          if (!own) item.setAttribute(OWN_TITLE, '')
        } else if (own) {
          item.removeAttribute('title')
          item.removeAttribute(OWN_TITLE)
        }
      }
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['data-collapsed', 'title'],
    })
    this.onCleanup(() => observer.disconnect())
  }
}

const elements = {
  'hm-overlay': HmOverlay,
  'hm-popover': HmPopover,
  'hm-tooltip': HmTooltip,
  'hm-toast': HmToast,
  'hm-menu': HmMenu,
  'hm-app-shell': HmAppShell,
  'hm-sidebar': HmSidebar,
}

// Importing twice (e.g. a bundle and a <script> tag) is harmless.
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) customElements.define(name, element)
}
