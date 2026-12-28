// Follow the sounding phrase, including its rests, even if the two crowds
// were loaded at different times. Each of the first two phrases has 32 beats.
export function drumGesture(world, player) {
  const listener = player < 0;
  const offset = listener ? 0 : [0,.015,-.018,.025][player];
  return t => {
    const mix = world.sound?.mix, voice = mix?.drumVoice();
    // What one hears now left the clock a moment ago (loudspeaker). Without music they strike a quarter past the beat, where the next phrase will join.
    const clock = voice ? mix.x.currentTime-(world.sound.latency || 0)-voice.start : t-.25*60/112;
    let beat = clock*112/60 + offset;
    let rate = player===3 ? 2 : 1;
    if (voice?.movement != null) {
      beat += 32*voice.movement;
      const n = Math.round(beat);
      if (listener) {
        if (voice.quietEnd && n>96) return 0;
        if (n<2 || (n<12 && n%4<2) || (n>=52 && n<56) || (n>=60 && n<64)) return 0;
        if (n>96) rate = 2;
      } else {
        if (n>96 || n===63) return 0;
        // The hands answer alone twice. The second player calls everyone back.
        if ((n>48 && n<52) || (n>=56 && n<60)) return 0;
        if (n<8 && player!==0 && player!==3) rate = .5;
        if (n>=60 && n<63 && player!==1 && n!==60) return 0;
        if (n>=64 && player===2) rate = 2;
      }
    }
    return (.5+.5*Math.cos(beat*rate*2*Math.PI)) ** (listener ? 1.4 : 3);
  };
}
