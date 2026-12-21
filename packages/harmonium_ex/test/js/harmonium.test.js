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

  it('leaves Escape to the phx-window-keydown binding', () => {
    const host = mount(dialogHtml)
    const onWindowKeydown = vi.fn()
    window.addEventListener('keydown', onWindowKeydown)
    key(host.querySelector('#cancel'), 'Escape')
    expect(onWindowKeydown).toHaveBeenCalledTimes(1)
    window.removeEventListener('keydown', onWindowKeydown)
    expect(host.querySelector('.hm-dialog')).not.toBeNull()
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

describe('loading', () => {
  it('can be imported twice', async () => {
    const overlay = customElements.get('hm-overlay')
    vi.resetModules()
    await expect(
      import('../../priv/static/harmonium.js'),
    ).resolves.toBeDefined()
    expect(customElements.get('hm-overlay')).toBe(overlay)
    for (const name of ['hm-overlay', 'hm-popover', 'hm-tooltip', 'hm-toast']) {
      expect(customElements.get(name)).toBeDefined()
    }
  })
})
