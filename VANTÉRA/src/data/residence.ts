// The furnished residence: same coordinates as the 3D model (metres, origin at the outer corner, x along the long façade).
export const W = 23.2, D = 12;
export const walls: [number, number, number, number][] = [ // x0, x1, y0, y1
  [13.9, 14.1, 0, 6.6], [13.9, 14.55, 6.6, 6.8], [15.55, 23.2, 6.6, 6.8], [19.9, 20.05, 0, 4.6], [19.9, 20.05, 5.7, 6.6], [6.4, 6.55, 7.8, 12], [0, 5.2, 7.75, 7.9], [12.9, 13.05, 9.2, 12], [15.4, 15.55, 8.2, 12], [15.4, 23.2, 8.1, 8.25], [18, 18.12, 8.2, 12], [0, 23.3, 11.85, 12.05], [23.1, 23.3, 0, 12.05],
];
export const glass: [number, number, number, number][] = [[3, 0, 23.2, 0], [0, 3, 0, 12], [0, 3, 3, 3], [3, 0, 3, 3]];
export const piers = [3, 9, 15, 21];
export interface Room { id: string; name: string; size: string; area: string; poly: [number, number][]; at: [number, number]; img: string; alt: string; note: string }
export const rooms: Room[] = [
  { id: 'living', name: 'Living', size: '7.7 × 7.7 m', area: '59 m²', poly: [[6.2, 0], [13.9, 0], [13.9, 7.8], [6.2, 7.8]], at: [10, 4.1], img: 's_day', alt: 'Living area with a long curved sofa facing the windows', note: 'Oak floor, wool rug, two marble tables. The ceiling raft hides the lamps that light the perimeter.' },
  { id: 'dining', name: 'Dining', size: '6.2 × 4.8 m', area: '30 m²', poly: [[0, 3], [6.2, 3], [6.2, 7.75], [0, 7.75]], at: [3.2, 5.4], img: 's_living', alt: 'View from the dining end towards the travertine wall', note: 'Eight seats under a single brass line. From here the view runs the full 14 metres to the travertine wall.' },
  { id: 'kitchen', name: 'Kitchen', size: '6.3 × 4.0 m', area: '25 m²', poly: [[6.55, 7.8], [12.9, 7.8], [12.9, 11.85], [6.55, 11.85]], at: [9.7, 9.9], img: 's_kitchen', alt: 'Kitchen with a marble island and walnut wall', note: 'One slab of marble folded into an island, walnut to the ceiling, brass where the hand goes.' },
  { id: 'bedroom', name: 'Bedroom', size: '5.8 × 6.6 m', area: '38 m²', poly: [[14.1, 0], [19.9, 0], [19.9, 6.6], [14.1, 6.6]], at: [17, 3.4], img: 's_bed', alt: 'Main bedroom with a channelled headboard and corner view', note: 'The bed faces the skyline. Six wardrobe doors close the wall behind you.' },
  { id: 'bath', name: 'Bath', size: '3.0 × 6.6 m', area: '20 m²', poly: [[20.05, 0], [23.1, 0], [23.1, 6.6], [20.05, 6.6]], at: [21.6, 3.3], img: 's_bath', alt: 'Bathroom with a freestanding tub by the window', note: 'Marble on every surface that meets water, and a tub placed for the view.' },
];
// furniture outlines, just enough to read scale
export const furniture: [number, number, number, number, number?][] = [[7.95, 5.2, 3.9, 1.1, .3], [7.95, 4.0, 1.05, 1.3, .3], [9.7, 3, 1.2, 1.2, .6], [10.8, 2.6, .76, .76, .4], [7.3, 1.8, .85, .85, .4], [7.1, 3.5, .85, .85, .4], [13.35, 1.2, .47, 5], [1.85, 4.97, 3.1, 1.16, .5], [7.4, 8.9, 3.8, 1.05], [6.6, 11.2, 6.25, .64], [17.15, 2.3, 2.3, 2.1, .1], [14.9, 1.1, .85, .85, .4], [15.7, 6.02, 4.2, .56], [20.7, .9, 1.8, .9, .45], [20.1, 2.6, .52, 1.8], [.9, 9.1, 1.8, .75], [4.75, 8.8, .95, 2.2, .3], [.4, 11.48, 5.9, .36], [2.1, 6.15, .5, .5, .1], [2.85, 6.15, .5, .5, .1], [3.55, 6.15, .5, .5, .1], [4.25, 6.15, .5, .5, .1], [2.1, 4.43, .5, .5, .1], [2.85, 4.43, .5, .5, .1], [3.55, 4.43, .5, .5, .1], [4.25, 4.43, .5, .5, .1]];
