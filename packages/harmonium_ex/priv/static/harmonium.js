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
//   <hm-combobox>, <hm-multi-select>  hm_combobox, hm_multi_select: server
//                 search through LiveView, combobox keyboard pattern, tags
//   <hm-app-shell> hm_app_shell: the sidebar drawer below 768px (focus trap,
//                 Escape / backdrop / item click close, scroll lock)
//   <hm-sidebar>  hm_sidebar: names a collapsed sidebar's items on hover
//   <hm-scroll-region> hm_table: its scroll container is a keyboard-focusable
//                 (and, when named, region) stop only while it overflows
//   <hm-tabs>     hm_tabs: arrow keys, Home and End move between the tabs
//   <hm-file-upload> hm_file_upload: the drop zone is a button that opens the
//                 file picker; drag highlight; announces the chosen files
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

/**
 * Whether a key press belongs to an input method (e.g. Enter accepting
 * Japanese text). Safari ends the composition first, but keeps keyCode 229.
 */
const isComposing = (event) => event.isComposing || event.keyCode === 229

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event))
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
 * A popup that `trigger` opens inside `root`: positioned on `side` of
 * `anchor`, closed by Escape, an outside press or focus leaving.
 * `onToggle(open)` runs after it opens and closes. `isField` marks a trigger
 * you type in: the popup takes its width, and an outside press leaves it.
 */
function popup({
  root,
  trigger,
  anchor = trigger,
  positioner,
  side,
  isField = false,
  onToggle = () => {},
}) {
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
    if (!isField) refocusIfLost(() => trigger.focus({preventScroll: true}))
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
      autoPosition(anchor, positioner, side, {matchWidth: isField}),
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

/** Runs `callback` when one of `elements` changes size, until stopped. */
function onResize(callback, ...elements) {
  if (typeof ResizeObserver === 'undefined') return () => {}
  const observer = new ResizeObserver(callback)
  for (const element of elements) observer.observe(element)
  return () => observer.disconnect()
}

/**
 * Positions `positioner` (position: fixed) next to `anchor` on `side` and
 * keeps it there on scroll, resize and when either changes size. Sets
 * `data-side` on the positioner and its first child to the side actually
 * used. With `{matchWidth: true}` it also sets `--anchor-width` to the
 * anchor's width, as Base UI does. Returns a cleanup function.
 */
export function autoPosition(anchor, positioner, side, {matchWidth} = {}) {
  const content = positioner.firstElementChild
  const update = () => {
    const style = positioner.style
    style.position = 'fixed'
    style.left = '0px'
    style.top = '0px'
    if (matchWidth)
      style.setProperty(
        '--anchor-width',
        `${anchor.getBoundingClientRect().width}px`,
      )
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
  const stopResize = onResize(update, anchor, positioner)
  return () => {
    stopResize()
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

/** Sets the attributes that differ, so an observer can call it safely. */
function setAttributes(el, attributes) {
  for (const [name, value] of Object.entries(attributes))
    if (el.getAttribute(name) !== value) el.setAttribute(name, value)
}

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
  parts() {
    const menu = this.querySelector('[role="menu"]')
    const trigger = this.querySelector(':scope > [aria-haspopup="menu"]')
    if (!trigger) return [menu]
    return [menu, trigger, this.querySelector(':scope > .hm-menu-positioner')]
  }

  setup(menu, trigger, positioner) {
    const dropdown = Boolean(trigger)
    let active = null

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

    const {close, isOpen, ...menuPopup} = dropdown
      ? popup({
          root: this,
          trigger,
          positioner,
          side: this.getAttribute('side') || 'bottom',
          onToggle: (opened) => {
            menu.toggleAttribute('data-open', opened)
            if (opened) return
            active = null
            sync()
          },
        })
      : {isOpen: () => false}

    // `focus` is 'first', 'last' or null (the menu itself, after a pointer
    // click, so no item looks chosen).
    const open = (focus) => {
      const wasOpen = isOpen()
      menuPopup.open()
      const item = focus === 'last' ? enabled().at(-1) : enabled()[0]
      if (focus && item) highlight(item)
      else if (!wasOpen) {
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
          if (isOpen()) setTimeout(close)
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
    this.observe(menu, sync, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled'],
    })
    sync()

    if (!dropdown) return

    this.listen(trigger, 'keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        open(event.key === 'ArrowUp' ? 'last' : 'first')
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (isOpen()) close(true)
        else open('first')
      }
    })
    // Pointer clicks (detail > 0) open on the menu; keyboard and assistive
    // tech clicks (detail 0) open on the first item.
    this.listen(trigger, 'click', (event) => {
      if (isOpen()) close(true)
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
      if (!isOpen() || !active) return
      highlight(null)
      menu.focus({preventScroll: true})
    })
    this.onCleanup(close)
  }
}

// ---------------------------------------------------------------------------
// Combobox and multi select
// ---------------------------------------------------------------------------

const OPTION = '[role="option"]'
// LiveView marks an element it pushed an event from until the server replies.
const PHX_REF = 'data-phx-ref-src'

/**
 * <hm-combobox debounce="300"> wraps hm_combobox and <hm-multi-select> wraps
 * hm_multi_select: a text input (`role="combobox"`) whose results come from
 * the server. Typing clicks the hidden `[data-hm-search]` button (whose
 * `phx-click` is `on_search`) with the query as its value, after `debounce`
 * ms; the list opens once LiveView has replied. Follows the WAI-ARIA
 * combobox pattern as Base UI's Combobox does: the arrow keys move the
 * highlight (`aria-activedescendant`, `data-highlighted`), Enter or a click
 * chooses, Escape closes and then clears the typed text (never the
 * selection), Tab closes; a multi select's tags are reached with the arrow
 * keys. The chosen value goes into the `[data-hm-value]` input(s), which
 * fire `input` and `change` so the form's `phx-change` runs; the text
 * input's own events are stopped, so typing doesn't.
 */
class HmCombobox extends HmElement {
  parts() {
    const root = this.firstElementChild
    return [
      root,
      ...[
        '[role="combobox"]',
        '[role="presentation"]',
        '[role="listbox"]',
        '[data-hm-search]',
      ].map((selector) => root?.querySelector(selector)),
    ]
  }

  setup(root, input, positioner, list, button) {
    const multiple = this.localName === 'hm-multi-select'
    const control = multiple ? input.parentElement : input
    const status = positioner.querySelector('[role="status"]')
    const announcer = root.querySelector(':scope > [role="status"]')
    const delay = Number(this.getAttribute('debounce'))
    const debounce = Number.isFinite(delay) && delay >= 0 ? delay : 300
    let highlighted = null

    // Name the list after the input, unless the page named it.
    if (!list.hasAttribute('aria-labelledby')) {
      const name =
        input.getAttribute('aria-label') ||
        (input.labels && input.labels[0]?.textContent.trim())
      if (name && list.getAttribute('aria-label') !== name)
        list.setAttribute('aria-label', name)
    }
    let timer = null
    let pending = false
    let queued = false
    let sent = null

    const valueInput = () => root.querySelector(':scope > [data-hm-value]')
    const tags = () =>
      Array.from(control.querySelectorAll(':scope > .hm-multi-select-tag'))
    const chosen = () =>
      multiple
        ? tags().map((tag) => tag.dataset.value)
        : [valueInput()?.value].filter(Boolean)
    const options = () =>
      Array.from(list.querySelectorAll(OPTION)).filter((el) => !el.hidden)
    const message = (name, label) =>
      (root.dataset[name] || '%{label}').replace('%{label}', () => label)
    const announce = (text) => {
      if (announcer) announcer.textContent = text
    }
    const notify = (el) => {
      if (!el) return
      el.dispatchEvent(new Event('input', {bubbles: true}))
      el.dispatchEvent(new Event('change', {bubbles: true}))
    }

    // Re-applies the highlight (by value, so it survives LiveView reusing
    // option elements for new results), hides chosen options in a multi
    // select and keeps the placeholder in step with the tags.
    const sync = () => {
      const values = chosen()
      for (const option of list.querySelectorAll(OPTION)) {
        if (multiple) {
          const hide = values.includes(option.dataset.value)
          if (option.hidden !== hide) option.hidden = hide
        }
      }
      const current = options().find(
        (option) => option.dataset.value === highlighted,
      )
      if (!current) highlighted = null
      for (const option of list.querySelectorAll(OPTION)) {
        const on = option === current
        if (option.hasAttribute('data-highlighted') !== on)
          option.toggleAttribute('data-highlighted', on)
      }
      if (current && isOpen()) {
        if (input.getAttribute('aria-activedescendant') !== current.id)
          input.setAttribute('aria-activedescendant', current.id)
      } else if (input.hasAttribute('aria-activedescendant')) {
        input.removeAttribute('aria-activedescendant')
      }
      if (multiple) {
        // A toolbar while it has tags, as Base UI's Chips, so screen readers
        // stay in focus mode for the arrow keys.
        if (values.length && control.getAttribute('role') !== 'toolbar')
          control.setAttribute('role', 'toolbar')
        else if (!values.length && control.hasAttribute('role'))
          control.removeAttribute('role')
        const placeholder = values.length ? '' : input.dataset.placeholder
        if (placeholder != null && input.placeholder !== placeholder)
          input.placeholder = placeholder
      }
      return current
    }

    const highlight = (option, scroll) => {
      highlighted = option ? option.dataset.value : null
      const current = sync()
      if (scroll && current && typeof current.scrollIntoView === 'function')
        current.scrollIntoView({block: 'nearest'})
    }

    // Moves through the options; past either end the highlight goes back to
    // the input, as Base UI's loopFocus does.
    const move = (delta) => {
      const items = options()
      if (items.length === 0) return
      const index = items.findIndex((el) => el.dataset.value === highlighted)
      const next =
        index === -1 ? (delta > 0 ? 0 : items.length - 1) : index + delta
      highlight(items[next] || null, true)
    }

    // A live region inside the popup announces only changes made while it
    // is shown, so set its text again after opening (as Base UI does).
    const reannounce = () => {
      const text = status && status.textContent
      if (!text || !text.trim()) return
      status.textContent = ''
      setTimeout(() => {
        if (status.textContent === '') status.textContent = text
      })
    }

    // The text the input shows when nothing is typed: a combobox's chosen
    // label, or nothing in a multi select.
    const restingText = () => (multiple ? '' : input.defaultValue)

    // There is something to show: options, or the answer to what was typed.
    const canOpen = () =>
      options().length > 0 || (input.value === sent && sent.trim() !== '')

    const {open, isOpen, ...listPopup} = popup({
      root,
      trigger: input,
      anchor: control,
      positioner,
      side: 'bottom',
      isField: true,
      onToggle: (opened) => {
        if (!opened) {
          highlighted = null
          reset()
        }
        sync()
        if (opened) reannounce()
      },
    })

    // Forgets what was typed, so a reply on its way doesn't open the list.
    const reset = () => {
      clearTimeout(timer)
      timer = null
      queued = false
      sent = null
      if (input.value !== restingText()) input.value = restingText()
    }
    const close = () => {
      listPopup.close()
      reset()
    }

    const setValue = (value, label) => {
      const hidden = valueInput()
      if (hidden) {
        hidden.value = value
        hidden.setAttribute('value', value)
      }
      input.defaultValue = label
      input.value = label
      for (const option of list.querySelectorAll(OPTION)) {
        const on = value !== '' && option.dataset.value === value
        option.setAttribute('aria-selected', String(on))
        option.toggleAttribute('data-selected', on)
      }
      notify(hidden)
    }

    const addTag = (value, label) => {
      const sentinel = valueInput()
      const tag = document.createElement('span')
      tag.className = 'hm-multi-select-tag'
      tag.dataset.value = value
      tag.tabIndex = -1
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'hm-multi-select-tag-remove'
      remove.tabIndex = -1
      remove.setAttribute(
        'aria-label',
        `${root.dataset.removeLabel || 'Remove'} ${label}`,
      )
      remove.textContent = '\u00d7'
      tag.append(label, remove)
      let hidden = null
      if (sentinel) {
        hidden = sentinel.cloneNode(false)
        hidden.value = value
        hidden.setAttribute('value', value)
        tag.append(hidden)
      }
      input.before(tag)
      notify(hidden)
    }

    const tagLabel = (tag) =>
      Array.from(tag.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join('')
        .trim()

    const removeTag = (tag) => {
      const label = tagLabel(tag)
      tag.remove()
      notify(valueInput())
      sync()
      announce(message('removedText', label))
    }

    const choose = (option) => {
      const value = option.dataset.value
      const label = option.textContent.trim()
      if (multiple) {
        if (!chosen().includes(value)) addTag(value, label)
        highlighted = null
        reset()
        sync()
      } else {
        setValue(value, label)
        close()
      }
      announce(message('selectedText', label))
    }

    // Searching. A click on a button LiveView is still waiting on is
    // dropped, so a query typed meanwhile is sent once the reply arrives.
    const settle = () => {
      pending = false
      if (queued) return send()
      if (timer || input.value !== sent) return
      if (document.activeElement === input && input.value.trim() !== '') open()
    }
    const send = () => {
      timer = null
      if (button.hasAttribute(PHX_REF)) {
        queued = true
        return
      }
      queued = false
      pending = true
      sent = input.value
      button.value = sent
      button.click()
      if (!button.hasAttribute(PHX_REF)) settle()
    }
    const search = () => {
      clearTimeout(timer)
      timer = setTimeout(send, debounce)
    }
    this.observe(
      button,
      () => {
        if ((pending || queued) && !button.hasAttribute(PHX_REF)) settle()
      },
      {attributes: true, attributeFilter: [PHX_REF]},
    )
    this.onCleanup(() => clearTimeout(timer))

    // The text input only searches: keep its events from the form, so they
    // don't run its phx-change.
    for (const type of ['input', 'change']) {
      this.listen(root, type, (event) => {
        if (event.target === input) event.stopPropagation()
      })
    }

    this.listen(input, 'input', () => {
      highlighted = null
      sync()
      if (!multiple && input.value === '' && chosen().length) setValue('', '')
      search()
    })

    const previousKey = () =>
      getComputedStyle(control).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'

    this.listen(input, 'keydown', (event) => {
      if (input.disabled || isComposing(event)) return
      if (event.key === 'Tab') return close()
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowUp': {
          event.preventDefault()
          const delta = event.key === 'ArrowDown' ? 1 : -1
          if (isOpen()) return move(delta)
          if (!canOpen()) return
          open()
          const items = options()
          const selected = items.find(
            (el) => el.getAttribute('aria-selected') === 'true',
          )
          highlight(selected || (delta > 0 ? items[0] : items.at(-1)), true)
          return
        }
        case 'Enter': {
          const current = isOpen() && sync()
          if (!current) return
          event.preventDefault()
          choose(current)
          return
        }
        // The first Escape closes the list, as for any popup; then Escape
        // clears only the typed text, never the selection. With nothing to
        // do, it bubbles (e.g. to close an enclosing dialog).
        case 'Escape':
          if (isOpen() || input.value === restingText()) return
          event.preventDefault()
          event.stopPropagation()
          reset()
          return
        case 'ArrowLeft':
        case 'ArrowRight':
          if (
            event.key === previousKey() &&
            multiple &&
            tags().length &&
            input.selectionStart === 0 &&
            input.selectionEnd === 0
          ) {
            event.preventDefault()
            // Keep what was typed while the tags have focus.
            const typed = input.value
            close()
            input.value = typed
            tags().at(-1).focus()
          }
          return
        case 'Backspace':
          if (multiple && input.value === '' && tags().length) {
            event.preventDefault()
            removeTag(tags().at(-1))
          }
      }
    })

    this.listen(input, 'click', () => {
      if (canOpen()) open()
    })

    // Focus stays in the input while the pointer picks an option.
    this.listen(list, 'pointerdown', (event) => event.preventDefault())
    this.listen(list, 'click', (event) => {
      const option = event.target.closest(OPTION)
      if (option && !option.hidden) choose(option)
    })
    this.listen(list, 'pointermove', (event) => {
      const option = event.target.closest(OPTION)
      if (option && option.dataset.value !== highlighted) highlight(option)
    })

    // Drop unchosen text on leaving (not when only the window loses focus).
    this.listen(root, 'focusout', (event) => {
      if (
        !isOpen() &&
        !root.contains(event.relatedTarget) &&
        document.activeElement !== event.target
      )
        reset()
    })

    if (multiple) {
      this.listen(root, 'click', (event) => {
        const remove = event.target.closest('.hm-multi-select-tag-remove')
        if (!remove || remove.disabled || !control.contains(remove)) return
        removeTag(remove.closest('.hm-multi-select-tag'))
        input.focus()
      })
      // Tags are reached with the arrow keys from the input, as in Base UI,
      // so the field is one Tab stop.
      this.listen(control, 'keydown', (event) => {
        const tag = event.target.closest('.hm-multi-select-tag')
        if (!tag || input.disabled) return
        if (event.ctrlKey || event.metaKey || event.altKey) return
        const all = tags()
        const index = all.indexOf(tag)
        switch (event.key) {
          case 'ArrowLeft':
          case 'ArrowRight':
            event.preventDefault()
            if (event.key === previousKey()) all[Math.max(index - 1, 0)].focus()
            else if (index < all.length - 1) all[index + 1].focus()
            else input.focus()
            return
          case 'Backspace':
          case 'Delete': {
            event.preventDefault()
            removeTag(tag)
            const rest = tags()
            const next = rest[Math.min(index, rest.length - 1)]
            if (next) next.focus()
            else input.focus()
            return
          }
          case 'Enter':
          case ' ':
            event.preventDefault()
            input.focus()
            return
          case 'ArrowDown':
          case 'ArrowUp':
            event.preventDefault()
            input.focus()
            if (canOpen()) open()
            return
          default:
            // Typing goes to the input.
            if (event.key.length === 1) input.focus()
        }
      })
      // A press on the control's empty space focuses the input.
      this.listen(control, 'pointerdown', (event) => {
        if (event.target !== control || input.disabled) return
        event.preventDefault()
        input.focus()
      })
    }

    // New results, tags or status from the server.
    this.observe(root, sync, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-value'],
    })
    this.onCleanup(listPopup.close)
    sync()
  }
}

class HmMultiSelect extends HmCombobox {}

// ---------------------------------------------------------------------------
// App shell
// ---------------------------------------------------------------------------

/** Below the md breakpoint; matches the `767.98px` media query in the CSS. */
const MOBILE_QUERY = '(max-width: 767.98px)'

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
 * labels in a collapsed `.hm-sidebar`. Its close button, Escape, a backdrop
 * press, choosing a `.hm-sidebar-item` or the screen growing past 768px close
 * it, returning focus to the menu button.
 */
class HmAppShell extends HmElement {
  // The shell can be nested in a page that has another one.
  _own(selector) {
    return Array.from(this.querySelectorAll(selector)).filter(
      (el) => el.closest('hm-app-shell') === this,
    )
  }

  parts() {
    return ['', '-sidebar', '-backdrop'].map(
      (part) => this._own(`.hm-app-shell${part}`)[0],
    )
  }

  setup(root, sidebar, backdrop) {
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(MOBILE_QUERY)
        : null
    const buttons = () => this._own('.hm-app-shell-menu-button')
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
      closeOpen()
      closeOpen = null
      setButtons(false)
      root.removeAttribute('data-sidebar-open')
      const token = ++transition
      for (const el of [sidebar, backdrop]) {
        el.removeAttribute('data-starting-style')
        el.setAttribute('data-ending-style', '')
        el.removeAttribute('data-open')
        afterAnimations(el, () => {
          if (token === transition) el.removeAttribute('data-ending-style')
        })
      }
      const focused = document.activeElement
      if (
        returnFocus &&
        (!focused || focused === document.body || sidebar.contains(focused))
      ) {
        buttons()
          .find(
            (el) =>
              typeof el.checkVisibility !== 'function' || el.checkVisibility(),
          )
          ?.focus({preventScroll: true})
      }
    }

    const open = () => {
      if (closeOpen || !media?.matches) return
      transition++

      // Slide in from data-starting-style (forcing a style flush between).
      for (const el of [backdrop, sidebar]) {
        el.removeAttribute('data-ending-style')
        el.setAttribute('data-starting-style', '')
        el.setAttribute('data-open', '')
      }
      void sidebar.offsetWidth
      for (const el of [backdrop, sidebar])
        el.removeAttribute('data-starting-style')

      // A modal dialog named "Navigation" unless the page names it. It takes
      // focus itself, so a tap on its empty space doesn't lose focus.
      const dialog = {role: 'dialog', 'aria-modal': 'true', tabindex: '-1'}
      if (!sidebar.matches('[aria-label], [aria-labelledby]'))
        dialog['aria-label'] = 'Navigation'
      for (const name in dialog) sidebar.setAttribute(name, dialog[name])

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

      const endModal = modal({
        panel: sidebar,
        backdrop,
        onDismiss: () => close(true),
      })
      closeOpen = () => {
        endModal()
        observer.disconnect()
        for (const nav of collapsed) nav.setAttribute('data-collapsed', '')
        for (const name in dialog) sidebar.removeAttribute(name)
      }
      root.setAttribute('data-sidebar-open', '')
      setButtons(true)
      focusFirst(sidebar)
    }

    // The close button and choosing an item close the drawer, after their own
    // handlers (LiveView's link handling runs on window, later still).
    this.listen(sidebar, 'click', (event) => {
      const target = event.target.closest(
        '.hm-sidebar-item, .hm-app-shell-close-button',
      )
      if (
        target &&
        !event.defaultPrevented &&
        !target.matches(':disabled, [aria-disabled="true"]')
      )
        close(true)
    })
    this.listen(this, 'click', (event) => {
      const button = event.target.closest('.hm-app-shell-menu-button')
      if (!buttons().includes(button)) return
      if (closeOpen) close(true)
      else open()
    })
    // Close when the screen grows past md, so it isn't open the next time
    // it shrinks.
    if (media) {
      this.listen(media, 'change', () => {
        if (!media.matches) close()
      })
    }
    this.onCleanup(close)
  }
}

// Collapsed sidebar: items show only their icons, so give each a tooltip
// (title) from its label, as React's Sidebar does. Titles the page set itself
// are left alone; re-applied after LiveView patches strip them.
const OWN_TITLE = 'data-hm-title'

class HmSidebar extends HmElement {
  parts() {
    return [this.querySelector('.hm-sidebar')]
  }

  setup(nav) {
    const sync = () => {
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
    this.observe(nav, sync, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['data-collapsed', 'title'],
    })
  }
}

// The attributes that make a scroll container a focusable, named region.
const REGION_ATTRS = ['tabindex', 'role', 'aria-label', 'aria-labelledby']

/**
 * <hm-scroll-region> wraps a scroll container (hm_table's responsive wrapper)
 * that the server renders as a focusable region, so keyboard users can scroll
 * it without this script. As React's Table does, it keeps the container a
 * Tab stop (and a named region) only while it overflows, and drops those
 * attributes while everything fits. The component keeps them across LiveView
 * re-renders with `JS.ignore_attributes`.
 */
class HmScrollRegion extends HmElement {
  // The table, too: it can grow without its container resizing (more rows).
  parts() {
    const el = this.firstElementChild
    return [el, el?.firstElementChild]
  }

  setup(el, content) {
    // The attributes the server rendered, restored while it overflows.
    const region = new Map(
      REGION_ATTRS.filter((name) => el.hasAttribute(name)).map((name) => [
        name,
        el.getAttribute(name),
      ]),
    )
    // Idempotent, so it can also undo a patch that put the attributes back
    // (LiveView's first render after connecting, before ignore_attributes).
    const sync = () => {
      const overflowing =
        el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight
      for (const name of REGION_ATTRS) {
        const value = overflowing ? region.get(name) : undefined
        if (value === undefined) {
          if (el.hasAttribute(name)) el.removeAttribute(name)
        } else if (el.getAttribute(name) !== value) {
          el.setAttribute(name, value)
        }
      }
    }
    sync()
    const onChange = (records) => {
      // A new value from the server (the table renamed) is kept.
      for (const {attributeName} of records) {
        const value = el.getAttribute(attributeName)
        if (value !== null) region.set(attributeName, value)
      }
      sync()
    }
    this.onCleanup(() => {
      for (const [name, value] of region) el.setAttribute(name, value)
    })
    this.observe(el, onChange, {
      attributes: true,
      attributeFilter: REGION_ATTRS,
    })
    this.onCleanup(onResize(sync, el, content))
  }
}

// ---------------------------------------------------------------------------
// File upload
// ---------------------------------------------------------------------------

/**
 * <hm-tabs>: keyboard behavior of a tab list, as Base UI's Tabs has it. One tab
 * is in the tab order; the arrow keys, Home and End move focus between the
 * enabled tabs, and Enter, Space or a click chooses one (its `phx-click`).
 */
class HmTabs extends HmElement {
  parts() {
    return [this.querySelector('[role="tablist"]')]
  }

  setup(list) {
    const tabs = () => Array.from(list.querySelectorAll('[role="tab"]'))
    const enabled = () =>
      tabs().filter(
        (tab) => !tab.matches(':disabled, [aria-disabled="true"]'),
      )
    // Idempotent, so it also redoes what a patch undid.
    const sync = () => {
      const choices = enabled()
      const current =
        choices.find((tab) => tab === document.activeElement) ||
        choices.find((tab) => tab.getAttribute('aria-selected') === 'true') ||
        choices[0]
      for (const tab of tabs())
        setAttributes(tab, {tabindex: tab === current ? '0' : '-1'})
    }
    sync()
    this.observe(list, sync, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-selected', 'aria-disabled', 'disabled', 'tabindex'],
    })
    this.listen(list, 'focusin', sync)
    // Tabbing back in lands on the selected tab.
    this.listen(list, 'focusout', () => queueMicrotask(sync))
    this.onCleanup(() => {
      for (const tab of tabs()) tab.removeAttribute('tabindex')
    })

    this.listen(list, 'keydown', (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return
      const choices = enabled()
      const index = choices.indexOf(event.target.closest('[role="tab"]'))
      if (index === -1) return
      const rtl = getComputedStyle(list).direction === 'rtl'
      const next = {
        [rtl ? 'ArrowLeft' : 'ArrowRight']: (index + 1) % choices.length,
        [rtl ? 'ArrowRight' : 'ArrowLeft']:
          (index - 1 + choices.length) % choices.length,
        Home: 0,
        End: choices.length - 1,
      }[event.key]
      if (next === undefined) return
      event.preventDefault()
      choices[next].focus()
    })
  }
}

/**
 * <hm-file-upload> wraps hm_file_upload's drop zone, which the server renders
 * with the native file input visible inside it, so the input works without
 * this script. As React's FileUpload does, it then hides the input and makes
 * the zone the control: a button (`role="button"`, a Tab stop unless
 * `aria-disabled`) that opens the file picker on click, Enter or Space.
 * Dragging files over it sets `data-drag-active`. Chosen or dropped files are
 * announced in the status region after the zone. A LiveView upload
 * (`phx-drop-target`) takes the dropped files itself; otherwise they are put
 * in the input, which fires `change`. The component keeps the attributes set
 * here across LiveView re-renders with `JS.ignore_attributes`.
 */
class HmFileUpload extends HmElement {
  // The input too: a LiveView patch can replace it (its id is the upload's
  // ref, which changes when the LiveView connects).
  parts() {
    const zone = this.querySelector('.hm-file-upload')
    return [zone, zone?.querySelector('input[type="file"]')]
  }

  setup(zone, input) {
    const disabled = () => zone.getAttribute('aria-disabled') === 'true'
    // Idempotent, so it also redoes what a patch undid and follows `disabled`.
    const sync = () => {
      setAttributes(zone, {role: 'button', tabindex: disabled() ? '-1' : '0'})
      setAttributes(input, {hidden: '', tabindex: '-1', 'aria-hidden': 'true'})
    }
    sync()
    this.observe(this, sync, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        'aria-disabled',
        'role',
        'tabindex',
        'hidden',
        'aria-hidden',
      ],
    })

    const announce = (files) => {
      const status = this.querySelector('[role="status"]')
      if (!status || !files?.length) return
      const names = Array.from(files, (file) => file.name).join(', ')
      const template = this.dataset.selectedText || '%{files} selected'
      status.textContent = template.replace('%{files}', names)
    }
    const open = () => {
      if (!disabled()) input.click()
    }

    this.listen(zone, 'click', (event) => {
      // The input's own click bubbles up here; don't reopen the picker.
      if (event.target !== input && !event.defaultPrevented) open()
    })
    this.listen(zone, 'keydown', (event) => {
      if (event.target !== zone || event.defaultPrevented) return
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        open()
      }
    })
    // `input`, not `change`: LiveView takes the files on `input` and clears
    // the input before `change` fires.
    this.listen(input, 'input', () => announce(input.files))

    // dragenter and dragleave fire for every child crossed; count them so the
    // highlight doesn't flicker over the placeholder.
    let depth = 0
    const highlight = (on) => zone.toggleAttribute('data-drag-active', on)
    this.onCleanup(() => highlight(false))
    this.listen(zone, 'dragenter', (event) => {
      event.preventDefault()
      if (disabled()) return
      depth += 1
      highlight(true)
    })
    this.listen(zone, 'dragover', (event) => event.preventDefault())
    this.listen(zone, 'dragleave', () => {
      depth = Math.max(0, depth - 1)
      if (depth === 0) highlight(false)
    })
    this.listen(zone, 'drop', (event) => {
      // Keep the browser from opening the file; LiveView, listening on the
      // window, still gets the drop.
      event.preventDefault()
      depth = 0
      highlight(false)
      const files = event.dataTransfer?.files
      if (disabled() || !files?.length) return
      if (!zone.hasAttribute('phx-drop-target')) {
        // As if chosen in the picker, which fires both.
        input.files = files
        input.dispatchEvent(new Event('input', {bubbles: true}))
        input.dispatchEvent(new Event('change', {bubbles: true}))
      } else {
        announce(files)
      }
    })
  }
}

const elements = {
  'hm-overlay': HmOverlay,
  'hm-popover': HmPopover,
  'hm-tooltip': HmTooltip,
  'hm-toast': HmToast,
  'hm-menu': HmMenu,
  'hm-combobox': HmCombobox,
  'hm-multi-select': HmMultiSelect,
  'hm-app-shell': HmAppShell,
  'hm-sidebar': HmSidebar,
  'hm-scroll-region': HmScrollRegion,
  'hm-tabs': HmTabs,
  'hm-file-upload': HmFileUpload,
}

// Importing twice (e.g. a bundle and a <script> tag) is harmless.
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) customElements.define(name, element)
}
