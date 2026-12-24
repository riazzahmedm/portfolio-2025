import type { StyleSpecification } from 'maplibre-gl'
import { MODE_KEYS, MODES, type Mode } from '@/lib/travel-core'

function lineLayers(source: string, m: Mode, k: number) {
  const o = MODES[m], base = { type:'line', source, filter:['==',['get','mode'],m], layout:{ 'line-cap': o.dash ? 'round' : 'butt', 'line-join':'round' } }
  const paint: Record<string, unknown> = { 'line-color':o.color, 'line-width':o.width*k }
  if (o.dash) paint['line-dasharray'] = [...o.dash]
  const out = [{ ...base, id:source+'-'+m, paint }]
  if ('ties' in o) out.push({ ...base, id:source+'-'+m+'-ties', paint:{ 'line-color':o.color, 'line-width':7*k, 'line-dasharray':[.18,1.1] } })
  return out
}

const OFM = 'https://tiles.openfreemap.org'
const graticule = () => {
  const f: GeoJSON.Feature[] = [], line = (c: number[][]) => f.push({ type:'Feature', geometry:{ type:'LineString', coordinates:c }, properties:{} })
  for (let lng = -180; lng < 180; lng += 20) line(Array.from({length:33}, (_,i) => [lng, -80 + i*5]))
  for (let lat = -60; lat <= 60; lat += 20) line(Array.from({length:73}, (_,i) => [-180 + i*5, lat]))
  return { type:'FeatureCollection' as const, features:f }
}
const label = (id: string, filterExpr: unknown, size: unknown, extra = {}, paint = {}, layer = 'place') => ({
  id, type:'symbol', source:'omt', 'source-layer':layer, filter:filterExpr,
  layout:{ 'text-field':['coalesce',['get','name:en'],['get','name:latin'],['get','name']], 'text-font':['Noto Sans Italic'], 'text-size':size, ...extra },
  paint:{ 'text-color':'#4a3522', 'text-halo-color':'rgba(240,228,198,.85)', 'text-halo-width':1.2, ...paint },
})
/** Parchment land, washed sea, inked coast, sepia hills; the routes drawn on top. */
export const ATLAS_STYLE = {
  version:8, projection:{ type:'globe' }, glyphs: OFM + '/fonts/{fontstack}/{range}.pbf',
  sources:{
    omt:{ type:'vector', url: OFM + '/planet' },
    dem:{ type:'raster-dem', tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding:'terrarium', tileSize:256, maxzoom:12 },
    hills:{ type:'raster-dem', tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding:'terrarium', tileSize:256, maxzoom:12 },
    grid:{ type:'geojson', data: graticule() },
    routes:{ type:'geojson', data:{ type:'FeatureCollection' as const, features:[] } },
    live:{ type:'geojson', data:{ type:'FeatureCollection' as const, features:[] } },
  },
  layers:[
    { id:'paper', type:'background', paint:{ 'background-color':'#ebdcb6' } },
    { id:'wood', type:'fill', source:'omt', 'source-layer':'landcover', filter:['==',['get','class'],'wood'], paint:{ 'fill-color':'#a9a86a', 'fill-opacity':.32 } },
    { id:'sand', type:'fill', source:'omt', 'source-layer':'landcover', filter:['==',['get','class'],'sand'], paint:{ 'fill-color':'#dcbc7c', 'fill-opacity':.55 } },
    { id:'ice', type:'fill', source:'omt', 'source-layer':'landcover', filter:['==',['get','class'],'ice'], paint:{ 'fill-color':'#fbf7ea', 'fill-opacity':.85 } },
    { id:'shade', type:'hillshade', source:'hills', paint:{ 'hillshade-exaggeration':.6, 'hillshade-shadow-color':'#6d4c2c', 'hillshade-highlight-color':'#fff6dc', 'hillshade-accent-color':'#8a6a42' } },
    { id:'water', type:'fill', source:'omt', 'source-layer':'water', paint:{ 'fill-color':'#a7c0b4' } },
    { id:'wash', type:'line', source:'omt', 'source-layer':'water', paint:{ 'line-color':'#5f8a80', 'line-width':9, 'line-blur':7, 'line-opacity':.45 } },
    { id:'coast', type:'line', source:'omt', 'source-layer':'water', paint:{ 'line-color':'#3f4d40', 'line-width':.9, 'line-opacity':.85 } },
    { id:'river', type:'line', source:'omt', 'source-layer':'waterway', minzoom:5, paint:{ 'line-color':'#5f8a80', 'line-width':1.1 } },
    { id:'grid', type:'line', source:'grid', paint:{ 'line-color':'#6b4f30', 'line-width':.6, 'line-opacity':.3 } },
    { id:'border', type:'line', source:'omt', 'source-layer':'boundary', filter:['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1]], paint:{ 'line-color':'#8c3b2c', 'line-width':1, 'line-dasharray':[3,2], 'line-opacity':.75 } },
    { id:'road', type:'line', source:'omt', 'source-layer':'transportation', minzoom:8, filter:['match',['get','class'],['primary','trunk','motorway','path','track'],true,false], paint:{ 'line-color':'#7a4b2a', 'line-width':.8, 'line-dasharray':[2,2], 'line-opacity':.7 } },
    ...MODE_KEYS.flatMap(m => lineLayers('routes', m, 1)),
    ...MODE_KEYS.flatMap(m => lineLayers('live', m, 1.8)),
    label('oceans', ['==',['get','class'],'ocean'], 15, { 'text-letter-spacing':.3 }, { 'text-color':'#2f5a52', 'text-halo-width':0 }, 'water_name'),
    label('countries', ['==',['get','class'],'country'], ['interpolate',['linear'],['zoom'],1,11,6,20], { 'text-transform':'uppercase', 'text-letter-spacing':.22, 'text-max-width':7 }),
    { ...label('cities', ['match',['get','class'],['city','town'],true,false], 13), minzoom:5 },
    { ...label('villages', ['==',['get','class'],'village'], 12), minzoom:9.5 },
  ],
} as unknown as StyleSpecification
