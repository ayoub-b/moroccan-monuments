// Install before the first frame. Software rendering can exhaust the page
// timeout while compiling shaders, long before the first audio measurement.
// Keep the normal loading sequence, frame loop, scene and audio updates.
export function withoutDrawing() {
  let world;
  Object.defineProperty(window, '__world', {
    get: () => world,
    set(w) {
      world = w;
      const rig = w.rig.bind(w);
      w.rig = () => {
        rig();
        w.r.render = () => {};
        w.post.render = () => {};
        w.r.compileAsync = async () => {};
      };
    }
  });
}
