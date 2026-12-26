/* Measure Up: the things and how tall they really are, in meters. The heights are only
   for working out who guessed best. Players never see them; they judge by eye.
   Buildings are measured to their highest point, animals to the top of the drawing's
   pose as a grown adult, mountains above sea level. Everything is rounded.
   Each entry: [drawing in measure-art.js, name, height]. */
(function (root) {
  'use strict';
  const THINGS = [
    // Pocket size
    ['die', 'a board game die', 0.016], ['coin', 'a quarter', 0.0243], ['golfball', 'a golf ball', 0.0427], ['battery', 'an AA battery', 0.0505],
    ['egg', 'an egg', 0.057], ['tennisball', 'a tennis ball', 0.067], ['king', 'a chess king', 0.095], ['bulb', 'a light bulb', 0.11],
    ['can', 'a soda can', 0.1226], ['phone', 'a phone', 0.148], ['banana', 'a banana', 0.19],
    // On the table
    ['basketball', 'a basketball', 0.24], ['paper', 'a sheet of printer paper', 0.28], ['pineapple', 'a pineapple', 0.3], ['soda', 'a two-liter bottle', 0.31],
    ['pin', 'a bowling pin', 0.38], ['backpack', 'a school backpack', 0.46],
    // Knee high and up
    ['cone', 'a traffic cone', 0.71], ['hydrant', 'a fire hydrant', 0.76], ['skateboard', 'a skateboard, stood on end', 0.8], ['chair', 'a kitchen chair', 0.9],
    ['guitar', 'an acoustic guitar', 1.02], ['bike', 'a bicycle', 1.05], ['penguin', 'an emperor penguin', 1.15], ['flamingo', 'a flamingo', 1.3],
    // People size
    ['car', 'a small car', 1.47], ['person', 'an average grown-up', 1.7], ['fridge', 'a fridge', 1.75], ['door', 'a front door', 2.03],
    ['goal', 'a soccer goal', 2.44], ['phonebox', 'a red London phone box', 2.51], ['stopsign', 'a stop sign', 2.9], ['sunflower', 'a giant sunflower', 3],
    // Street size
    ['schoolbus', 'a school bus', 3.2], ['monster', 'a monster truck', 3.2], ['elephant', 'an African elephant', 3.3], ['hoop', 'a basketball hoop, to the top of the backboard', 3.96],
    ['decker', 'a double-decker bus', 4.4], ['trex', 'a T. rex', 4.6], ['giraffe', 'a giraffe', 5.5], ['house', 'a two-story house', 8], ['streetlight', 'a street light', 9],
    ['brachio', 'a Brachiosaurus', 12], ['cactus', 'a giant saguaro cactus', 12], ['letter', 'a letter in the Hollywood Sign', 13.7], ['jet', 'a jumbo jet', 19.4],
    ['balloon', 'a hot-air balloon', 22], ['xmastree', 'the Rockefeller Center Christmas tree', 23],
    // Landmarks
    ['pisa', 'the Leaning Tower of Pisa', 57], ['opera', 'the Sydney Opera House', 65], ['taj', 'the Taj Mahal', 73], ['liberty', 'the Statue of Liberty, base and all', 93],
    ['bigben', 'Big Ben', 96], ['saturn', 'a Saturn V moon rocket', 111], ['redwood', 'the tallest tree on Earth', 116], ['ferris', 'the London Eye', 135],
    ['pyramid', 'the Great Pyramid', 139], ['turbine', 'a wind turbine, to the tip of its blade', 164], ['monument', 'the Washington Monument', 169], ['needle', 'the Space Needle', 184],
    ['arch', 'the Gateway Arch', 192], ['eiffel', 'the Eiffel Tower', 330], ['empire', 'the Empire State Building', 443], ['burj', 'the Burj Khalifa', 828],
    // Mountains
    ['fuji', 'Mount Fuji', 3776], ['everest', 'Mount Everest', 8849],
  ].map(([id, t, v]) => ({ id, t, v }));

  root.MEASURE_DATA = THINGS;
  if (typeof module === 'object' && module.exports) module.exports = THINGS;
})(typeof self !== 'undefined' ? self : globalThis);
