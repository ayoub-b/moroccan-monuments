// The footprint of the covered stalls, shared by the facades and the sound.
export const SOUK = [600, -290, 190, 190];
export const soukRadius = (x,z) => Math.hypot((x-SOUK[0])/SOUK[2], (z-SOUK[1])/SOUK[3]);
export const inSouk = (x,z) => soukRadius(x,z) < 1;
