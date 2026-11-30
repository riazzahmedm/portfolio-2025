// Regenerates the app icons from public/shop-logo.png (a white stamp on transparent).
// Run by hand when the logo changes: node scripts/generate-icons.mjs
// Uses sharp locally only. Never import sharp in a request path (it crashes on Vercel in this project).
import sharp from 'sharp'

const BG = { r: 5, g: 4, b: 4, alpha: 1 }      // the site's near-black
const LOGO = 'public/shop-logo.png'

/** The stamp, tilted like on the site, centred on a dark square. `fill` is how tall the stamp is, as a share of the square. */
async function icon(size, fill, out) {
  const logoH = Math.round(size * fill)
  const logo = await sharp(LOGO).rotate(-9, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).resize({ height: logoH, fit: 'inside' }).toBuffer()
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(out)
  console.log('wrote', out)
}

await icon(192, 0.74, 'public/icons/icon-192.png')
await icon(512, 0.74, 'public/icons/icon-512.png')
await icon(512, 0.56, 'public/icons/icon-maskable-512.png')   // maskable: keep the art inside the central safe zone
await icon(180, 0.74, 'app/apple-icon.png')                    // iOS home screen (Next links it automatically)
