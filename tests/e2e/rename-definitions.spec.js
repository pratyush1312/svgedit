import { test, expect } from './fixtures.js'
import { setSvgSource, visitAndApproveStorage } from './helpers.js'

test('changing a paint server ID keeps direct, inherited and style sheet references together', async ({ page }) => {
  await visitAndApproveStorage(page)
  await setSvgSource(page, `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180">
    <defs>
      <linearGradient id="sky"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient>
      <linearGradient id="copy" href="#sky" x2="0" y2="1"/>
    </defs>
    <style>.edge { stroke: url("#sky"); stroke-width: 5 } /* url(#sky) */</style>
    <rect id="direct" x="20" y="20" width="60" height="60" fill="url(#sky)"/>
    <rect id="derived" class="edge" x="100" y="20" width="60" height="60" fill="url(#copy)"/>
    <text x="20" y="130">url(#sky)</text>
  </svg>`)
  const check = async id => {
    await expect(page.locator('#direct')).toHaveAttribute('fill', 'url(#' + id + ')')
    await expect(page.locator('#copy')).toHaveAttribute('href', '#' + id)
    await expect(page.locator('#derived')).toHaveAttribute('fill', 'url(#copy)')
    expect(await page.locator('#derived').evaluate(el => getComputedStyle(el).stroke)).toContain('#' + id)
    await expect(page.locator('#svgcontent text')).toHaveText('url(#sky)')
  }
  await check('sky')
  await page.evaluate(() => {
    const canvas = window.svgEditor.svgCanvas
    const gradient = canvas.getSvgContent().getElementById('sky')
    canvas.changeSelectedAttribute('id', 'sunset', [gradient])
  })
  await check('sunset')
  await page.evaluate(() => window.svgEditor.svgCanvas.undoMgr.undo())
  await check('sky')
  await page.evaluate(() => window.svgEditor.svgCanvas.undoMgr.redo())
  await check('sunset')
  await setSvgSource(page, await page.evaluate(() => window.svgEditor.svgCanvas.getSvgString()))
  await check('sunset')
  await expect(page.locator('#svgcontent linearGradient')).toHaveCount(2)
})
