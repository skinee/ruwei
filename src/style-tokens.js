export const style = Object.freeze({
  colors: {
    background:'#080f1c', panel:'#111c2b', surface:'#172638', slice:'#172936',
    grid:'#243a48', vessel:'#B5453D', glia:'#8B6BB5', neuron:'#3F6FB5',
    correct:'#57C98A', error:'#E2695F', warning:'#E2B04A', label:'#9FE8E0',
    text:'#e5f0ee', muted:'#a4bfc2', border:'#344a60',
    lumen:'#351f27', core:'#d6c4e8', highlight:'#f6e9c5', light:'#d4f6ff', ground:'#24364b',
    alloy:'#2b4055', alloyLight:'#45596c', deck:'#132234', abyss:'#0a1726',
    aurora:'#87dfcf', amethyst:'#a8a0dc', coral:'#de8971', gold:'#ecc57b', glass:'#709fb4', suit:'#d5ded4', suitDark:'#283a4c', visor:'#142537', ecoSky:'#182f40', ecoTerrain:'#284450', ecoMoss:'#395b59', ecoPath:'#547576', ecoRiver:'#7d414e', ecoViolet:'#74668f', ecoBranch:'#658f8e', ecoNucleus:'#efb7a2', ecoMembrane:'#7799aa', ecoRock:'#405e6c'
  },
  light:{ hemisphere:.60, key:.91, rim:.46, fill:.19 },
  game:{ exposure:1.03, movementSpeed:5.8, interactionRadius:1.75, cameraZoom:1.22 },
  font:'"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
  motion:{ place:300, collapse:800, shake:150, processing:1800 },
  budget:{ objects:120, triangles:150000, initialMB:8, minFPS:30, maxPixelRatio:1.25 },
  camera:{ width:16.5, elevation:30 },
  platform:{ width:12, depth:8.4 }
});
export function applyStyleTokens(root = document.documentElement) {
  for (const [key,value] of Object.entries(style.colors)) root.style.setProperty('--'+key,value);
  root.style.setProperty('--font',style.font);
  for (const [key,value] of Object.entries(style.motion)) root.style.setProperty('--'+key,value+'ms');
}
