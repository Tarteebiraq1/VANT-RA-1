// Camera positions are metres in the model's own axes: x east, y north, z up.
export const MODELS = {
  grand: {
    model: 'grand', trees: true, floors: true, radius: 27, fov: 30, near: 90, far: 700, shadow: 190, shadowAt: [0, 0, 90], start: 0, hour: 20.2, up: [0.6, 72.6, 133.8, 191.4],
    views: [
      { name: 'Tower', at: [-276, -378, 150], to: [0, 0, 124], fov: 36 },
      { name: 'Skyline', at: [-480, -330, 400], to: [10, 0, 90], fov: 34 },
      { name: 'Grounds', at: [-78, -104, 12], to: [-2, -8, 26], fov: 42, low: true },
      { name: 'Crown', at: [-104, -122, 268], to: [0, 0, 212], fov: 34 },
    ],
  },
  azure: {
    model: 'azure', trees: true, plane: 'scrub', floors: false, fov: 34, near: 40, far: 420, shadow: 130, shadowAt: [0, 0, 0], start: 0, hour: 16.5, fog: 3200, moon: 2.2,
    views: [
      { name: 'From the sea', at: [-88, -138, 38], to: [2, 0, 12], fov: 34 },
      { name: 'Aerial', at: [-150, -190, 170], to: [4, 0, 4], fov: 34 },
      { name: 'Pool terrace', at: [-31, -19, 8.4], to: [16, -22, 8.2], fov: 50, low: true },
    ],
  },
  horizon: {
    model: 'horizon', floors: true, radius: 27, fov: 30, near: 90, far: 700, shadow: 190, shadowAt: [0, 0, 110], start: 0, hour: 6.8, fog: 1500,
    views: [
      { name: 'Tower', at: [-250, -380, 200], to: [0, 0, 142], fov: 40 },
      { name: 'Aerial', at: [-160, -130, 420], to: [0, 0, 160], fov: 34 },
      { name: 'Ribbons', at: [-74, -92, 176], to: [0, 0, 166], fov: 32 },
      { name: 'Street', at: [-54, -78, 4], to: [0, 0, 52], fov: 50, low: true },
    ],
  },
  verde: {
    model: 'verde', trees: true, floors: false, fov: 34, near: 60, far: 720, shadow: 260, shadowAt: [0, 0, 0], start: 0, hour: 16.8, fog: 3000, moon: 3,
    views: [
      { name: 'Estate', at: [-210, -350, 215], to: [2, -4, 0], fov: 34 },
      { name: 'Plan', at: [0, -40, 660], to: [0, 0, 0], fov: 34 },
      { name: 'Villa garden', at: [-46, -104, 5], to: [-56, -138, 4], fov: 46, low: true },
      { name: 'Lake', at: [34, -34, 6], to: [-14, 40, 6], fov: 46, low: true },
    ],
  },
  noir: {
    model: 'noir', trees: true, floors: true, radius: 24, fov: 30, near: 70, far: 560, shadow: 140, shadowAt: [0, 0, 70], start: 0, hour: 22, fog: 1300, weather: 'rain',
    views: [
      { name: 'Tower', at: [-158, -262, 92], to: [0, 0, 92], fov: 40 },
      { name: 'Aerial', at: [-210, -190, 280], to: [0, 0, 70], fov: 34 },
      { name: 'Entrance', at: [-34, -56, 2.4], to: [2, -6, 22], fov: 54, low: true },
      { name: 'Crown', at: [-70, -92, 186], to: [0, 0, 152], fov: 34 },
    ],
  },
  signature: {
    model: 'residence', meta: false, floors: false, fov: 30, near: 16, far: 80, start: 0, hour: 16.2, fog: 3000,
    views: [
      { name: 'Residence', at: [-19, -29, 27], to: [0, -0.6, 0], fov: 30 },
      { name: 'Plan', at: [0, -3, 52], to: [0, 0, 0], fov: 30 },
      { name: 'Living side', at: [-24, -10, 15], to: [-3, 0, 0.5], fov: 32 },
    ],
  },
};

// Eye points inside the residence, metres from its outer corner. `via` keeps the walk out of the walls.
export const ROOMS = {
  living: { name: 'Living', at: [11.7, 7.3, 1.5], to: [5, 0.9, 1.2] },
  dining: { name: 'Dining', at: [6.6, 6.9, 1.5], to: [1.4, 4.6, 1.15] },
  kitchen: { name: 'Kitchen', at: [6.9, 7.9, 1.5], to: [11, 10.9, 1.2] },
  bedroom: { name: 'Bedroom', at: [14.7, 5.7, 1.5], to: [19.4, 1.4, 1.1], via: [15, 7.4, 1.5] },
  bath: { name: 'Bath', at: [22.3, 4.2, 1.5], to: [21.3, 0.3, 1.05], via: [19.4, 5.1, 1.5] },
  study: { name: 'Study', at: [1.1, 8.4, 1.5], to: [5.4, 11.6, 1.3], via: [5.8, 7.4, 1.5] },
  loggia: { name: 'Loggia', at: [2.4, 2.5, 1.55], to: [-6, -8, 0.6], via: [4.2, 4, 1.5] },
};
