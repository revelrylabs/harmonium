/**
 * What only a browser with a running LiveView can show: focus, keyboard and
 * patches working together. Run with `pnpm --filter @harmonium/ex test:browser`;
 * what jsdom can test is in test/js.
 */
import {expect, test} from '@playwright/test'

let errors

test.beforeEach(async ({page}) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Playwright starts catching file pickers in the background when the first
  // listener is added; add one here so it's ready before a test opens one.
  page.on('filechooser', () => {})
  await page.goto('/')
  await page.waitForSelector('.phx-connected')
})

test.afterEach(() => expect(errors).toEqual([]))

test('a dialog holds focus, closes on Escape and returns focus', async ({
  page,
}) => {
  const opener = page.getByRole('button', {name: 'Open dialog'})
  await opener.click()
  const dialog = page.getByRole('dialog', {name: 'Delete this project?'})
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab')
    await expect(dialog.locator(':focus')).toHaveCount(1)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
})

test('a drawer closes on a press outside it', async ({page}) => {
  await page.getByRole('button', {name: 'Open drawer'}).click()
  const drawer = page.locator('#filters-drawer')
  await expect(drawer).toBeVisible()
  await page.mouse.click(5, 300)
  await page.mouse.click(1000, 300)
  await expect(drawer).toBeHidden()
})

test('a menu works from the keyboard and sends its event', async ({page}) => {
  const trigger = page.getByRole('button', {name: 'Actions', exact: true})
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', {name: 'Rename'})).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('#last-action')).toContainText('duplicate')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
})

test('tabs are one Tab stop, moved between with the arrow keys', async ({
  page,
}) => {
  const account = page.getByRole('tab', {name: 'Account'})
  const password = page.getByRole('tab', {name: 'Password'})
  await account.focus()
  await page.keyboard.press('ArrowRight')
  await expect(password).toBeFocused()
  await expect(account).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(password).toHaveAttribute('aria-selected', 'true')
  await expect(password).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tabpanel', {name: 'Password'})).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(password).toBeFocused()
})

test('a combobox searches the server and fills in the form', async ({page}) => {
  const input = page.getByRole('combobox', {name: 'Home airport'})
  await input.fill('lafay')
  await expect(
    page.getByRole('option', {name: 'KLFT – Lafayette Regional'}),
  ).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(input).toHaveValue('KLFT – Lafayette Regional')
  await expect(page.locator('input[name="signup[base]"]')).toHaveValue('KLFT')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
})

test('typing in one field survives the form validating', async ({page}) => {
  const name = page.getByLabel('Name', {exact: true})
  await name.pressSequentially('Dana Broussard', {delay: 10})
  await expect(name).toHaveValue('Dana Broussard')
  const email = page.getByRole('textbox', {name: 'Email'})
  await email.fill('dana')
  await expect(page.getByText('must be an email address')).toBeVisible()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(
    /We'll only use it for this signup/,
  )
})

test('the drop zone opens the file picker', async ({page}) => {
  const zone = page.getByRole('button', {name: 'Attachments'})
  await zone.focus()
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await (
    await chooser
  ).setFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('png'),
  })
  await expect(page.locator('.upload-entry')).toContainText('photo.png')
  await expect(zone).toHaveAttribute('role', 'button')
})

test('on a phone the sidebar is a drawer', async ({page}) => {
  await page.setViewportSize({width: 375, height: 700})
  const menu = page.getByRole('button', {name: /navigation|menu/i}).first()
  await menu.click()
  const drawer = page.getByRole('dialog', {name: 'Navigation'})
  await expect(drawer).toBeVisible()
  await drawer.getByRole('link', {name: 'Feedback'}).click()
  await expect(drawer).toBeHidden()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})
