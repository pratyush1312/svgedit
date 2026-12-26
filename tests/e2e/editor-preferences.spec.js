import { test, expect } from './fixtures.js'
import { openMainMenu, visitAndApproveStorage } from './helpers.js'

const open = async page => {
  await openMainMenu(page)
  await page.locator('#tool_editor_prefs').click()
  await expect(page.locator('#grid_color')).toBeVisible()
}
// The lines are a picture that repeats
const gridColor = page => page.locator('#gridpattern image').evaluate(async image => {
  const picture = new Image()
  picture.src = image.getAttribute('href') || image.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
  await picture.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d')
  context.drawImage(picture, 0, 0)
  return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
})

test.beforeEach(async ({ page }) => {
  await visitAndApproveStorage(page)
})

test('the grid gets the color and unit of the preferences at once', async ({ page }) => {
  await page.locator('#view_grid').click()
  const size = () => page.locator('#gridpattern').getAttribute('width').then(Number)
  expect(await gridColor(page)).toEqual([0, 0, 0])
  const before = await size()

  await open(page)
  await page.locator('#grid_color').fill('#f00')
  await page.locator('#base_unit').selectOption('in')
  await page.locator('#tool_prefs_save').click()
  await expect.poll(() => gridColor(page)).toEqual([255, 0, 0])
  expect(await size()).not.toBe(before)

  // Saving the preferences again keeps the color
  await open(page)
  await expect(page.locator('#grid_color')).toHaveValue('#f00')
  await page.locator('#tool_prefs_save').click()
  expect(await gridColor(page)).toEqual([255, 0, 0])
})

test('the preferences hide and show the rulers', async ({ page }) => {
  await expect(page.locator('#ruler_x')).toBeVisible()
  await open(page)
  await page.locator('#show_rulers').uncheck()
  await page.locator('#tool_prefs_save').click()
  await expect(page.locator('#ruler_x')).toBeHidden()
  await expect(page.locator('#ruler_y')).toBeHidden()

  await open(page)
  await expect(page.locator('#show_rulers')).not.toBeChecked()
  await page.locator('#show_rulers').check()
  await page.locator('#tool_prefs_save').click()
  await expect(page.locator('#ruler_x')).toBeVisible()
  await expect(page.locator('#ruler_y')).toBeVisible()
})

test('the preferences forget changes that were cancelled', async ({ page }) => {
  await open(page)
  await page.locator('#lang_select').selectOption('fr')
  await page.locator('#canvas_bg_url').fill('https://example.com/a.png')
  await page.locator('#grid_snapping_step').fill('77')
  await page.locator('#grid_color').fill('#f00')
  await page.locator('#show_rulers').uncheck()
  await page.locator('#base_unit').selectOption('cm')
  await page.locator('#tool_prefs_cancel').click()
  await expect(page.locator('#grid_color')).toBeHidden()

  await open(page)
  await expect(page.locator('#lang_select')).toHaveValue('en')
  await expect(page.locator('#canvas_bg_url')).toHaveValue('')
  await expect(page.locator('#grid_snapping_step')).toHaveValue('10')
  await expect(page.locator('#grid_color')).toHaveValue('#000')
  await expect(page.locator('#show_rulers')).toBeChecked()
  await expect(page.locator('#base_unit')).toHaveValue('px')
})

test('the preferences forget a background URL that was removed', async ({ page }) => {
  for (const url of ['./images/logo.svg', '']) {
    await open(page)
    await page.locator('#canvas_bg_url').fill(url)
    await page.locator('#tool_prefs_save').click()
  }
  await open(page)
  await expect(page.locator('#canvas_bg_url')).toHaveValue('')
})
