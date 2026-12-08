// Artwork archetypes are navigation motifs. The underlying exhibit record keeps
// its original ID, sources and scientific/fictional classification.
const chapters = ['giant','armillary','tidal','lunar','skiff','gate','star','crown','saucer','relay'];
const sequence = ['relay','tidal','armillary','skiff','crown','lunar','saucer','giant','gate','star','skiff'];
const signatures = {
  'starseeds-arcturian':'giant','starseeds-pleiadian':'skiff','starseeds-sirian':'saucer',
  'starseeds-lyran':'crown','starseeds-vega':'tidal','starseeds-orion':'skiff',
  'starseeds-zeta-reticuli':'gate','starseeds-andromedan':'armillary','starseeds-mintakan':'tidal',
  'earth-interior-outer-core':'relay','earth-interior-inner-core':'star','earth-interior-lower-mantle':'crown',
  'encounters-blue-book':'saucer','encounters-nasa-uap':'relay','encounters-contact-story':'crown',
  'outer-lands-echo-plateau':'relay','agartha-sun':'star','antarctica-surface':'lunar',
  'agartha-gates':'gate','outer-lands-glass-coast':'crown',
};
export const families={giant:'planet',tidal:'planet',lunar:'planet',star:'planet',skiff:'spacecraft',relay:'spacecraft',saucer:'spacecraft',armillary:'relic',gate:'relic',crown:'relic'};
export function archetypeFor(id,index) {return signatures[id]||chapters[index]||sequence[(index+Math.floor(index/8)*3)%sequence.length];}
