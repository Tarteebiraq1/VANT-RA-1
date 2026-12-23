// Six concept studies. Every number below is read from the 3D models in /studio, not from a real building.
export interface Shot { img: string; alt: string; cap?: string; pos?: string }
export interface Project {
  slug: string; no: string; name: string; kind: string; ground: 'dark' | 'light'; lead: string; concept: [string, string];
  card: { img: string; alt: string; swap: string; pos?: string }; hero: Shot;
  facts: [string, string][];
  aerial: Shot; exterior: Shot[]; compare: { a: string; b: string; la: string; lb: string; alt: string };
  weather: { img: string; label: string }[]; weatherNote: string;
  stage: { id: string; intro: string; floors: boolean };
  plan: { id: string; title: string; note: string }; section?: Shot & { note: string };
  interior: Shot[]; interiorNote: string; residence: { title: string; note: string; rows: [string, string][] };
}

export const projects: Project[] = [
  {
    slug: 'the-grand-residence', no: '01', name: 'The Grand Residence', kind: 'Residential skyscraper', ground: 'dark',
    lead: 'Four residences turn around one core. Each arm of the tower stops at its own height, so the building climbs to its crown in steps.',
    concept: [
      'The plan is a pinwheel. Every residence takes a full side of the tower and a corner, which gives each one light from two directions and a loggia cut out of its outer edge.',
      'Limestone piers run unbroken from the lobby to the crown. Three open garden floors interrupt them, and after dark the light starts from those gardens and washes up the stone.',
    ],
    card: { img: 'c_sunset', alt: 'The Grand Residence at sunset, a stepped limestone tower above a hazy city', swap: 'c_night' },
    hero: { img: 'g_hero', alt: 'The Grand Residence at dusk with its windows lit, rising over the city skyline', pos: '66% 40%' },
    facts: [['Storeys', '62'], ['Roof level', '+237.6 m'], ['Residences per floor', '4, one on each arm'], ['Arms end at', '62, 56, 50 and 42 storeys'], ['Garden floors', '3'], ['Status', 'Concept study']],
    aerial: { img: 'g_aerial', alt: 'Aerial view at dusk: the tower in its park, streets and river beyond', cap: 'The tower stands alone in a city park, so all four façades keep their view.' },
    exterior: [
      { img: 'g_plaza', alt: 'The tower base at dusk seen across the reflecting pool', cap: 'Arrival across the reflecting pool' },
      { img: 'g_detail', alt: 'Corner loggias and limestone piers in close-up, lit from inside', cap: 'Corner loggias, one per residence' },
      { img: 'g_crown', alt: 'The raked limestone crown in golden-hour light above the city', cap: 'The crown at golden hour' },
      { img: 'g_podium', alt: 'The lit podium, canopy and lawns from above', cap: 'Podium, canopy and lawns' },
    ],
    compare: { a: 'c_morning', b: 'c_night', la: 'Morning', lb: 'Night', alt: 'The Grand Residence from the same viewpoint' },
    weather: [{ img: 'c_golden', label: 'Golden hour' }, { img: 'c_sunset', label: 'Sunset' }, { img: 'c_rain', label: 'Rain' }, { img: 'c_cloudy', label: 'Cloud' }],
    weatherNote: 'One camera, one model. Only the sky, the wetness of the ground and the lamps change.',
    stage: { id: 'grand', intro: 'Turn the tower, choose a floor and a residence, then walk in through the window.', floors: true },
    plan: { id: 'grand', title: 'Typical floor', note: 'Four residences of 24 by 12 metres around a 12 metre core.' },
    section: { img: 'g_section', alt: 'Cutaway drawing through the full height of the tower', note: 'Cut through the core and two arms. The dark bands are the garden floors.' },
    interior: [{ img: 'g_living', alt: 'Living room at dusk with the city through full-height glass', cap: 'Living room, level 41' }, { img: 'g_study', alt: 'Study with a lit walnut bookcase', cap: 'Study' }],
    interiorNote: 'Dark oak, walnut and travertine, tuned for evening light.',
    residence: { title: 'Residence A', note: 'South-west arm, any floor up to level 62.', rows: [['Footprint', '24 × 12 m'], ['Living and dining', '13.8 × 7.7 m'], ['Main bedroom', '5.8 × 6.6 m'], ['Loggia', '3 × 3 m'], ['Clear height', '3.3 m']] },
  },
  {
    slug: 'azure-living', no: '02', name: 'Azure Living', kind: 'Waterfront residences', ground: 'light',
    lead: 'Three stepped houses on a coastal shelf. Each floor slides back from the one below, and the roof it leaves behind becomes a garden with its own pool.',
    concept: [
      'The section came first. Setting every level back by about three metres gives each home open sky above its terrace and nothing but water in front of it.',
      'The slab edges are drawn as long waves that shift from floor to floor. Under them the soffits are timber, so the houses look warm from the sea and white from the air.',
    ],
    card: { img: 'a_hero', alt: 'Azure Living seen from the sea: white terraces, palms and a long infinity pool', swap: 'a_night' },
    hero: { img: 'a_hero', alt: 'Three stepped white houses above a beach and turquoise water', pos: '50% 55%' },
    facts: [['Houses', '3'], ['Floors', '5 and 6'], ['Shared pool', '47 × 9 m'], ['Terrace pools', 'One on every upper level'], ['Setback per floor', '3.15 m'], ['Status', 'Concept study']],
    aerial: { img: 'a_aerial', alt: 'Aerial view of the three houses, the beach and the reef colours', cap: 'The houses turn slightly to follow the shoreline.' },
    exterior: [
      { img: 'a_pool', alt: 'Infinity pool running into the horizon, loungers and parasols to one side', cap: 'The shared pool' },
      { img: 'a_front', alt: 'Curved terraces with timber soffits above the turquoise pool at golden hour', cap: 'Terraces at golden hour' },
      { img: 'a_golden', alt: 'The three houses in late sun', cap: 'Late sun' },
    ],
    compare: { a: 'a_hero', b: 'a_night', la: 'Day', lb: 'Night', alt: 'Azure Living from the sea' },
    weather: [{ img: 'a_hero', label: 'Clear' }, { img: 'a_golden', label: 'Golden hour' }, { img: 'a_rain', label: 'Rain' }, { img: 'a_night', label: 'Dusk' }],
    weatherNote: 'The sea, the wet stone and the pool lighting all respond to the same sky.',
    stage: { id: 'azure', intro: 'Orbit the shoreline and move the sun to see which terraces keep their shade.', floors: false },
    plan: { id: 'azure', title: 'Terrace level', note: 'Third floor of the centre house: three residences behind one continuous terrace.' },
    section: { img: 'a_section', alt: 'Cross-section through the centre house, the pool and the beach', note: 'Each floor steps back from the sea. The pool sits at the edge of the shelf.' },
    interior: [{ img: 'a_living', alt: 'Bright living room open to the sea', cap: 'Living room' }, { img: 'a_bed', alt: 'Bedroom with a sea horizon', cap: 'Main bedroom' }],
    interiorNote: 'Pale limestone, oak and linen. Nothing in the room is darker than the water.',
    residence: { title: 'Terrace residence', note: 'Behind the full width of glass, every main room faces south to the sea.', rows: [['Living and dining', '13.8 × 7.7 m'], ['Main bedroom', '5.8 × 6.6 m'], ['Terrace depth', '3 m plus garden'], ['Clear height', '3.3 m']] },
  },
  {
    slug: 'the-horizon', no: '03', name: 'The Horizon', kind: 'High-rise tower', ground: 'dark',
    lead: 'A rounded triangle that turns 1.9 degrees on every floor. By the top it has moved through 125 degrees, and no two levels are alike.',
    concept: [
      'Each floor is wrapped in a white ribbon that is parapet, sunshade and balcony at once. It swells where the terrace needs privacy and thins to a line where the view should win.',
      'The glass sits two metres behind the ribbon, so the tower shades itself for most of the day and glows between the bands once the sun is low.',
    ],
    card: { img: 'h_hero', alt: 'The Horizon at dawn, a twisting white tower above a city in mist', swap: 'h_night', pos: '38% 50%' },
    hero: { img: 'h_hero', alt: 'The Horizon at dawn, standing out of a layer of mist', pos: '40% 50%' },
    facts: [['Storeys', '66'], ['Height', '264 m'], ['Turn per floor', '1.9°'], ['Turn in total', '125°'], ['Residences per floor', '3'], ['Status', 'Concept study']],
    aerial: { img: 'h_aerial', alt: 'High aerial view of the twisting tower with streets dissolving in mist', cap: 'From above, the turn of the plan is visible in the silhouette.' },
    exterior: [
      { img: 'h_detail', alt: 'Ribbon balconies in close-up at dawn', cap: 'Ribbons at the upper levels' },
      { img: 'h_base', alt: 'Looking up the tower from the street on a clear day', cap: 'From the street' },
      { img: 'h_day', alt: 'The tower in full daylight', cap: 'Midday' },
    ],
    compare: { a: 'h_day', b: 'h_night', la: 'Day', lb: 'Night', alt: 'The Horizon from the same viewpoint' },
    weather: [{ img: 'h_hero', label: 'Dawn mist' }, { img: 'h_day', label: 'Clear' }, { img: 'h_rain', label: 'Rain' }, { img: 'h_night', label: 'Night' }],
    weatherNote: 'Mist is computed from the position of every surface, so it settles in the streets and leaves the tower clear.',
    stage: { id: 'horizon', intro: 'Follow the ribbon up the tower and stop at any floor.', floors: true },
    plan: { id: 'horizon', title: 'Level 33, and the floors around it', note: 'The solid outline is level 33. The fine lines are the ground, 16th, 50th and top floors.' },
    section: { img: 'h_section', alt: 'Cutaway through the full height of the twisting tower', note: 'The core stays straight while every slab turns around it.' },
    interior: [{ img: 'h_living', alt: 'Living room in morning light above the city', cap: 'Living room' }, { img: 'h_bath', alt: 'Marble bathroom with a freestanding tub at the window', cap: 'Main bathroom' }],
    interiorNote: 'An interior study in white oak, plaster and pale marble.',
    residence: { title: 'Ribbon residence', note: 'A third of the floor, with terrace along its whole curved edge.', rows: [['Glass line', 'About 40 m, curved'], ['Terrace', '2 m deep, full length'], ['Clear height', '3.3 m']] },
  },
  {
    slug: 'verde-estates', no: '04', name: 'Verde Estates', kind: 'Residential compound', ground: 'light',
    lead: 'Ten villas, four garden apartment houses and a club, set around one lake. The landscape was laid out first and the buildings were placed inside it.',
    concept: [
      'One lane circles the estate and stays outside it. Everything within the ring is reached on foot, along gravel paths that lead to the water.',
      'Villas turn their gardens to the lake and keep fieldstone walls to the lane. The taller apartment houses stand to the north and east, clear of the gardens.',
    ],
    card: { img: 'v_hero', alt: 'Aerial view of Verde Estates: villas and apartment houses around a lake', swap: 'v_night' },
    hero: { img: 'v_hero', alt: 'The whole estate from the air in morning light', pos: '50% 50%' },
    facts: [['Villas', '10'], ['Apartment houses', '4, six floors each'], ['Club', 'Two pools, two tennis courts'], ['Inner paths', '8, all car-free'], ['Status', 'Concept study']],
    aerial: { img: 'v_plan', alt: 'The estate seen from directly above', cap: 'The estate from directly above.' },
    exterior: [
      { img: 'v_villa', alt: 'A villa at dusk with its pool and lit living room', cap: 'Villa and garden at dusk' },
      { img: 'v_lake', alt: 'The lake at golden hour with the pavilion and apartment houses beyond', cap: 'The lake pavilion' },
      { img: 'v_bars', alt: 'Garden apartment house with timber screens and planted balconies', cap: 'Garden apartments' },
    ],
    compare: { a: 'v_hero', b: 'v_night', la: 'Day', lb: 'Dusk', alt: 'Verde Estates from the air' },
    weather: [{ img: 'v_hero', label: 'Morning' }, { img: 'v_golden', label: 'Golden hour' }, { img: 'v_rain', label: 'Rain' }, { img: 'v_night', label: 'Dusk' }],
    weatherNote: 'Seeing the estate in rain is as useful as seeing it in sun: it shows where water, light and people collect.',
    stage: { id: 'verde', intro: 'Fly the estate, then drop to a villa garden or the edge of the lake.', floors: false },
    plan: { id: 'verde', title: 'Masterplan', note: 'Lane outside, footpaths inside, water in the middle.' },
    section: { img: 'v_section', alt: 'Cross-section through a villa and its garden', note: 'Villa section: living rooms open to the garden, bedrooms cantilever above the terrace.' },
    interior: [{ img: 'v_living', alt: 'Living room opening to trees and the lake', cap: 'Living room' }, { img: 'v_kitchen', alt: 'Oak kitchen with a travertine island', cap: 'Kitchen' }],
    interiorNote: 'Oak, stacked stone and moss green, taken from the view outside.',
    residence: { title: 'Lake villa', note: 'Two floors, garden to the lake, walls to the lane.', rows: [['Ground floor', 'Living, kitchen, terrace, pool'], ['Upper floor', 'Bedrooms in a timber volume'], ['Pool', '13 × 3.6 m']] },
  },
  {
    slug: 'the-signature', no: '05', name: 'The Signature', kind: 'Apartment interiors', ground: 'light',
    lead: 'One residence, furnished to the last lamp. It exists only as a model, and you can walk through all of it.',
    concept: [
      'The plan is a single long room with quieter rooms at each end. Living, dining and kitchen share 14 metres of glass; the bedroom and bath have a façade of their own.',
      'Four materials do the work: oak underfoot, walnut for anything you touch, travertine where the room needs weight, and white marble where there is water.',
    ],
    card: { img: 's_day', alt: 'Living room of The Signature in afternoon sun with a city view', swap: 's_night' },
    hero: { img: 's_day', alt: 'The living room in afternoon sun, looking out over the city', pos: '50% 60%' },
    facts: [['Footprint', '24 × 12 m'], ['Rooms', 'Living, dining, kitchen, bedroom, bath, study'], ['Glass', '35 m of façade on two sides'], ['Clear height', '3.3 m'], ['Status', 'Concept study']],
    aerial: { img: 's_top', alt: 'The furnished residence from directly above with the ceiling removed', cap: 'The residence with its ceiling lifted off.' },
    exterior: [
      { img: 's_living', alt: 'Living room towards the travertine wall', cap: 'Travertine wall and media bench' },
      { img: 's_sofa', alt: 'Seating group with marble table and curved armchair', cap: 'Seating group' },
      { img: 's_stone', alt: 'Marble island and walnut joinery in close-up', cap: 'Marble island, walnut joinery' },
    ],
    compare: { a: 's_day', b: 's_night', la: 'Afternoon', lb: 'Night', alt: 'The living room from the same viewpoint' },
    weather: [{ img: 's_day', label: 'Sun' }, { img: 's_rain', label: 'Overcast' }, { img: 's_night', label: 'Night' }],
    weatherNote: 'Lamps, daylight and reflections in the glass are balanced again for each condition.',
    stage: { id: 'signature', intro: 'Start from above, then step inside and look around. Drag to turn your head.', floors: false },
    plan: { id: 'signature', title: 'Residence plan', note: 'Dimensions in metres, taken from the model.' },
    section: { img: 's_doll', alt: 'Cutaway model of the furnished residence from above', note: 'The whole residence in one cutaway: every wall, lamp and chair is part of the same model.' },
    interior: [{ img: 's_kitchen', alt: 'Kitchen with marble island and brass pendants', cap: 'Kitchen' }, { img: 's_bed', alt: 'Bedroom with a channelled headboard and city view', cap: 'Main bedroom' }, { img: 's_bath', alt: 'Freestanding tub by the window', cap: 'Bath' }, { img: 's_bednight', alt: 'The bedroom at night by lamplight', cap: 'Bedroom, night' }],
    interiorNote: 'Every room is lit by the same sun, so the time of day agrees from one picture to the next.',
    residence: { title: 'Room by room', note: 'Clear dimensions, wall to wall.', rows: [['Living and dining', '13.8 × 7.7 m'], ['Kitchen', '6.3 × 4.0 m'], ['Main bedroom', '5.8 × 6.6 m'], ['Bath', '3.0 × 6.6 m'], ['Study', '6.4 × 3.9 m'], ['Loggia', '3.0 × 3.0 m']] },
  },
  {
    slug: 'noir-tower', no: '06', name: 'Noir Tower', kind: 'Residential tower', ground: 'dark',
    lead: 'A black prism with one seam of light, drawn from the pavement to the crown. It was designed for the weather most renderings avoid.',
    concept: [
      'Eight façades lean in and out as they rise, so the tower catches the city differently from every street. Metal blades stand every 75 centimetres and hide the glass from below.',
      'The seam is the only decoration. On a wet night it doubles in the paving, and the entrance needs no sign.',
    ],
    card: { img: 'n_hero', alt: 'Noir Tower in the rain at night, a single line of light running up its black façade', swap: 'n_day', pos: '36% 50%' },
    hero: { img: 'n_hero', alt: 'Noir Tower in heavy rain with the city lit behind it', pos: '38% 50%' },
    facts: [['Residential floors', '40'], ['Height', '182 m'], ['Façades', '8, all inclined'], ['Blade spacing', '75 cm'], ['Seam of light', 'Pavement to crown'], ['Status', 'Concept study']],
    aerial: { img: 'n_aerial', alt: 'Noir Tower from the air at night in rain', cap: 'From the air the seam crosses the roof and comes down the other side.' },
    exterior: [
      { img: 'n_entry', alt: 'The entrance at night, light reflected in wet paving', cap: 'Entrance, wet paving' },
      { img: 'n_up', alt: 'Looking up the seam of light from the plaza', cap: 'The seam from below' },
      { img: 'n_detail', alt: 'Metal blades and the light seam in close-up', cap: 'Blades and seam' },
    ],
    compare: { a: 'n_day', b: 'n_night', la: 'Overcast', lb: 'Night', alt: 'Noir Tower from the same viewpoint' },
    weather: [{ img: 'n_hero', label: 'Rain' }, { img: 'n_night', label: 'Clear night' }, { img: 'n_day', label: 'Overcast' }],
    weatherNote: 'Rain changes three things at once: the air, the ground and the way light travels between them.',
    stage: { id: 'noir', intro: 'It is raining when you arrive. Clear the sky, or bring the sun up.', floors: true },
    plan: { id: 'noir', title: 'Level 22, with the ground and roof outlines', note: 'Two residences per floor. The dashed lines show how far the façades lean.' },
    section: { img: 'n_section', alt: 'Cutaway through the full height of Noir Tower', note: 'The roof slope is also the slope of the penthouse ceiling.' },
    interior: [{ img: 'n_living', alt: 'Dark living room with the lit city beyond', cap: 'Living room' }, { img: 'n_bath', alt: 'Black stone bathroom with a white tub', cap: 'Bath' }],
    interiorNote: 'Black stone, ebony and very little light, so the city does the rest.',
    residence: { title: 'Half-floor residence', note: 'Two per floor, divided by the core.', rows: [['Outlook', 'Three sides'], ['Façade', 'Inclined glass behind blades'], ['Clear height', '3.3 m']] },
  },
];
export const next = (slug: string) => projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
