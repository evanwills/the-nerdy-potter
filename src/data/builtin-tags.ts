import type {Tag, TagCategory} from '../types/models.ts';

interface SeedTag {
  id: string;
  name: string;
  category: TagCategory;
}

const BUILTIN_TAG_SEEDS: SeedTag[] = [
  // Forming
  {id: 'tag-forming-wheel-thrown', name: 'Wheel Thrown', category: 'Forming'},
  {id: 'tag-forming-handbuilt', name: 'Handbuilt', category: 'Forming'},
  {id: 'tag-forming-coil-built', name: 'Coil Built', category: 'Forming'},
  {id: 'tag-forming-slab-built', name: 'Slab Built', category: 'Forming'},
  {id: 'tag-forming-pinch-pot', name: 'Pinch Pot', category: 'Forming'},
  {id: 'tag-forming-slip-cast', name: 'Slip Cast', category: 'Forming'},
  {id: 'tag-forming-extruded', name: 'Extruded', category: 'Forming'},
  {id: 'tag-forming-altered', name: 'Altered Form', category: 'Forming'},
  {id: 'tag-forming-trimmed', name: 'Trimmed', category: 'Forming'},
  {id: 'tag-forming-carved', name: 'Carved', category: 'Forming'},
  {id: 'tag-forming-fluted', name: 'Fluted', category: 'Forming'},

  // Clay Body
  {id: 'tag-clay-stoneware', name: 'Stoneware', category: 'Clay Body'},
  {id: 'tag-clay-porcelain', name: 'Porcelain', category: 'Clay Body'},
  {id: 'tag-clay-earthenware', name: 'Earthenware', category: 'Clay Body'},
  {id: 'tag-clay-terracotta', name: 'Terracotta', category: 'Clay Body'},
  {id: 'tag-clay-speckled', name: 'Speckled Clay', category: 'Clay Body'},
  {id: 'tag-clay-dark-iron', name: 'Dark / Iron-Rich', category: 'Clay Body'},
  {id: 'tag-clay-grogged', name: 'Grogged', category: 'Clay Body'},
  {id: 'tag-clay-bmix', name: 'B-Mix', category: 'Clay Body'},
  {id: 'tag-clay-wild', name: 'Wild / Local Clay', category: 'Clay Body'},
  {id: 'tag-clay-paper', name: 'Paper Clay', category: 'Clay Body'},

  // Firing
  {id: 'tag-firing-electric', name: 'Electric Kiln', category: 'Firing'},
  {id: 'tag-firing-gas', name: 'Gas Kiln', category: 'Firing'},
  {id: 'tag-firing-oxidation', name: 'Oxidation', category: 'Firing'},
  {id: 'tag-firing-reduction', name: 'Reduction', category: 'Firing'},
  {id: 'tag-firing-bisque', name: 'Bisque', category: 'Firing'},
  {id: 'tag-firing-earthenware', name: 'Earthenware', category: 'Firing'},
  {id: 'tag-firing-mid-fire', name: 'Midfire', category: 'Firing'},
  {id: 'tag-firing-stoneware', name: 'Stoneware', category: 'Firing'},
  {id: 'tag-firing-slow-cool', name: 'Slow Cool', category: 'Firing'},
  {id: 'tag-firing-wood', name: 'Wood Fired', category: 'Firing'},
  {id: 'tag-firing-soda', name: 'Soda Fired', category: 'Firing'},
  {id: 'tag-firing-raku', name: 'Raku', category: 'Firing'},
  {id: 'tag-firing-onglaze', name: 'Onglaze', category: 'Firing'},
  {id: 'tag-firing-lustre', name: 'Lustre', category: 'Firing'},
  {id: 'tag-firing-china-paint', name: 'China paint', category: 'Firing'},

  // Glaze & Surface
  {id: 'tag-surface-glossy', name: 'Glossy', category: 'Glaze & Surface'},
  {id: 'tag-surface-satin', name: 'Satin Matte', category: 'Glaze & Surface'},
  {id: 'tag-surface-matte', name: 'Matte', category: 'Glaze & Surface'},
  {id: 'tag-surface-celadon', name: 'Celadon', category: 'Glaze & Surface'},
  {id: 'tag-surface-tenmoku', name: 'Tenmoku', category: 'Glaze & Surface'},
  {id: 'tag-surface-shino', name: 'Shino', category: 'Glaze & Surface'},
  {id: 'tag-surface-ash', name: 'Ash Glaze', category: 'Glaze & Surface'},
  {id: 'tag-surface-crystalline', name: 'Crystalline', category: 'Glaze & Surface'},
  {id: 'tag-surface-slip', name: 'Slip / Engobe', category: 'Glaze & Surface'},
  {id: 'tag-surface-underglaze', name: 'Underglaze', category: 'Glaze & Surface'},
  {id: 'tag-surface-oxide-wash', name: 'Oxide Wash', category: 'Glaze & Surface'},
  {id: 'tag-surface-sgraffito', name: 'Sgraffito', category: 'Glaze & Surface'},
  {id: 'tag-surface-mishima', name: 'Mishima', category: 'Glaze & Surface'},
  {id: 'tag-surface-raw-clay', name: 'Raw / Un-glazed', category: 'Glaze & Surface'},
  {id: 'tag-surface-dipped', name: 'Dipped', category: 'Glaze & Surface'},
  {id: 'tag-surface-brushed', name: 'Brushed', category: 'Glaze & Surface'},
  {id: 'tag-surface-sprayed', name: 'Sprayed', category: 'Glaze & Surface'},
  {id: 'tag-surface-wax-resist', name: 'Wax Resist', category: 'Glaze & Surface'},

  // Vessel Form
  {id: 'tag-form-mug', name: 'Mug / Cup', category: 'Vessel Form'},
  {id: 'tag-form-bowl', name: 'Bowl', category: 'Vessel Form'},
  {id: 'tag-form-plate', name: 'Plate / Platter', category: 'Vessel Form'},
  {id: 'tag-form-vase', name: 'Vase', category: 'Vessel Form'},
  {id: 'tag-form-teapot', name: 'Teapot', category: 'Vessel Form'},
  {id: 'tag-form-pitcher', name: 'Pitcher / Jug', category: 'Vessel Form'},
  {id: 'tag-form-jar', name: 'Lidded Jar', category: 'Vessel Form'},
  {id: 'tag-form-planter', name: 'Planter', category: 'Vessel Form'},
  {id: 'tag-form-sculpture', name: 'Sculpture', category: 'Vessel Form'},
  {id: 'tag-form-test-tile', name: 'Test Tile', category: 'Vessel Form'},

  // Observations & Defects
  {id: 'tag-obs-food-safe', name: 'Food Safe', category: 'Observations & Defects'},
  {id: 'tag-obs-crazing', name: 'Crazing', category: 'Observations & Defects'},
  {id: 'tag-obs-shivering', name: 'Shivering', category: 'Observations & Defects'},
  {id: 'tag-obs-crawling', name: 'Crawling', category: 'Observations & Defects'},
  {id: 'tag-obs-pinholing', name: 'Pinholing', category: 'Observations & Defects'},
  {id: 'tag-obs-blistering', name: 'Blistering', category: 'Observations & Defects'},
  {id: 'tag-obs-running', name: 'Glaze Run', category: 'Observations & Defects'},
  {id: 'tag-obs-warped', name: 'Warped', category: 'Observations & Defects'},
  {id: 'tag-obs-s-crack', name: 'S-Crack', category: 'Observations & Defects'},
  {id: 'tag-obs-dunting', name: 'Dunting', category: 'Observations & Defects'},
  {id: 'tag-obs-breaking', name: 'Nice Breaking', category: 'Observations & Defects'},
  {id: 'tag-obs-repeatable', name: 'Repeatable Winner', category: 'Observations & Defects'},
];

const SEED_TIMESTAMP = '2026-01-01T00:00:00.000Z';

export function createBuiltInTags(): Tag[] {
  return BUILTIN_TAG_SEEDS.map((seed) => ({
    ...seed,
    isBuiltIn: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }));
}
