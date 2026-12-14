/**
 * src/core/registry.js — 统一对象注册表（面向扩展、悬浮 UI、资源与自定义入口）
 */
import { eventBus } from './eventBus.js';

export class ObjectRegistry {
  constructor(bus = eventBus) {
    this._bus = bus;
    this._items = new Map();
  }

  register(entry) {
    if (!entry || typeof entry.id !== 'string' || !entry.id) {
      throw new Error('ObjectRegistry.register requires a non-empty string id');
    }
    const existed = this._items.has(entry.id);
    const now = Date.now();
    const prev = this._items.get(entry.id);
    const normalized = {
      ...entry,
      timestamps: {
        created: prev?.timestamps?.created || entry.timestamps?.created || now,
        updated: now,
        lastUsed: entry.timestamps?.lastUsed ?? prev?.timestamps?.lastUsed ?? 0,
      },
    };
    this._items.set(entry.id, normalized);
    this._bus?.emit(existed ? 'registry:updated' : 'registry:added', normalized);
    return normalized;
  }

  unregister(id) {
    const prev = this._items.get(id);
    if (!prev) return false;
    this._items.delete(id);
    this._bus?.emit('registry:removed', prev);
    return true;
  }

  get(id) {
    return this._items.get(id) || null;
  }

  has(id) {
    return this._items.has(id);
  }

  get size() {
    return this._items.size;
  }

  list(filter = null) {
    const all = Array.from(this._items.values());
    if (!filter) return all;
    if (typeof filter === 'function') return all.filter(filter);
    return all.filter((item) => {
      if (filter.type && item.type !== filter.type) return false;
      if (filter.subtype && item.subtype !== filter.subtype) return false;
      if (filter.adapter && item.adapter !== filter.adapter) return false;
      return true;
    });
  }

  clear() {
    if (this._items.size === 0) return;
    this._items.clear();
    this._bus?.emit('registry:cleared', null);
  }
}

export const registry = new ObjectRegistry(eventBus);
