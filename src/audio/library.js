import { counts } from './bank.js';

// Do not replay an old contact after the sample finally arrives.
export class Library {
  constructor(context, enabled) {
    this.context = context;
    this.enabled = enabled;
    this.files = new Map();
    this.bags = new Map();
    this.failures = new Set();
    this.running = 0;
    this.queue = [];
  }
  load(kind) {
    if (!this.enabled || !counts[kind]) return;
    for (let i = 1; i <= counts[kind]; i++) {
      const file = kind + '-' + i;
      if (this.files.has(file)) continue;
      this.files.set(file, null);
      this.queue.push(file);
    }
    this.pump();
  }
  pump() {
    while (this.queue.length && this.running < 3) {
      this.running++;
      this.decode(this.queue.shift()).finally(() => { this.running--; this.pump(); });
    }
  }
  async decode(file) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('./audio/' + file + '.mp3', { signal: controller.signal });
      if (!response.ok) throw Error(response.status);
      const data = await this.context.decodeAudioData(await response.arrayBuffer());
      this.files.set(file, data);
    } catch {
      this.failures.add(file);
    } finally { clearTimeout(timeout); }
  }
  take(kind) {
    this.load(kind);
    let bag = this.bags.get(kind);
    if (!bag?.length) {
      const ready = [];
      for (let i = 1; i <= counts[kind]; i++) {
        const file = kind + '-' + i;
        if (this.files.get(file)) ready.push(file);
      }
      if (!ready.length) return;
      bag = shuffle(ready, bag?.last);
      this.bags.set(kind, bag);
    }
    bag.last = bag.pop();
    return { file: bag.last, buffer: this.files.get(bag.last) };
  }
}

export function shuffle(items, last, random = Math.random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const n = items.length - 1;
  if (n > 0 && items[n] === last) [items[n], items[0]] = [items[0], items[n]];
  return items;
}
