import { counts } from './bank.js';

// Do not replay an old contact after the sample finally arrives.
export class Library {
  constructor(context, enabled, now = () => performance.now()) {
    this.context = context;
    this.enabled = enabled;
    this.files = new Map();
    this.bags = new Map();
    this.failures = new Set();
    this.now = now;
    this.retry = new Map();
    this.running = 0;
    this.queue = [];
  }
  online() {
    // Recovery is demand-driven. Never replay a missed event on reconnection.
    for (const r of this.retry.values()) r.at = 0;
  }
  load(kind, urgent = false) {
    if (!this.enabled || !counts[kind]) return;
    for (let i = 1; i <= counts[kind]; i++) {
      const file = kind + '-' + i;
      if (this.files.has(file)) {
        const r = this.retry.get(file);
        if (!r || r.at > this.now() || r.pending) continue;
        r.pending = true;
      }
      this.files.set(file, null);
      if (urgent) this.queue.unshift(file);
      else this.queue.push(file);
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
    let transient = true;
    try {
      const response = await fetch('./audio/' + file + '.mp3', { signal: controller.signal });
      if (!response.ok) {
        transient = response.status >= 500 || [408,429].includes(response.status);
        throw Error(response.status);
      }
      const bytes = await response.arrayBuffer();
      transient = false;
      const data = await this.context.decodeAudioData(bytes);
      this.retry.delete(file);
      this.failures.delete(file);
      this.files.set(file, data);
    } catch {
      this.failures.add(file);
      if (transient) {
        const delay = Math.min(60000, (this.retry.get(file)?.delay ?? 250) * 4);
        this.retry.set(file,{delay, at:this.now()+delay});
      } else this.retry.delete(file);
    } finally { clearTimeout(timeout); }
  }
  take(kind, urgent = false) {
    this.load(kind, urgent);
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
