import {readFileSync} from 'node:fs'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {computePosition, autoPosition} from '../../priv/static/harmonium.js'

// Custom elements clean up in a microtask after they leave the document.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function mount(html) {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.append(host)
  return host
}

function key(target, keyName, init = {}) {
  const event = new KeyboardEvent('keydown', {
    key: keyName,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

function rect(x, y, width, height) {
  return {
    x,
    y,
    left: x,
    top: y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    toJSON() {},
  }
}

const dialogHtml = `
  <hm-overlay style="display: contents">
    <div class="hm-dialog-overlay">
      <div class="hm-dialog" role="dialog" aria-modal="true" tabindex="-1">
        <div class="hm-dialog-header">Delete this flight?</div>
        <div class="hm-dialog-body">This can't be undone.</div>
        <div class="hm-dialog-footer">
          <button id="cancel">Cancel</button>
          <button id="delete">Delete</button>
        </div>
      </div>
    </div>
  </hm-overlay>`

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

describe('computePosition', () => {
  const viewport = {width: 375, height: 667}
  const size = {width: 200, height: 100}

  it('places the box on the requested side, centred on the anchor', () => {
    const anchor = rect(100, 300, 100, 40)
    expect(computePosition(anchor, size, 'bottom', viewport)).toEqual({
      x: 50,
      y: 340,
      side: 'bottom',
    })
    expect(computePosition(anchor, size, 'top', viewport)).toEqual({
      x: 50,
      y: 200,
      side: 'top',
    })
  })

  it('stays on screen near the right edge of a 375px viewport', () => {
    const anchor = rect(330, 300, 40, 40)
    const place = computePosition(anchor, size, 'bottom', viewport)
    expect(place.x).toBe(375 - 200 - 8)
    expect(place.x + size.width).toBeLessThanOrEqual(375 - 8)
  })

  it('clamps to 8px from the left and top edges', () => {
    const place = computePosition(rect(0, 0, 20, 20), size, 'left', viewport)
    expect(place.x).toBeGreaterThanOrEqual(8)
    expect(place.y).toBeGreaterThanOrEqual(8)
  })

  it('flips to the opposite side when the requested side has no room', () => {
    expect(
      computePosition(rect(100, 20, 100, 40), size, 'top', viewport).side,
    ).toBe('bottom')
    expect(
      computePosition(rect(100, 600, 100, 40), size, 'bottom', viewport).side,
    ).toBe('top')
    expect(
      computePosition(rect(10, 300, 40, 40), size, 'left', viewport),
    ).toMatchObject({
      side: 'right',
      x: 50,
    })
  })

  it('keeps the requested side when neither side fits, and still clamps', () => {
    const tall = {width: 200, height: 640}
    const place = computePosition(
      rect(100, 300, 100, 40),
      tall,
      'top',
      viewport,
    )
    expect(place.side).toBe('top')
    expect(place.y).toBe(8)
  })
})

describe('autoPosition', () => {
  it('positions a fixed wrapper on screen at 375px and flips data-side', () => {
    vi.stubGlobal('innerWidth', 375)
    vi.stubGlobal('innerHeight', 667)
    const host = mount(`
      <button id="anchor">Open</button>
      <div class="hm-popover-positioner"><div class="hm-popover-content" data-side="top">Hi</div></div>`)
    const anchor = host.querySelector('#anchor')
    const positioner = host.querySelector('.hm-popover-positioner')
    anchor.getBoundingClientRect = () => rect(330, 10, 40, 30)
    positioner.getBoundingClientRect = () =>
      rect(
        parseFloat(positioner.style.left),
        parseFloat(positioner.style.top),
        200,
        120,
      )

    const stop = autoPosition(anchor, positioner, 'top')
    expect(positioner.style.position).toBe('fixed')
    expect(positioner.style.left).toBe('167px')
    expect(positioner.style.top).toBe('40px')
    expect(positioner.dataset.side).toBe('bottom')
    expect(positioner.firstElementChild.dataset.side).toBe('bottom')

    // Follows the anchor on scroll.
    anchor.getBoundingClientRect = () => rect(100, 400, 40, 30)
    window.dispatchEvent(new Event('scroll'))
    expect(positioner.dataset.side).toBe('top')
    expect(positioner.style.top).toBe('280px')
    stop()
    vi.unstubAllGlobals()
  })
})

describe('<hm-overlay>', () => {
  let opener
  beforeEach(() => {
    opener = document.createElement('button')
    opener.textContent = 'Delete'
    document.body.append(opener)
    opener.focus()
  })

  it('moves focus in, traps Tab, locks scroll and labels the dialog', () => {
    const host = mount(dialogHtml)
    const dialog = host.querySelector('.hm-dialog')
    const cancel = host.querySelector('#cancel')
    const del = host.querySelector('#delete')

    expect(document.activeElement).toBe(cancel)
    expect(document.body.style.overflow).toBe('hidden')

    const header = host.querySelector('.hm-dialog-header')
    expect(header.id).not.toBe('')
    expect(dialog.getAttribute('aria-labelledby')).toBe(header.id)

    del.focus()
    expect(key(del, 'Tab').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(cancel)

    expect(key(cancel, 'Tab', {shiftKey: true}).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(del)

    // Tab between the two buttons is left to the browser.
    cancel.focus()
    expect(key(cancel, 'Tab').defaultPrevented).toBe(false)
  })

  it('pulls focus back when it escapes the dialog', () => {
    const host = mount(dialogHtml)
    opener.focus()
    expect(document.activeElement).toBe(host.querySelector('#cancel'))
  })

  it('focuses [autofocus], or the dialog itself when nothing is focusable', () => {
    let host = mount(
      dialogHtml.replace(
        '<button id="delete">',
        '<button id="delete" autofocus>',
      ),
    )
    expect(document.activeElement.id).toBe('delete')
    host.remove()

    host = mount(`
      <hm-overlay style="display: contents"><div class="hm-dialog-overlay">
        <div class="hm-dialog" role="dialog" tabindex="-1">Text only</div>
      </div></hm-overlay>`)
    expect(document.activeElement).toBe(host.querySelector('.hm-dialog'))
    expect(key(host.querySelector('.hm-dialog'), 'Tab').defaultPrevented).toBe(
      true,
    )
  })

  it('keeps an explicit aria-labelledby', () => {
    const host = mount(
      dialogHtml.replace(
        'role="dialog"',
        'role="dialog" aria-labelledby="mine"',
      ),
    )
    expect(
      host.querySelector('.hm-dialog').getAttribute('aria-labelledby'),
    ).toBe('mine')
  })

  it('restores the label after a LiveView-style patch drops it', async () => {
    const host = mount(dialogHtml)
    const dialog = host.querySelector('.hm-dialog')
    const label = dialog.getAttribute('aria-labelledby')
    dialog.removeAttribute('aria-labelledby')
    host.querySelector('.hm-dialog-header').removeAttribute('id')
    await flush()
    expect(dialog.getAttribute('aria-labelledby')).toBe(label)
    expect(host.querySelector('.hm-dialog-header').id).toBe(label)
  })

  it('returns focus to the opener and unlocks scroll when removed', async () => {
    const host = mount(dialogHtml)
    expect(document.activeElement).not.toBe(opener)
    host.remove()
    await flush()
    expect(document.activeElement).toBe(opener)
    expect(document.body.style.overflow).toBe('')
  })

  // A dialog whose on_close (the hidden button's click) is `onClose`.
  function mountDialog(id, onClose = vi.fn()) {
    const host = mount(`
      <hm-overlay style="display: contents">
        <button type="button" hidden data-hm-close></button>
        <div class="hm-dialog-overlay" id="${id}-backdrop">
          <div class="hm-dialog" role="dialog" tabindex="-1"><button id="${id}">${id}</button></div>
        </div>
      </hm-overlay>`)
    host.querySelector('[data-hm-close]').addEventListener('click', onClose)
    return {host, onClose, backdrop: host.querySelector(`#${id}-backdrop`)}
  }
  function press(start, end = start) {
    start.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    end.click()
  }

  it('runs on_close once on Escape, wherever focus is', () => {
    const {onClose} = mountDialog('a')
    key(document.activeElement, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
    document.activeElement.blur()
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('lets Escape through when there is no on_close', () => {
    mount(dialogHtml)
    expect(key(document.activeElement, 'Escape').defaultPrevented).toBe(false)
  })

  it('leaves Escape to an input method that is composing', () => {
    const {onClose} = mountDialog('a')
    key(document.activeElement, 'Escape', {isComposing: true})
    expect(onClose).not.toHaveBeenCalled()
  })

  it('runs on_close on a press on the backdrop, not in the dialog', () => {
    const {onClose, backdrop} = mountDialog('a')
    const button = backdrop.querySelector('#a')
    press(button)
    press(button, backdrop) // e.g. selecting text and letting go outside
    expect(onClose).not.toHaveBeenCalled()
    press(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes only the top one of stacked dialogs', async () => {
    const a = mountDialog('a')
    const b = mountDialog('b', () => b.host.remove())
    expect(document.activeElement.id).toBe('b')
    press(b.backdrop.querySelector('#b'))
    key(document.activeElement, 'Escape')
    expect(a.onClose).not.toHaveBeenCalled()
    await flush()
    expect(document.activeElement.id).toBe('a')
    key(document.activeElement, 'Escape')
    expect(a.onClose).toHaveBeenCalledTimes(1)
  })

  it('stays open when a toast in front of it is dismissed', () => {
    const {onClose} = mountDialog('a')
    const toast = mount(toastHtml(0))
    const dismiss = toast.querySelector('.hm-toast-dismiss')
    dismiss.focus()
    expect(document.activeElement).toBe(dismiss)
    press(dismiss)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes a popover open in it before itself', () => {
    const {onClose, backdrop} = mountDialog('a')
    backdrop.querySelector('.hm-dialog').innerHTML = popoverHtml
    const positioner = backdrop.querySelector('.hm-popover-positioner')
    const trigger = backdrop.querySelector('.hm-popover-trigger')
    trigger.click()
    key(document.activeElement, 'Escape')
    expect(positioner.hidden).toBe(true)
    trigger.click()
    press(backdrop)
    expect(positioner.hidden).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
    press(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('survives being moved without losing its state', async () => {
    const host = mount(dialogHtml)
    const overlay = host.querySelector('hm-overlay')
    const other = mount('')
    other.append(overlay)
    await flush()
    expect(document.body.style.overflow).toBe('hidden')
    overlay.remove()
    await flush()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(opener)
  })
})

const popoverHtml = `
  <button id="outside">Elsewhere</button>
  <hm-popover side="bottom" style="display: contents">
    <div class="hm-popover" id="f">
      <button type="button" id="f-trigger" class="hm-button hm-popover-trigger"
        aria-haspopup="dialog" aria-expanded="false" aria-controls="f-popup">Filters</button>
      <div class="hm-popover-positioner" data-side="bottom" hidden>
        <div class="hm-popover-content" id="f-popup" role="dialog" tabindex="-1" data-side="bottom">
          <input id="field" />
        </div>
      </div>
    </div>
  </hm-popover>`

describe('<hm-popover>', () => {
  it('toggles from the trigger and moves focus into the content', () => {
    const host = mount(popoverHtml)
    const trigger = host.querySelector('.hm-popover-trigger')
    const positioner = host.querySelector('.hm-popover-positioner')

    trigger.click()
    expect(positioner.hidden).toBe(false)
    expect(positioner.style.position).toBe('fixed')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement.id).toBe('field')

    trigger.click()
    expect(positioner.hidden).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on Escape, returns focus, and keeps Escape from enclosing dialogs', () => {
    const host = mount(popoverHtml)
    const trigger = host.querySelector('.hm-popover-trigger')
    const onWindowKeydown = vi.fn()
    window.addEventListener('keydown', onWindowKeydown)

    trigger.click()
    key(document.activeElement, 'Escape')
    expect(host.querySelector('.hm-popover-positioner').hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
    expect(onWindowKeydown).not.toHaveBeenCalled()

    // Closed: Escape passes through.
    key(trigger, 'Escape')
    expect(onWindowKeydown).toHaveBeenCalledTimes(1)
    window.removeEventListener('keydown', onWindowKeydown)
  })

  it('closes on a press outside, but not inside', async () => {
    const host = mount(popoverHtml)
    const trigger = host.querySelector('.hm-popover-trigger')
    const positioner = host.querySelector('.hm-popover-positioner')

    trigger.click()
    host
      .querySelector('#field')
      .dispatchEvent(new Event('pointerdown', {bubbles: true}))
    expect(positioner.hidden).toBe(false)

    document.activeElement.blur()
    document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    expect(positioner.hidden).toBe(true)
    await flush()
    expect(document.activeElement).toBe(trigger)
  })

  it('closes when focus moves out of it', () => {
    const host = mount(popoverHtml)
    host.querySelector('.hm-popover-trigger').click()
    host.querySelector('#outside').focus()
    expect(host.querySelector('.hm-popover-positioner').hidden).toBe(true)
  })

  it('works after LiveView replaces its elements and keeps the wrapper', async () => {
    const host = mount(popoverHtml)
    const old = host.querySelector('.hm-popover')
    old.replaceWith(old.cloneNode(true))
    await flush()
    host.querySelector('.hm-popover-trigger').click()
    expect(host.querySelector('.hm-popover-positioner').hidden).toBe(false)
  })

  it('closes on Escape after a patch removed the focused element', () => {
    const host = mount(popoverHtml)
    host.querySelector('.hm-popover-trigger').click()
    host.querySelector('#field').remove()
    expect(document.activeElement).toBe(document.body)
    key(document.body, 'Escape')
    expect(host.querySelector('.hm-popover-positioner').hidden).toBe(true)
  })

  it('keeps focus and open state when LiveView patches the content in place', () => {
    const host = mount(popoverHtml)
    host.querySelector('.hm-popover-trigger').click()
    const field = host.querySelector('#field')
    // A patch updates attributes and text in place; the element stays.
    field.setAttribute('value', 'new')
    host.querySelector('.hm-popover-content').append(' updated')
    expect(document.activeElement).toBe(field)
    expect(host.querySelector('.hm-popover-positioner').hidden).toBe(false)
  })
})

const tooltipHtml = (delay = 0) => `
  <hm-tooltip side="top" delay="${delay}" style="display: contents">
    <div class="hm-tooltip" id="t">
      <button id="copy" aria-describedby="hint">Copy</button>
      <div class="hm-tooltip-positioner" data-side="top" hidden>
        <div class="hm-tooltip-content" id="t-content" role="tooltip" data-side="top">Copy link</div>
      </div>
    </div>
  </hm-tooltip>`

describe('<hm-tooltip>', () => {
  it('describes the trigger, keeping existing descriptions, across patches', async () => {
    const host = mount(tooltipHtml())
    const trigger = host.querySelector('#copy')
    expect(trigger.getAttribute('aria-describedby')).toBe('hint t-content')

    trigger.setAttribute('aria-describedby', 'hint')
    await flush()
    expect(trigger.getAttribute('aria-describedby')).toBe('hint t-content')
  })

  it('shows on focus and hides on blur and Escape', () => {
    const host = mount(tooltipHtml())
    const trigger = host.querySelector('#copy')
    const positioner = host.querySelector('.hm-tooltip-positioner')

    trigger.focus()
    expect(positioner.hidden).toBe(false)
    trigger.blur()
    expect(positioner.hidden).toBe(true)

    trigger.focus()
    const onWindowKeydown = vi.fn()
    window.addEventListener('keydown', onWindowKeydown)
    key(trigger, 'Escape')
    expect(positioner.hidden).toBe(true)
    expect(onWindowKeydown).not.toHaveBeenCalled()
    window.removeEventListener('keydown', onWindowKeydown)
  })

  it('is described again when LiveView swaps the trigger', async () => {
    const host = mount(tooltipHtml())
    const link = document.createElement('a')
    link.href = '#'
    host.querySelector('#copy').replaceWith(link)
    await flush()
    link.focus()
    expect(link.getAttribute('aria-describedby')).toBe('t-content')
    expect(host.querySelector('.hm-tooltip-positioner').hidden).toBe(false)
  })

  it('hides on Escape while hovered, with focus elsewhere', () => {
    const host = mount(tooltipHtml())
    host.querySelector('#copy').dispatchEvent(new Event('pointerenter'))
    key(document.body, 'Escape')
    expect(host.querySelector('.hm-tooltip-positioner').hidden).toBe(true)
  })

  it('stays while the pointer is on the tooltip', () => {
    vi.useFakeTimers()
    const host = mount(tooltipHtml())
    const trigger = host.querySelector('#copy')
    const positioner = host.querySelector('.hm-tooltip-positioner')
    trigger.dispatchEvent(new Event('pointerenter'))
    trigger.dispatchEvent(new Event('pointerleave'))
    positioner.dispatchEvent(new Event('pointerenter'))
    vi.advanceTimersByTime(1000)
    expect(positioner.hidden).toBe(false)
    positioner.dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(1000)
    expect(positioner.hidden).toBe(true)
  })

  it('shows on hover after the delay and hides on leave', () => {
    vi.useFakeTimers()
    const host = mount(tooltipHtml(300))
    const trigger = host.querySelector('#copy')
    const positioner = host.querySelector('.hm-tooltip-positioner')

    trigger.dispatchEvent(new Event('pointerenter'))
    vi.advanceTimersByTime(299)
    expect(positioner.hidden).toBe(true)
    vi.advanceTimersByTime(1)
    expect(positioner.hidden).toBe(false)

    trigger.dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(150)
    expect(positioner.hidden).toBe(true)
  })

  it('stays open on pointer leave while the trigger has focus', () => {
    const host = mount(tooltipHtml())
    const trigger = host.querySelector('#copy')
    trigger.focus()
    trigger.dispatchEvent(new Event('pointerleave'))
    expect(host.querySelector('.hm-tooltip-positioner').hidden).toBe(false)
  })
})

const toastHtml = (duration, withButton = true) => `
  <div class="hm-toast-container" role="region" aria-live="polite">
    <hm-toast duration="${duration}" style="display: contents">
      <div class="hm-toast-toast" data-variant="success">
        <span class="hm-toast-message">Flight saved</span>
        ${withButton ? '<button class="hm-toast-dismiss" phx-click="dismiss" aria-label="Dismiss">x</button>' : ''}
      </div>
    </hm-toast>
  </div>`

describe('<hm-toast>', () => {
  beforeEach(() => vi.useFakeTimers())

  it('clicks its dismiss button after the duration', () => {
    const host = mount(toastHtml(1000))
    const onClick = vi.fn()
    host.querySelector('.hm-toast-dismiss').addEventListener('click', onClick)
    vi.advanceTimersByTime(999)
    expect(onClick).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(10000)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('removes itself when it has no dismiss button', () => {
    const host = mount(toastHtml(1000, false))
    vi.advanceTimersByTime(1000)
    expect(host.querySelector('.hm-toast-toast')).toBeNull()
    expect(host.querySelector('.hm-toast-container')).not.toBeNull()
  })

  it('pauses while hovered or focused and resumes with the time left', () => {
    const host = mount(toastHtml(1000, false))
    const toast = host.querySelector('.hm-toast-toast')
    const message = host.querySelector('.hm-toast-message')

    vi.advanceTimersByTime(600)
    message.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}))
    vi.advanceTimersByTime(5000)
    expect(toast.isConnected).toBe(true)

    // Moving between children of the toast doesn't resume.
    message.dispatchEvent(
      new MouseEvent('mouseout', {bubbles: true, relatedTarget: toast}),
    )
    vi.advanceTimersByTime(5000)
    expect(toast.isConnected).toBe(true)

    toast.dispatchEvent(
      new MouseEvent('mouseout', {bubbles: true, relatedTarget: document.body}),
    )
    vi.advanceTimersByTime(399)
    expect(toast.isConnected).toBe(true)

    toast.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
    vi.advanceTimersByTime(5000)
    expect(toast.isConnected).toBe(true)
    toast.dispatchEvent(
      new FocusEvent('focusout', {bubbles: true, relatedTarget: null}),
    )
    vi.advanceTimersByTime(1)
    expect(toast.isConnected).toBe(false)
  })

  it('stays open with a duration of 0', () => {
    const host = mount(toastHtml(0, false))
    vi.advanceTimersByTime(60000)
    expect(host.querySelector('.hm-toast-toast')).not.toBeNull()
  })

  it('gives a new message its full time when LiveView reuses the element', async () => {
    const host = mount(toastHtml(1000))
    const onClick = vi.fn()
    host.querySelector('.hm-toast-dismiss').addEventListener('click', onClick)
    await vi.advanceTimersByTimeAsync(900)
    host.querySelector('.hm-toast-message').textContent = 'Crew saved'
    await vi.advanceTimersByTimeAsync(900)
    expect(onClick).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(onClick).toHaveBeenCalledTimes(1)

    host.querySelector('.hm-toast-message').textContent = 'Plane saved'
    await vi.advanceTimersByTimeAsync(1000)
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('is not visible when the timeout clicks it, so phx-click-away is skipped', () => {
    const host = mount(toastHtml(1000))
    const button = host.querySelector('.hm-toast-dismiss')
    let display
    button.addEventListener('click', () => (display = button.style.display))
    vi.advanceTimersByTime(1000)
    expect(display).toBe('none')
    expect(button.style.display).toBe('')
  })

  it('is reached with F6, and gives focus back when dismissed', async () => {
    const field = mount('<input />').firstElementChild
    field.focus()
    const host = mount(toastHtml(0).replace('role="region"', '$& tabindex="-1"'))
    key(field, 'F6')
    expect(document.activeElement).toBe(
      host.querySelector('.hm-toast-container'),
    )
    host.querySelector('.hm-toast-dismiss').focus()
    host.querySelector('hm-toast').remove()
    await vi.advanceTimersByTimeAsync(0)
    expect(document.activeElement).toBe(field)
  })

  it('stops its timer when LiveView removes it', async () => {
    const host = mount(toastHtml(1000))
    const button = host.querySelector('.hm-toast-dismiss')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    host.querySelector('hm-toast').remove()
    await vi.advanceTimersByTimeAsync(2000)
    expect(onClick).not.toHaveBeenCalled()
  })
})

// Same markup as hm_menu with a trigger (minus phx-mounted).
const menuHtml = `
  <button id="before">Before</button>
  <hm-menu side="bottom" style="display: contents">
    <button type="button" id="user-trigger" class="hm-button" aria-haspopup="menu"
      aria-expanded="false" aria-controls="user">Dana Broussard</button>
    <div class="hm-menu-positioner" data-side="bottom" role="presentation" hidden>
      <div class="hm-menu" id="user" role="menu" tabindex="-1" data-side="bottom"
        aria-labelledby="user-trigger">
        <div class="hm-menu-label">Account</div>
        <a href="#profile" role="menuitem" class="hm-menu-item" data-variant="default">Profile</a>
        <button type="button" role="menuitem" class="hm-menu-item" disabled data-disabled>Billing</button>
        <button type="button" role="menuitem" class="hm-menu-item" id="settings">Settings</button>
        <div class="hm-menu-separator" role="separator"></div>
        <button type="button" role="menuitem" class="hm-menu-item" data-variant="danger">Sign out</button>
      </div>
    </div>
  </hm-menu>
  <button id="after">After</button>`

const focusedText = () => document.activeElement.textContent.trim()

describe('<hm-menu>', () => {
  const setup = () => {
    const host = mount(menuHtml)
    return {
      host,
      trigger: host.querySelector('#user-trigger'),
      positioner: host.querySelector('.hm-menu-positioner'),
      menu: host.querySelector('[role="menu"]'),
      isOpen: () => !host.querySelector('.hm-menu-positioner').hidden,
    }
  }

  it('opens with Enter on the first enabled item and positions the menu', () => {
    const {trigger, positioner, menu, isOpen} = setup()
    trigger.focus()
    const event = key(trigger, 'Enter')
    expect(event.defaultPrevented).toBe(true)
    expect(isOpen()).toBe(true)
    expect(positioner.style.position).toBe('fixed')
    expect(positioner.hasAttribute('data-open')).toBe(true)
    expect(menu.hasAttribute('data-open')).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.hasAttribute('data-popup-open')).toBe(true)
    expect(focusedText()).toBe('Profile')
    expect(document.activeElement.hasAttribute('data-highlighted')).toBe(true)
  })

  it('opens with Space and ArrowDown on the first item, ArrowUp on the last', () => {
    const {trigger, isOpen} = setup()
    for (const [name, expected] of [
      [' ', 'Profile'],
      ['ArrowDown', 'Profile'],
      ['ArrowUp', 'Sign out'],
    ]) {
      trigger.focus()
      key(trigger, name)
      expect(isOpen()).toBe(true)
      expect(focusedText()).toBe(expected)
      key(document.activeElement, 'Escape')
      expect(isOpen()).toBe(false)
    }
  })

  it('moves with the arrow keys, wrapping and skipping disabled items, and Home/End', () => {
    const {trigger, menu} = setup()
    trigger.focus()
    key(trigger, 'Enter')
    const press = (name) => {
      key(document.activeElement, name)
      return focusedText()
    }
    expect(press('ArrowDown')).toBe('Settings')
    expect(press('ArrowDown')).toBe('Sign out')
    expect(press('ArrowDown')).toBe('Profile')
    expect(press('ArrowUp')).toBe('Sign out')
    expect(press('Home')).toBe('Profile')
    expect(press('End')).toBe('Sign out')
    // Roving focus: only the highlighted item is in the tab order.
    const tabIndexes = Array.from(menu.querySelectorAll('[role=menuitem]')).map(
      (item) => item.tabIndex,
    )
    expect(tabIndexes).toEqual([-1, -1, -1, 0])
    expect(
      Array.from(menu.querySelectorAll('[data-highlighted]')).map((el) =>
        el.textContent.trim(),
      ),
    ).toEqual(['Sign out'])
  })

  it('moves to the next item starting with a typed letter', () => {
    vi.useFakeTimers()
    const {trigger} = setup()
    trigger.focus()
    key(trigger, 'Enter')
    key(document.activeElement, 's')
    expect(focusedText()).toBe('Settings')
    vi.advanceTimersByTime(600)
    key(document.activeElement, 's')
    expect(focusedText()).toBe('Sign out')
    vi.advanceTimersByTime(600)
    key(document.activeElement, 'p')
    expect(focusedText()).toBe('Profile')
    vi.advanceTimersByTime(600)
    // "si" within the timeout matches "Sign out", not "Settings"
    key(document.activeElement, 's')
    key(document.activeElement, 'i')
    expect(focusedText()).toBe('Sign out')
  })

  it('chooses an item with Enter by clicking it, closes and returns focus', () => {
    const {host, trigger, isOpen} = setup()
    const onClick = vi.fn()
    host.querySelector('#settings').addEventListener('click', onClick)
    trigger.focus()
    key(trigger, 'Enter')
    key(document.activeElement, 'ArrowDown')
    const event = key(document.activeElement, 'Enter')
    expect(event.defaultPrevented).toBe(true)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('chooses a link item with Space', () => {
    const {host, trigger, isOpen} = setup()
    const onClick = vi.fn((event) => event.preventDefault())
    host.querySelector('a[role=menuitem]').addEventListener('click', onClick)
    trigger.focus()
    key(trigger, 'Enter')
    key(document.activeElement, ' ')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(isOpen()).toBe(false)
  })

  it('closes on Escape, returns focus, and keeps Escape from enclosing dialogs', () => {
    const {trigger, isOpen} = setup()
    trigger.focus()
    key(trigger, 'Enter')
    const onWindowKeydown = vi.fn()
    window.addEventListener('keydown', onWindowKeydown)
    key(document.activeElement, 'Escape')
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(trigger)
    expect(onWindowKeydown).not.toHaveBeenCalled()
    window.removeEventListener('keydown', onWindowKeydown)
  })

  it('closes on a press outside and returns focus to the trigger', async () => {
    const {host, trigger, isOpen} = setup()
    trigger.click()
    host
      .querySelector('#settings')
      .dispatchEvent(new Event('pointerdown', {bubbles: true}))
    expect(isOpen()).toBe(true)
    document.activeElement.blur()
    document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    expect(isOpen()).toBe(false)
    await flush()
    expect(document.activeElement).toBe(trigger)
  })

  it('opens on the menu itself from a pointer click and toggles closed', () => {
    const {trigger, menu, isOpen} = setup()
    trigger.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}))
    expect(isOpen()).toBe(true)
    expect(document.activeElement).toBe(menu)
    expect(menu.querySelector('[data-highlighted]')).toBeNull()
    trigger.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}))
    expect(isOpen()).toBe(false)
  })

  it('highlights the item under the pointer', () => {
    const {host, trigger} = setup()
    trigger.dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}))
    const settings = host.querySelector('#settings')
    settings.dispatchEvent(new Event('pointermove', {bubbles: true}))
    expect(document.activeElement).toBe(settings)
    expect(settings.hasAttribute('data-highlighted')).toBe(true)
    // Disabled items aren't highlighted.
    host
      .querySelector('[disabled]')
      .dispatchEvent(new Event('pointermove', {bubbles: true}))
    expect(document.activeElement).toBe(settings)
  })

  it('closes after Tab moves focus on, without pulling it back', async () => {
    const {host, trigger, isOpen} = setup()
    trigger.focus()
    key(trigger, 'Enter')
    key(document.activeElement, 'Tab')
    host.querySelector('#after').focus() // the browser's Tab
    await flush()
    expect(isOpen()).toBe(false)
    expect(document.activeElement.id).toBe('after')
  })

  it('keeps its open state and focus when LiveView patches it in place', () => {
    const {host, trigger, menu, isOpen} = setup()
    trigger.focus()
    key(trigger, 'Enter')
    key(document.activeElement, 'ArrowDown')
    const settings = host.querySelector('#settings')
    settings.setAttribute('phx-value-id', '2')
    settings.textContent = 'Settings (2)'
    expect(isOpen()).toBe(true)
    expect(document.activeElement).toBe(settings)
    expect(settings.hasAttribute('data-highlighted')).toBe(true)
    // An item patched in gets the roving tabindex.
    const added = document.createElement('button')
    added.setAttribute('role', 'menuitem')
    added.textContent = 'Help'
    menu.append(added)
    return flush().then(() => {
      expect(added.tabIndex).toBe(-1)
      key(document.activeElement, 'End')
      expect(document.activeElement).toBe(added)
    })
  })

  it('leaves Escape alone while closed', () => {
    const {trigger} = setup()
    expect(key(trigger, 'Escape').defaultPrevented).toBe(false)
  })
})

describe('<hm-menu> after a LiveView patch', () => {
  it('works when its elements were replaced and the wrapper kept', async () => {
    const host = mount(menuHtml)
    const wrapper = host.querySelector('hm-menu')
    wrapper.innerHTML = String(wrapper.innerHTML)
    await flush()
    host.querySelector('[aria-haspopup="menu"]').click()
    expect(host.querySelector('.hm-menu-positioner').hidden).toBe(false)
  })
})

describe('<hm-menu> inline', () => {
  const inlineHtml = `
    <hm-menu style="display: contents">
      <div class="hm-menu" role="menu">
        <button type="button" role="menuitem" class="hm-menu-item">Rename</button>
        <button type="button" role="menuitem" class="hm-menu-item" disabled>Move</button>
        <button type="button" role="menuitem" class="hm-menu-item">Delete</button>
      </div>
    </hm-menu>`

  it('has one tab stop and moves with the arrow keys', () => {
    const host = mount(inlineHtml)
    const items = Array.from(host.querySelectorAll('[role=menuitem]'))
    expect(items.map((item) => item.tabIndex)).toEqual([0, -1, -1])
    items[0].focus()
    key(items[0], 'ArrowDown')
    expect(document.activeElement).toBe(items[2])
    expect(items.map((item) => item.tabIndex)).toEqual([-1, -1, 0])
    expect(host.querySelector('[data-highlighted]')).toBeNull()
  })
})

// Same markup as hm_app_shell with a header, menu button and sidebar.
const shellHtml = (collapsed = false) => `
  <hm-app-shell style="display: contents">
    <div class="hm-app-shell" ${collapsed ? 'data-sidebar-collapsed' : ''}>
      <header class="hm-app-shell-header">
        <div class="hm-top-bar"><div class="hm-top-bar-inner">
          <div class="hm-top-bar-section" data-align="left">
            <button type="button" class="hm-app-shell-menu-button" aria-label="Menu"
              aria-haspopup="dialog" aria-expanded="false" aria-controls="app-shell-sidebar"></button>
            <strong>Dispatch</strong>
          </div>
        </div></div>
      </header>
      <div class="hm-app-shell-backdrop"></div>
      <aside id="app-shell-sidebar" class="hm-app-shell-sidebar">
        <button type="button" class="hm-app-shell-close-button" aria-label="Close menu"></button>
        <nav class="hm-sidebar" data-width="md" aria-label="Main" ${collapsed ? 'data-collapsed' : ''}>
          <div class="hm-sidebar-section" role="group" aria-labelledby="admin-label">
            <div id="admin-label" class="hm-sidebar-section-label">Admin</div>
            <a href="#users" class="hm-sidebar-item" aria-current="page" data-active>
              <span class="hm-sidebar-item-label">Users</span></a>
            <a href="#flights" class="hm-sidebar-item" id="flights">
              <span class="hm-sidebar-item-label">Flight list</span></a>
            <a class="hm-sidebar-item" aria-disabled="true" id="disabled">
              <span class="hm-sidebar-item-label">Settings</span></a>
          </div>
        </nav>
      </aside>
      <main class="hm-app-shell-main"><a href="#x" id="main-link">Main</a></main>
    </div>
  </hm-app-shell>`

function mockMatchMedia(matches) {
  const listeners = new Set()
  const list = {
    matches,
    media: '(max-width: 767.98px)',
    addEventListener: (type, fn) => listeners.add(fn),
    removeEventListener: (type, fn) => listeners.delete(fn),
  }
  window.matchMedia = vi.fn(() => list)
  return (value) => {
    list.matches = value
    for (const fn of listeners) fn({matches: value})
  }
}

describe('<hm-app-shell>', () => {
  afterEach(() => {
    delete window.matchMedia
  })

  const setup = (collapsed) => {
    const host = mount(shellHtml(collapsed))
    const sidebar = host.querySelector('.hm-app-shell-sidebar')
    return {
      host,
      button: host.querySelector('.hm-app-shell-menu-button'),
      sidebar,
      backdrop: host.querySelector('.hm-app-shell-backdrop'),
      root: host.querySelector('.hm-app-shell'),
      isOpen: () => sidebar.hasAttribute('data-open'),
    }
  }

  it('opens the drawer as a modal dialog from the menu button on phones', () => {
    mockMatchMedia(true)
    const {button, sidebar, backdrop, root, isOpen} = setup()
    expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 767.98px)')
    button.focus()
    button.click()
    expect(isOpen()).toBe(true)
    expect(backdrop.hasAttribute('data-open')).toBe(true)
    expect(root.hasAttribute('data-sidebar-open')).toBe(true)
    expect(sidebar.getAttribute('role')).toBe('dialog')
    expect(sidebar.getAttribute('aria-modal')).toBe('true')
    expect(sidebar.getAttribute('aria-label')).toBe('Navigation')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement.ariaLabel).toBe('Close menu')
  })

  it('keeps a name the page gave the sidebar', () => {
    mockMatchMedia(true)
    const {button, sidebar} = setup()
    sidebar.setAttribute('aria-label', 'Site')
    button.click()
    expect(sidebar.getAttribute('aria-label')).toBe('Site')
    key(document.activeElement, 'Escape')
    expect(sidebar.getAttribute('aria-label')).toBe('Site')
  })

  it('traps Tab inside the drawer', () => {
    mockMatchMedia(true)
    const {host, button} = setup()
    button.click()
    const flights = host.querySelector('#flights')
    flights.focus()
    const event = key(flights, 'Tab')
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement.ariaLabel).toBe('Close menu')
    key(document.activeElement, 'Tab', {shiftKey: true})
    expect(document.activeElement).toBe(flights)
    // Focus that escapes is pulled back.
    host.querySelector('#main-link').focus()
    expect(document.activeElement.ariaLabel).toBe('Close menu')
  })

  it('closes on Escape, restores the sidebar and returns focus to the menu button', () => {
    mockMatchMedia(true)
    const {button, sidebar, backdrop, root, isOpen} = setup()
    button.focus()
    button.click()
    key(document.activeElement, 'Escape')
    expect(isOpen()).toBe(false)
    expect(backdrop.hasAttribute('data-open')).toBe(false)
    expect(root.hasAttribute('data-sidebar-open')).toBe(false)
    expect(sidebar.hasAttribute('role')).toBe(false)
    expect(sidebar.hasAttribute('aria-modal')).toBe(false)
    expect(sidebar.hasAttribute('aria-label')).toBe(false)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(button)
  })

  it('closes from its close button', () => {
    mockMatchMedia(true)
    const {host, button, isOpen} = setup()
    button.click()
    host.querySelector('.hm-app-shell-close-button').click()
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button)
  })

  it('works after LiveView replaces the shell and keeps the wrapper', async () => {
    mockMatchMedia(true)
    const {host, root} = setup()
    root.replaceWith(root.cloneNode(true))
    await flush()
    host.querySelector('.hm-app-shell-menu-button').click()
    const sidebar = host.querySelector('.hm-app-shell-sidebar')
    expect(sidebar.hasAttribute('data-open')).toBe(true)
  })

  it('leaves focus and Escape to a dialog opened from it', async () => {
    mockMatchMedia(true)
    const {button, isOpen} = setup()
    button.click()
    const dialog = mount(dialogHtml)
    expect(dialog.contains(document.activeElement)).toBe(true)
    key(document.activeElement, 'Escape')
    expect(isOpen()).toBe(true)
    dialog.remove()
    await flush()
    key(document.body, 'Escape')
    expect(isOpen()).toBe(false)
  })

  it('uses the same media query as the stylesheet', () => {
    mockMatchMedia(true)
    setup()
    const [[query]] = window.matchMedia.mock.calls
    const css = readFileSync('priv/static/harmonium.css', 'utf8')
    expect(css).toContain(`@media ${query}`)
  })

  it('closes on a backdrop press and returns focus to the menu button', () => {
    mockMatchMedia(true)
    const {button, backdrop, isOpen} = setup()
    button.click()
    document.activeElement.blur()
    backdrop.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    backdrop.click()
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button)
  })

  it('toggles closed from the menu button', () => {
    mockMatchMedia(true)
    const {button, isOpen} = setup()
    button.click()
    button.click()
    expect(isOpen()).toBe(false)
  })

  it('closes when a sidebar item is chosen, not a disabled one', () => {
    mockMatchMedia(true)
    const {host, button, isOpen} = setup()
    button.click()
    host.querySelector('#disabled').click()
    expect(isOpen()).toBe(true)
    host
      .querySelector('#flights .hm-sidebar-item-label')
      .dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}))
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button)
  })

  it('stays open when the item click was cancelled', () => {
    mockMatchMedia(true)
    const {host, button, isOpen} = setup()
    const flights = host.querySelector('#flights')
    flights.addEventListener('click', (event) => event.preventDefault())
    button.click()
    flights.click()
    expect(isOpen()).toBe(true)
  })

  it('closes when the screen grows past md', () => {
    const setMobile = mockMatchMedia(true)
    const {button, isOpen} = setup()
    button.click()
    setMobile(false)
    expect(isOpen()).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('does nothing on wider screens', () => {
    mockMatchMedia(false)
    const {button, sidebar, isOpen} = setup()
    button.click()
    expect(isOpen()).toBe(false)
    expect(sidebar.hasAttribute('role')).toBe(false)
    expect(button.getAttribute('aria-expanded')).toBe('false')
  })

  it('shows full labels in the drawer, across patches, and collapses again on close', async () => {
    mockMatchMedia(true)
    const {host, button} = setup(true)
    const nav = host.querySelector('.hm-sidebar')
    button.click()
    expect(nav.hasAttribute('data-collapsed')).toBe(false)
    // A LiveView patch puts the server's attribute back.
    nav.setAttribute('data-collapsed', '')
    await flush()
    expect(nav.hasAttribute('data-collapsed')).toBe(false)
    key(document.activeElement, 'Escape')
    expect(nav.hasAttribute('data-collapsed')).toBe(true)
  })

  it('keeps the drawer open and focus in it when LiveView patches it in place', () => {
    mockMatchMedia(true)
    const {host, button, isOpen} = setup()
    button.click()
    const flights = host.querySelector('#flights')
    flights.focus()
    flights.querySelector('.hm-sidebar-item-label').textContent = 'Flights (3)'
    host.querySelector('.hm-app-shell-main').append('updated')
    expect(isOpen()).toBe(true)
    expect(document.activeElement).toBe(flights)
  })

  it('releases scroll lock and listeners when LiveView navigates away', async () => {
    mockMatchMedia(true)
    const {host, button} = setup()
    button.click()
    host.remove()
    await flush()
    expect(document.body.style.overflow).toBe('')
  })
})

describe('<hm-sidebar>', () => {
  const item = (label, extra = '') =>
    `<a class="hm-sidebar-item" href="#" ${extra}><span class="hm-sidebar-item-label">${label}</span></a>`

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('titles items with their label while collapsed, and only then', async () => {
    const host = mount(
      `<hm-sidebar style="display: contents"><nav class="hm-sidebar" data-collapsed>${item('Users')}${item('Flight list')}</nav></hm-sidebar>`,
    )
    await flush()
    const [users, flights] = host.querySelectorAll('.hm-sidebar-item')
    expect(users.title).toBe('Users')
    expect(flights.title).toBe('Flight list')

    host.querySelector('nav').removeAttribute('data-collapsed')
    await flush()
    expect(users.hasAttribute('title')).toBe(false)
    expect(flights.hasAttribute('title')).toBe(false)
  })

  it("keeps the page's own title", async () => {
    const host = mount(
      `<hm-sidebar style="display: contents"><nav class="hm-sidebar" data-collapsed>${item('Users', 'title="All users"')}</nav></hm-sidebar>`,
    )
    await flush()
    const users = host.querySelector('.hm-sidebar-item')
    expect(users.title).toBe('All users')
    host.querySelector('nav').removeAttribute('data-collapsed')
    await flush()
    expect(users.title).toBe('All users')
  })

  it('puts titles back after a LiveView patch strips them, and titles new items', async () => {
    const host = mount(
      `<hm-sidebar style="display: contents"><nav class="hm-sidebar" data-collapsed>${item('Users')}</nav></hm-sidebar>`,
    )
    await flush()
    const users = host.querySelector('.hm-sidebar-item')
    users.removeAttribute('title')
    host.querySelector('nav').insertAdjacentHTML('beforeend', item('Aircraft'))
    await flush()
    expect(users.title).toBe('Users')
    expect(host.querySelectorAll('.hm-sidebar-item')[1].title).toBe('Aircraft')
  })
})

const airportOptions = (options, selected = '') =>
  options
    .map(
      ([label, value], index) => `
        <li id="dep-option-${index}" class="hm-combobox-option" role="option"
          data-value="${value}" aria-selected="${value === selected}">${label}</li>`,
    )
    .join('')

const comboboxHtml = ({value = '', label = '', options = []} = {}) => `
  <form id="flight-form">
    <label for="dep">Departure</label>
    <hm-combobox debounce="300" style="display: contents">
      <div class="hm-combobox" data-selected-text="%{label}, selected">
        <input type="text" id="dep" class="hm-combobox-input" value="${label}"
          role="combobox" aria-expanded="false" aria-haspopup="listbox"
          aria-controls="dep-listbox" aria-autocomplete="list" autocomplete="off" />
        <input type="text" hidden name="flight[departure]" value="${value}" data-hm-value />
        <button type="button" hidden tabindex="-1" data-hm-search phx-click="search"></button>
        <div class="hm-combobox-positioner" role="presentation" data-side="bottom" hidden>
          <div class="hm-combobox-popup" role="presentation">
            <div class="hm-combobox-empty" id="dep-status" role="status" aria-live="polite" aria-atomic="true"></div>
            <ul class="hm-combobox-list" id="dep-listbox" role="listbox">${airportOptions(options, value)}</ul>
          </div>
        </div>
        <span id="dep-announce" role="status"></span>
      </div>
    </hm-combobox>
  </form>`

const AIRPORTS = [
  ['KLFT – Lafayette Regional', 'KLFT'],
  ['KMSY – Louis Armstrong New Orleans', 'KMSY'],
  ['KBTR – Baton Rouge Metropolitan', 'KBTR'],
]

describe('<hm-combobox>', () => {
  const setup = (opts) => {
    const host = mount(comboboxHtml(opts))
    const input = host.querySelector('#dep')
    const list = host.querySelector('[role="listbox"]')
    const positioner = host.querySelector('.hm-combobox-positioner')
    const hidden = host.querySelector('[data-hm-value]')
    const button = host.querySelector('[data-hm-search]')
    const options = () => Array.from(list.querySelectorAll('[role="option"]'))
    const highlighted = () =>
      options().filter((el) => el.hasAttribute('data-highlighted'))
    const isOpen = () => !positioner.hidden
    // What a LiveView `phx-change` on the form would receive.
    const changes = []
    host
      .querySelector('form')
      .addEventListener('input', (event) => changes.push(event.target))
    input.focus()
    return {
      host,
      input,
      list,
      positioner,
      hidden,
      button,
      options,
      highlighted,
      isOpen,
      changes,
    }
  }

  function type(input, text) {
    input.value = text
    input.dispatchEvent(new Event('input', {bubbles: true}))
  }

  it('stays closed when the reply comes after a choice', async () => {
    vi.useFakeTimers()
    const {input, button, hidden, options, isOpen} = setup({options: AIRPORTS})
    const label = AIRPORTS[0][0]
    button.addEventListener('click', () =>
      button.setAttribute('data-phx-ref-src', 'phx-1'),
    )
    type(input, label)
    vi.advanceTimersByTime(300)
    input.click()
    options()[0].click()
    expect(hidden.value).toBe('KLFT')
    button.removeAttribute('data-phx-ref-src')
    await vi.advanceTimersByTimeAsync(1000)
    expect(isOpen()).toBe(false)
  })

  it('does not search for text that a choice replaced', () => {
    vi.useFakeTimers()
    const {input, button, options} = setup({options: AIRPORTS})
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    type(input, 'Laf')
    input.click()
    options()[0].click()
    vi.advanceTimersByTime(1000)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('has nothing to show before a search, even with a value', () => {
    const {input, isOpen} = setup({value: 'KLFT', label: AIRPORTS[0][0]})
    input.click()
    key(input, 'ArrowDown')
    expect(isOpen()).toBe(false)
  })

  it('leaves Enter to an input method that is composing', () => {
    const {input, hidden, isOpen} = setup({options: AIRPORTS})
    key(input, 'ArrowDown')
    key(input, 'Enter', {isComposing: true})
    key(input, 'Enter', {keyCode: 229})
    expect(hidden.value).toBe('')
    expect(isOpen()).toBe(true)
  })

  it('announces a label with a $ as it is', () => {
    const {host, input, options} = setup({options: [["Dollar $& '$1'", 'usd']]})
    input.click()
    options()[0].click()
    expect(host.querySelector('#dep-announce').textContent).toBe(
      "Dollar $& '$1', selected",
    )
  })

  it('works after LiveView replaces its elements and keeps the wrapper', async () => {
    const {host} = setup({options: AIRPORTS})
    const root = host.querySelector('.hm-combobox')
    root.replaceWith(root.cloneNode(true))
    await flush()
    host.querySelector('#dep').click()
    expect(host.querySelector('.hm-combobox-positioner').hidden).toBe(false)
  })

  it('names the list after the input label', () => {
    const {list} = setup({options: AIRPORTS})
    expect(list.getAttribute('aria-label')).toBe('Departure')
  })

  it('opens on ArrowDown, moves the highlight and passes through the input at the ends', () => {
    const {input, options, highlighted, isOpen} = setup({options: AIRPORTS})
    expect(key(input, 'ArrowDown').defaultPrevented).toBe(true)
    expect(isOpen()).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(highlighted()).toEqual([options()[0]])
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-0')
    key(input, 'ArrowDown')
    key(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-2')
    key(input, 'ArrowDown')
    expect(highlighted()).toEqual([])
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    key(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-0')
    key(input, 'ArrowUp')
    expect(highlighted()).toEqual([])
    key(input, 'ArrowUp')
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-2')
    expect(document.activeElement).toBe(input)
  })

  it('opens on ArrowUp on the last option, and on the selected one', () => {
    const {input} = setup({options: AIRPORTS})
    key(input, 'ArrowUp')
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-2')
    key(input, 'Escape')
    document.body.innerHTML = ''
    const second = setup({
      options: AIRPORTS,
      value: 'KMSY',
      label: AIRPORTS[1][0],
    })
    key(second.input, 'ArrowDown')
    expect(second.input.getAttribute('aria-activedescendant')).toBe(
      'dep-option-1',
    )
  })

  it('chooses the highlighted option with Enter, fills the form value, announces it and closes', () => {
    const {host, input, hidden, options, isOpen, changes} = setup({
      options: AIRPORTS,
    })
    key(input, 'ArrowDown')
    const enter = key(input, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(hidden.value).toBe('KLFT')
    expect(hidden.getAttribute('value')).toBe('KLFT')
    expect(input.value).toBe('KLFT – Lafayette Regional')
    expect(options()[0].getAttribute('aria-selected')).toBe('true')
    expect(options()[1].getAttribute('aria-selected')).toBe('false')
    expect(isOpen()).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(host.querySelector('#dep-announce').textContent).toBe(
      'KLFT – Lafayette Regional, selected',
    )
    // The form's phx-change runs for the hidden value, with its name.
    expect(changes).toEqual([hidden])
    expect(document.activeElement).toBe(input)
  })

  it('lets Enter through when nothing is highlighted', () => {
    const {input} = setup({options: AIRPORTS})
    expect(key(input, 'Enter').defaultPrevented).toBe(false)
  })

  it('chooses an option with a click, keeping focus in the input', () => {
    const {input, hidden, options, isOpen} = setup({options: AIRPORTS})
    input.click()
    expect(isOpen()).toBe(true)
    const down = new Event('pointerdown', {bubbles: true, cancelable: true})
    options()[1].dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
    options()[1].click()
    expect(hidden.value).toBe('KMSY')
    expect(isOpen()).toBe(false)
  })

  it('highlights the option under the pointer', () => {
    const {input, options, highlighted} = setup({options: AIRPORTS})
    input.click()
    options()[2].dispatchEvent(new Event('pointermove', {bubbles: true}))
    expect(highlighted()).toEqual([options()[2]])
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-2')
  })

  it('closes on Escape and puts the chosen label back, and a second Escape keeps the value', () => {
    const {input, hidden, isOpen, changes} = setup({
      options: AIRPORTS,
      value: 'KLFT',
      label: AIRPORTS[0][0],
    })
    input.value = 'Baton'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    key(input, 'ArrowDown')
    expect(isOpen()).toBe(true)
    const first = key(input, 'Escape')
    expect(first.defaultPrevented).toBe(true)
    expect(isOpen()).toBe(false)
    expect(input.value).toBe('KLFT – Lafayette Regional')
    expect(hidden.value).toBe('KLFT')
    let reachedWindow = false
    const onKeydown = () => (reachedWindow = true)
    window.addEventListener('keydown', onKeydown)
    const second = key(input, 'Escape')
    window.removeEventListener('keydown', onKeydown)
    // Nothing left to do: it bubbles, e.g. to close an enclosing dialog.
    expect(second.defaultPrevented).toBe(false)
    expect(reachedWindow).toBe(true)
    expect(input.value).toBe('KLFT – Lafayette Regional')
    expect(hidden.value).toBe('KLFT')
    expect(changes).toEqual([])
  })

  it('clears only typed text on Escape with the list closed', () => {
    vi.useFakeTimers()
    const {input, hidden, button, isOpen, changes} = setup({
      value: 'KLFT',
      label: AIRPORTS[0][0],
    })
    const clicks = []
    button.addEventListener('click', () => clicks.push(button.value))
    input.value = 'Baton'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    expect(isOpen()).toBe(false)
    const escape = key(input, 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(input.value).toBe('KLFT – Lafayette Regional')
    expect(hidden.value).toBe('KLFT')
    expect(changes).toEqual([])
    // The pending search is dropped, so the list doesn't open behind it.
    vi.advanceTimersByTime(300)
    expect(clicks).toEqual([])
    expect(isOpen()).toBe(false)
  })

  it('lets Escape bubble when there is nothing to close or clear', () => {
    const {input} = setup({options: AIRPORTS})
    expect(key(input, 'Escape').defaultPrevented).toBe(false)
  })

  it('closes on Tab and keeps the value', () => {
    const {input, hidden, isOpen} = setup({
      options: AIRPORTS,
      value: 'KLFT',
      label: AIRPORTS[0][0],
    })
    key(input, 'ArrowDown')
    key(input, 'ArrowDown')
    expect(key(input, 'Tab').defaultPrevented).toBe(false)
    expect(isOpen()).toBe(false)
    expect(hidden.value).toBe('KLFT')
  })

  it('closes on a press outside', () => {
    const {input, isOpen} = setup({options: AIRPORTS})
    key(input, 'ArrowDown')
    document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    expect(isOpen()).toBe(false)
  })

  it('keeps typing away from the form and clears the value when the text is cleared', () => {
    const {input, hidden, changes} = setup({
      options: AIRPORTS,
      value: 'KLFT',
      label: AIRPORTS[0][0],
    })
    input.value = 'Laf'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    expect(changes).toEqual([])
    expect(hidden.value).toBe('KLFT')
    input.value = ''
    input.dispatchEvent(new Event('input', {bubbles: true}))
    expect(hidden.value).toBe('')
    expect(changes).toEqual([hidden])
  })

  it('sends the query to the server after the debounce and opens with the results', () => {
    vi.useFakeTimers()
    const {input, button, isOpen} = setup()
    const clicks = []
    button.addEventListener('click', () => clicks.push(button.value))
    for (const text of ['L', 'La', 'Lafay']) {
      input.value = text
      input.dispatchEvent(new Event('input', {bubbles: true}))
      vi.advanceTimersByTime(100)
    }
    expect(clicks).toEqual([])
    vi.advanceTimersByTime(200)
    expect(clicks).toEqual(['Lafay'])
    // Without LiveView there is no reply to wait for: it opens right away.
    expect(isOpen()).toBe(true)
  })

  it('waits for LiveView to reply, and sends a query typed meanwhile', async () => {
    vi.useFakeTimers()
    const {input, button, list, isOpen, options, highlighted} = setup()
    const clicks = []
    // LiveView marks the button until the server replies, and drops clicks
    // on it meanwhile.
    button.addEventListener('click', () => {
      if (button.hasAttribute('data-phx-ref-src')) return
      clicks.push(button.value)
      button.setAttribute('data-phx-ref-src', 'phx-1')
    })
    input.value = 'Lafay'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    vi.advanceTimersByTime(300)
    expect(clicks).toEqual(['Lafay'])
    expect(isOpen()).toBe(false)
    input.value = 'Lafayette'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    vi.advanceTimersByTime(300)
    expect(clicks).toEqual(['Lafay'])
    // The reply: results patched in, then the mark removed.
    list.innerHTML = airportOptions(AIRPORTS.slice(0, 1))
    button.removeAttribute('data-phx-ref-src')
    await vi.advanceTimersByTimeAsync(0)
    expect(clicks).toEqual(['Lafay', 'Lafayette'])
    button.removeAttribute('data-phx-ref-src')
    await vi.advanceTimersByTimeAsync(0)
    expect(isOpen()).toBe(true)
    expect(options()).toHaveLength(1)
    expect(highlighted()).toEqual([])
    expect(document.activeElement).toBe(input)
  })

  it('keeps the highlighted option across new results, and drops it when it is gone', async () => {
    const {input, list, highlighted, isOpen} = setup({options: AIRPORTS})
    key(input, 'ArrowDown')
    key(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-1')
    // LiveView reuses the elements: same ids, new values.
    list.innerHTML = airportOptions([AIRPORTS[2], AIRPORTS[1]])
    await flush()
    expect(isOpen()).toBe(true)
    expect(highlighted().map((el) => el.dataset.value)).toEqual(['KMSY'])
    expect(input.getAttribute('aria-activedescendant')).toBe('dep-option-1')
    list.innerHTML = airportOptions([AIRPORTS[0]])
    await flush()
    expect(highlighted()).toEqual([])
    expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    expect(isOpen()).toBe(true)
    expect(document.activeElement).toBe(input)
  })

  it('positions the list under the input at its width', () => {
    const {input, positioner} = setup({options: AIRPORTS})
    input.getBoundingClientRect = () => rect(20, 100, 300, 36)
    positioner.getBoundingClientRect = () =>
      rect(
        parseFloat(positioner.style.left),
        parseFloat(positioner.style.top),
        300,
        120,
      )
    key(input, 'ArrowDown')
    expect(positioner.style.position).toBe('fixed')
    expect(positioner.style.getPropertyValue('--anchor-width')).toBe('300px')
    expect(positioner.style.top).toBe('136px')
    expect(positioner.hasAttribute('data-open')).toBe(true)
  })

  it("doesn't open on an empty input with no results", () => {
    const {input, isOpen} = setup()
    key(input, 'ArrowDown')
    input.click()
    expect(isOpen()).toBe(false)
  })
})

const crewHtml = ({tags = [], options = []} = {}) => `
  <form>
    <label for="crew">Crew</label>
    <hm-multi-select debounce="300" style="display: contents">
      <div class="hm-multi-select" data-remove-label="Remove"
        data-selected-text="%{label}, added" data-removed-text="%{label}, removed">
        <input type="text" hidden name="flight[crew][]" value="" data-hm-value />
        <div class="hm-multi-select-control"${tags.length ? ' role="toolbar"' : ''}>
          ${tags
            .map(
              ([label, value]) => `
            <span class="hm-multi-select-tag" data-value="${value}" tabindex="-1">
              ${label}<button type="button" class="hm-multi-select-tag-remove" tabindex="-1"
                aria-label="Remove ${label}">&times;</button><input type="text" hidden
                name="flight[crew][]" value="${value}" data-hm-value />
            </span>`,
            )
            .join('')}
          <input type="text" id="crew" class="hm-multi-select-input"
            placeholder="${tags.length ? '' : 'Add crew'}" data-placeholder="Add crew"
            role="combobox" aria-expanded="false" aria-haspopup="listbox"
            aria-controls="crew-listbox" aria-autocomplete="list" />
        </div>
        <button type="button" hidden data-hm-search phx-click="search_crew"></button>
        <div class="hm-multi-select-positioner" role="presentation" hidden>
          <div class="hm-multi-select-popup" role="presentation">
            <div class="hm-multi-select-empty" role="status" aria-live="polite"></div>
            <ul class="hm-multi-select-list" id="crew-listbox" role="listbox" aria-multiselectable="true">
              ${options
                .map(
                  ([label, value], index) =>
                    `<li id="crew-option-${index}" class="hm-multi-select-option" role="option" data-value="${value}" aria-selected="false">${label}</li>`,
                )
                .join('')}
            </ul>
          </div>
        </div>
        <span id="crew-announce" role="status"></span>
      </div>
    </hm-multi-select>
  </form>`

const CREW = [
  ['Marcus Guidry', 'marcus'],
  ['Dana Broussard', 'dana'],
  ['Remy Thibodeaux', 'remy'],
]

describe('<hm-multi-select>', () => {
  const setup = (opts) => {
    const host = mount(crewHtml(opts))
    const input = host.querySelector('#crew')
    const form = host.querySelector('form')
    input.focus()
    return {
      host,
      input,
      form,
      positioner: host.querySelector('.hm-multi-select-positioner'),
      tags: () =>
        Array.from(host.querySelectorAll('.hm-multi-select-tag')).map((tag) =>
          tag.textContent.replace('\u00d7', '').trim(),
        ),
      submitted: () => new FormData(form).getAll('flight[crew][]'),
      visible: () =>
        Array.from(host.querySelectorAll('[role="option"]'))
          .filter((el) => !el.hidden)
          .map((el) => el.dataset.value),
      announced: () => host.querySelector('#crew-announce').textContent,
    }
  }

  it('swaps the arrow keys in right-to-left text', () => {
    const {host, input} = setup({tags: CREW.slice(0, 2)})
    host.querySelector('.hm-multi-select-control').style.direction = 'rtl'
    key(input, 'ArrowLeft')
    expect(document.activeElement).toBe(input)
    key(input, 'ArrowRight')
    expect(document.activeElement.dataset.value).toBe('dana')
    key(document.activeElement, 'ArrowRight')
    expect(document.activeElement.dataset.value).toBe('marcus')
    key(document.activeElement, 'ArrowLeft')
    key(document.activeElement, 'ArrowLeft')
    expect(document.activeElement).toBe(input)
  })

  it('adds tags for chosen options, submits each value and keeps the list open', () => {
    const {input, form, positioner, tags, submitted, visible, announced} =
      setup({options: CREW})
    const changes = []
    form.addEventListener('input', (event) => changes.push(event.target.name))
    input.value = 'mar'
    key(input, 'ArrowDown')
    key(input, 'Enter')
    expect(tags()).toEqual(['Marcus Guidry'])
    expect(announced()).toBe('Marcus Guidry, added')
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('')
    expect(positioner.hidden).toBe(false)
    expect(visible()).toEqual(['dana', 'remy'])
    key(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('crew-option-1')
    key(input, 'Enter')
    expect(tags()).toEqual(['Marcus Guidry', 'Dana Broussard'])
    expect(submitted()).toEqual(['', 'marcus', 'dana'])
    expect(changes).toEqual(['flight[crew][]', 'flight[crew][]'])
    expect(
      document
        .querySelector('[aria-label="Remove Dana Broussard"]')
        .tagName.toLowerCase(),
    ).toBe('button')
  })

  it('removes a tag with its button and announces it', () => {
    const {host, input, tags, submitted, announced} = setup({
      tags: CREW.slice(0, 2),
    })
    host.querySelector('[aria-label="Remove Marcus Guidry"]').click()
    expect(tags()).toEqual(['Dana Broussard'])
    expect(submitted()).toEqual(['', 'dana'])
    expect(announced()).toBe('Marcus Guidry, removed')
    expect(document.activeElement).toBe(input)
  })

  it('removes the last tag with Backspace in the empty input', () => {
    const {input, tags, submitted} = setup({tags: CREW.slice(0, 2)})
    input.value = 'x'
    expect(key(input, 'Backspace').defaultPrevented).toBe(false)
    input.value = ''
    expect(key(input, 'Backspace').defaultPrevented).toBe(true)
    expect(tags()).toEqual(['Marcus Guidry'])
    key(input, 'Backspace')
    expect(tags()).toEqual([])
    expect(submitted()).toEqual([''])
    expect(input.placeholder).toBe('Add crew')
  })

  it('clears the text when it closes, and a second Escape keeps every tag', () => {
    const {input, tags, submitted} = setup({
      tags: CREW.slice(0, 2),
      options: CREW.slice(2),
    })
    input.value = 're'
    key(input, 'ArrowDown')
    key(input, 'Escape')
    expect(input.value).toBe('')
    expect(key(input, 'Escape').defaultPrevented).toBe(false)
    expect(tags()).toEqual(['Marcus Guidry', 'Dana Broussard'])
    expect(submitted()).toEqual(['', 'marcus', 'dana'])
  })

  it('is one Tab stop: tags are reached with the arrow keys', () => {
    const {host, input, tags, submitted, announced} = setup({
      tags: CREW,
    })
    const tagEls = () =>
      Array.from(host.querySelectorAll('.hm-multi-select-tag'))
    for (const el of host.querySelectorAll(
      '.hm-multi-select-tag, .hm-multi-select-tag-remove',
    ))
      expect(el.tabIndex).toBe(-1)
    expect(
      host.querySelector('.hm-multi-select-control').getAttribute('role'),
    ).toBe('toolbar')

    // ArrowLeft only leaves the input with the caret at the start.
    input.value = 'ab'
    input.setSelectionRange(1, 1)
    expect(key(input, 'ArrowLeft').defaultPrevented).toBe(false)
    input.value = ''
    expect(key(input, 'ArrowLeft').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(tagEls()[2])
    key(document.activeElement, 'ArrowLeft')
    key(document.activeElement, 'ArrowLeft')
    expect(document.activeElement).toBe(tagEls()[0])
    key(document.activeElement, 'ArrowLeft')
    expect(document.activeElement).toBe(tagEls()[0])
    key(document.activeElement, 'ArrowRight')
    expect(document.activeElement).toBe(tagEls()[1])

    // Delete removes the focused tag and focuses the one after it.
    expect(key(document.activeElement, 'Delete').defaultPrevented).toBe(true)
    expect(tags()).toEqual(['Marcus Guidry', 'Remy Thibodeaux'])
    expect(announced()).toBe('Dana Broussard, removed')
    expect(document.activeElement).toBe(tagEls()[1])
    // ArrowRight past the last tag returns to the input.
    key(document.activeElement, 'ArrowRight')
    expect(document.activeElement).toBe(input)

    // Backspace on the last tag focuses the one before it, then the input.
    key(input, 'ArrowLeft')
    key(document.activeElement, 'Backspace')
    expect(document.activeElement).toBe(tagEls()[0])
    key(document.activeElement, 'Backspace')
    expect(tags()).toEqual([])
    expect(submitted()).toEqual([''])
    expect(document.activeElement).toBe(input)
    expect(
      host.querySelector('.hm-multi-select-control').hasAttribute('role'),
    ).toBe(false)
  })

  it('sends typing and ArrowDown from a tag back to the input', () => {
    const {host, input, positioner} = setup({
      tags: CREW.slice(0, 1),
      options: CREW.slice(1),
    })
    key(input, 'ArrowLeft')
    const tag = host.querySelector('.hm-multi-select-tag')
    expect(document.activeElement).toBe(tag)
    key(tag, 'd')
    expect(document.activeElement).toBe(input)
    key(input, 'ArrowLeft')
    key(tag, 'ArrowDown')
    expect(document.activeElement).toBe(input)
    expect(positioner.hidden).toBe(false)
  })

  it('gives tags added in the browser the same keyboard behavior', () => {
    const {host, input} = setup({options: CREW})
    key(input, 'ArrowDown')
    key(input, 'Enter')
    const tag = host.querySelector('.hm-multi-select-tag')
    expect(tag.tabIndex).toBe(-1)
    expect(tag.querySelector('button').tabIndex).toBe(-1)
    key(input, 'ArrowLeft')
    expect(document.activeElement).toBe(tag)
  })

  it('positions the list under the whole control', () => {
    const {host, input, positioner} = setup({options: CREW})
    host.querySelector('.hm-multi-select-control').getBoundingClientRect = () =>
      rect(10, 50, 320, 40)
    positioner.getBoundingClientRect = () =>
      rect(
        parseFloat(positioner.style.left),
        parseFloat(positioner.style.top),
        320,
        120,
      )
    key(input, 'ArrowDown')
    expect(positioner.style.getPropertyValue('--anchor-width')).toBe('320px')
    expect(positioner.style.top).toBe('90px')
  })
})

describe('<hm-scroll-region>', () => {
  let observers
  beforeEach(() => {
    observers = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          this.callback = callback
          this.targets = []
          this.disconnected = false
          observers.push(this)
        }
        observe(target) {
          this.targets.push(target)
        }
        disconnect() {
          this.disconnected = true
        }
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  const html = (attrs = 'role="region" aria-labelledby="title"') => `
    <hm-scroll-region style="display: contents">
      <div class="hm-table-responsive" tabindex="0" ${attrs}>
        <table class="hm-table"><tbody><tr><td>Alice</td></tr></tbody></table>
      </div>
    </hm-scroll-region>`

  // jsdom has no layout: set the sizes the browser would measure.
  function size(el, scrollWidth, clientWidth) {
    Object.defineProperty(el, 'scrollWidth', {
      configurable: true,
      value: scrollWidth,
    })
    Object.defineProperty(el, 'clientWidth', {
      configurable: true,
      value: clientWidth,
    })
  }

  function resize() {
    for (const observer of observers) observer.callback([])
  }

  it('drops the Tab stop and region while the table fits', () => {
    const host = mount(html())
    const wrapper = host.querySelector('.hm-table-responsive')
    for (const name of ['tabindex', 'role', 'aria-labelledby']) {
      expect(wrapper.hasAttribute(name)).toBe(false)
    }
  })

  it('keeps it focusable and named while the table overflows, and follows resizes', () => {
    const host = document.createElement('div')
    host.innerHTML = html()
    const wrapper = host.querySelector('.hm-table-responsive')
    size(wrapper, 664, 343)
    document.body.append(host)

    expect(wrapper.getAttribute('tabindex')).toBe('0')
    expect(wrapper.getAttribute('role')).toBe('region')
    expect(wrapper.getAttribute('aria-labelledby')).toBe('title')
    // Watches the container and the table, which grows with its rows.
    expect(observers[0].targets).toEqual([
      wrapper,
      wrapper.querySelector('table'),
    ])

    size(wrapper, 900, 900)
    resize()
    expect(wrapper.hasAttribute('tabindex')).toBe(false)
    expect(wrapper.hasAttribute('role')).toBe(false)
    expect(wrapper.hasAttribute('aria-labelledby')).toBe(false)

    size(wrapper, 664, 343)
    resize()
    expect(wrapper.getAttribute('tabindex')).toBe('0')
    expect(wrapper.getAttribute('role')).toBe('region')
    expect(wrapper.getAttribute('aria-labelledby')).toBe('title')
  })

  it('undoes a patch that puts the Tab stop back while the table fits', async () => {
    const host = mount(html())
    const wrapper = host.querySelector('.hm-table-responsive')
    expect(wrapper.hasAttribute('tabindex')).toBe(false)
    // LiveView's first render after connecting restores server attributes.
    wrapper.setAttribute('tabindex', '0')
    wrapper.setAttribute('role', 'region')
    await flush()
    expect(wrapper.hasAttribute('tabindex')).toBe(false)
    expect(wrapper.hasAttribute('role')).toBe(false)
  })

  it('keeps a new name from the server for when it overflows again', async () => {
    const host = document.createElement('div')
    host.innerHTML = html('role="region" aria-label="Users"')
    const wrapper = host.querySelector('.hm-table-responsive')
    size(wrapper, 664, 343)
    document.body.append(host)
    wrapper.setAttribute('aria-label', 'Pilots')
    await flush()
    expect(wrapper.getAttribute('aria-label')).toBe('Pilots')
    size(wrapper, 300, 300)
    resize()
    expect(wrapper.hasAttribute('aria-label')).toBe(false)
    size(wrapper, 664, 343)
    resize()
    expect(wrapper.getAttribute('aria-label')).toBe('Pilots')
  })

  it('stays an unnamed Tab stop when the table has no name', () => {
    const host = document.createElement('div')
    host.innerHTML = html('')
    const wrapper = host.querySelector('.hm-table-responsive')
    size(wrapper, 664, 343)
    document.body.append(host)
    expect(wrapper.getAttribute('tabindex')).toBe('0')
    expect(wrapper.hasAttribute('role')).toBe(false)
    expect(wrapper.hasAttribute('aria-label')).toBe(false)
  })

  it('stops observing once removed', async () => {
    const host = mount(html())
    host.remove()
    await flush()
    expect(observers[0].disconnected).toBe(true)
  })
})

describe('loading', () => {
  it('can be imported twice', async () => {
    const overlay = customElements.get('hm-overlay')
    vi.resetModules()
    await expect(
      import('../../priv/static/harmonium.js'),
    ).resolves.toBeDefined()
    expect(customElements.get('hm-overlay')).toBe(overlay)
    for (const name of [
      'hm-overlay',
      'hm-popover',
      'hm-tooltip',
      'hm-toast',
      'hm-menu',
      'hm-app-shell',
      'hm-combobox',
      'hm-multi-select',
      'hm-sidebar',
      'hm-scroll-region',
    ]) {
      expect(customElements.get(name)).toBeDefined()
    }
  })
})

describe('<hm-file-upload>', () => {
  const html = ({zone = '', input = 'accept=".png" multiple'} = {}) => `
    <hm-file-upload style="display: contents" data-selected-text="%{files} chosen">
      <div class="hm-file-upload" ${zone}>
        <input type="file" id="avatar" ${input} />
        <div class="hm-file-upload-placeholder">
          <span>Drop files here or click to browse</span>
        </div>
      </div>
      <span role="status"></span>
    </hm-file-upload>`

  const parts = (host) => ({
    zone: host.querySelector('.hm-file-upload'),
    input: host.querySelector('input[type="file"]'),
    status: host.querySelector('[role="status"]'),
  })

  const fileList = (...names) => {
    const files = names.map((name) => new File(['x'], name))
    return Object.assign(files, {item: (i) => files[i]})
  }

  function drag(target, type, files) {
    const event = new Event(type, {bubbles: true, cancelable: true})
    event.dataTransfer = {files}
    target.dispatchEvent(event)
    return event
  }

  it('makes the zone the button and hides the input, as React does', () => {
    const {zone, input} = parts(mount(html()))
    expect(zone.getAttribute('role')).toBe('button')
    expect(zone.getAttribute('tabindex')).toBe('0')
    expect(input.hidden).toBe(true)
    expect(input.getAttribute('tabindex')).toBe('-1')
    expect(input.getAttribute('aria-hidden')).toBe('true')
  })

  it('opens the picker on click, Enter and Space, but not twice for the input', () => {
    const {zone, input} = parts(mount(html()))
    const click = vi.fn()
    input.addEventListener('click', click)
    zone.querySelector('span').click()
    expect(key(zone, 'Enter').defaultPrevented).toBe(true)
    expect(key(zone, ' ').defaultPrevented).toBe(true)
    key(zone, 'a')
    expect(click).toHaveBeenCalledTimes(3)
  })

  it('does nothing while disabled, and follows the server enabling it', async () => {
    const {zone, input} = parts(mount(html({zone: 'aria-disabled="true"'})))
    expect(zone.getAttribute('tabindex')).toBe('-1')
    const click = vi.fn()
    input.addEventListener('click', click)
    zone.click()
    key(zone, 'Enter')
    expect(click).not.toHaveBeenCalled()

    zone.removeAttribute('aria-disabled')
    await flush()
    expect(zone.getAttribute('tabindex')).toBe('0')
  })

  it('redoes its attributes after a LiveView-style patch removes them', async () => {
    const {zone, input} = parts(mount(html()))
    zone.removeAttribute('role')
    input.hidden = false
    await flush()
    expect(zone.getAttribute('role')).toBe('button')
    expect(input.hidden).toBe(true)
  })

  it('follows an input a patch replaces, as LiveView does when it connects', async () => {
    const host = mount(html())
    const {zone, input} = parts(host)
    const replacement = document.createElement('input')
    replacement.type = 'file'
    replacement.id = 'avatar-live'
    input.replaceWith(replacement)
    await flush()
    expect(replacement.hidden).toBe(true)
    expect(replacement.getAttribute('tabindex')).toBe('-1')
    expect(replacement.getAttribute('aria-hidden')).toBe('true')
    const click = vi.spyOn(replacement, 'click')
    zone.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}),
    )
    expect(click).toHaveBeenCalledTimes(1)
    Object.defineProperty(replacement, 'files', {
      configurable: true,
      value: fileList('c.pdf'),
    })
    replacement.dispatchEvent(new Event('input', {bubbles: true}))
    expect(parts(host).status.textContent).toBe('c.pdf chosen')
  })

  it('announces the chosen files on input, before LiveView clears them', () => {
    const {input, status} = parts(mount(html()))
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: fileList('a.png', 'b.png'),
    })
    input.dispatchEvent(new Event('input', {bubbles: true}))
    expect(status.textContent).toBe('a.png, b.png chosen')
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: fileList(),
    })
    input.dispatchEvent(new Event('change', {bubbles: true}))
    expect(status.textContent).toBe('a.png, b.png chosen')
  })

  it('highlights while files are dragged over it, across its children', () => {
    const {zone} = parts(mount(html()))
    const child = zone.querySelector('.hm-file-upload-placeholder')
    expect(drag(zone, 'dragenter').defaultPrevented).toBe(true)
    drag(child, 'dragenter')
    drag(zone, 'dragleave')
    expect(zone.hasAttribute('data-drag-active')).toBe(true)
    expect(drag(zone, 'dragover').defaultPrevented).toBe(true)
    drag(child, 'dragleave')
    expect(zone.hasAttribute('data-drag-active')).toBe(false)
  })

  it('leaves a LiveView drop target its files, and announces them', () => {
    const {zone, input, status} = parts(
      mount(html({zone: 'phx-drop-target="phx-ref"'})),
    )
    const change = vi.fn()
    input.addEventListener('input', change)
    input.addEventListener('change', change)
    drag(zone, 'dragenter')
    const drop = drag(zone, 'drop', fileList('report.pdf'))
    expect(drop.defaultPrevented).toBe(true)
    expect(zone.hasAttribute('data-drag-active')).toBe(false)
    expect(change).not.toHaveBeenCalled()
    expect(status.textContent).toBe('report.pdf chosen')
  })

  it('puts dropped files in its own input otherwise', () => {
    const {zone, input} = parts(mount(html()))
    const files = fileList('a.png')
    let set
    Object.defineProperty(input, 'files', {
      configurable: true,
      get: () => set,
      set: (value) => {
        set = value
      },
    })
    const events = []
    input.addEventListener('input', () => events.push('input'))
    input.addEventListener('change', () => events.push('change'))
    drag(zone, 'drop', files)
    expect(set).toBe(files)
    expect(events).toEqual(['input', 'change'])
  })

  it('ignores drops while disabled', () => {
    const {zone, status} = parts(
      mount(html({zone: 'aria-disabled="true" phx-drop-target="r"'})),
    )
    expect(drag(zone, 'drop', fileList('a.png')).defaultPrevented).toBe(true)
    expect(status.textContent).toBe('')
  })
})

describe('<hm-tabs>', () => {
  const html = `
    <hm-tabs style="display: contents">
      <div class="hm-tabs">
        <div role="tablist">
          <button role="tab" aria-selected="false">One</button>
          <button role="tab" aria-selected="true">Two</button>
          <button role="tab" aria-selected="false" disabled>Three</button>
          <button role="tab" aria-selected="false">Four</button>
        </div>
      </div>
    </hm-tabs>`
  const tabs = (host) => [...host.querySelectorAll('[role="tab"]')]
  const stops = (host) => tabs(host).map((tab) => tab.getAttribute('tabindex'))

  it('makes the selected tab the only Tab stop, and follows the server', async () => {
    const host = mount(html)
    expect(stops(host)).toEqual(['-1', '0', '-1', '-1'])
    tabs(host)[1].setAttribute('aria-selected', 'false')
    tabs(host)[3].setAttribute('aria-selected', 'true')
    tabs(host)[0].removeAttribute('tabindex')
    await flush()
    expect(stops(host)).toEqual(['-1', '-1', '-1', '0'])
  })

  it('moves focus with the arrow keys, Home and End, past disabled tabs', async () => {
    const host = mount(html)
    const [one, two, , four] = tabs(host)
    two.focus()
    expect(key(two, 'ArrowRight').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(four)
    expect(stops(host)).toEqual(['-1', '-1', '-1', '0'])
    key(four, 'ArrowRight')
    expect(document.activeElement).toBe(one)
    key(one, 'ArrowLeft')
    expect(document.activeElement).toBe(four)
    key(four, 'Home')
    expect(document.activeElement).toBe(one)
    key(one, 'End')
    expect(document.activeElement).toBe(four)
    four.blur()
    await flush()
    expect(stops(host)).toEqual(['-1', '0', '-1', '-1'])
  })

  it('follows the reading direction', () => {
    const host = mount(html)
    const [one, two] = tabs(host)
    host.querySelector('[role="tablist"]').style.direction = 'rtl'
    two.focus()
    key(two, 'ArrowRight')
    expect(document.activeElement).toBe(one)
  })
})
