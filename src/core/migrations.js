/**
 * src/core/migrations.js — schemaVersion 与幂等数据迁移机制
 *
 * 版本说明：
 *  - v1（无 schemaVersion 字段）：v2.x 遗留 localStorage 结构（st_glass_storage_box_v4）
 *  - v2：P1 核心架构重构结构，引入 schemaVersion 字段并保留全部 v1 字段向后兼容
 */
import { createLogger } from './logger.js';

const log = createLogger('migrations');

export const CURRENT_SCHEMA_VERSION = 2;
export const LEGACY_BACKUP_SUFFIX = '_backup_pre_v3';

const MIGRATION_STEPS = {
  1(data) {
    const next = { ...data };
    if (!next.devicePositions || typeof next.devicePositions !== 'object' || Array.isArray(next.devicePositions)) {
      next.devicePositions = {};
    }
    if (!next.itemSources || typeof next.itemSources !== 'object' || Array.isArray(next.itemSources)) {
      next.itemSources = {};
    }
    if (!next.savedBalls || typeof next.savedBalls !== 'object' || Array.isArray(next.savedBalls)) {
      next.savedBalls = {};
    }
    if (!next.itemModes || typeof next.itemModes !== 'object' || Array.isArray(next.itemModes)) {
      next.itemModes = {};
    }
    next.schemaVersion = 2;
    return next;
  },
};

export function detectSchemaVersion(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return CURRENT_SCHEMA_VERSION;
  const v = Number(raw.schemaVersion);
  if (Number.isInteger(v) && v >= 1) return v;
  return 1;
}

export function migrateStateData(raw, { storage = null, storageKey = '' } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      data: { schemaVersion: CURRENT_SCHEMA_VERSION },
      migrated: false,
      fromVersion: CURRENT_SCHEMA_VERSION,
      toVersion: CURRENT_SCHEMA_VERSION,
      backedUp: false,
    };
  }

  const fromVersion = detectSchemaVersion(raw);
  if (fromVersion >= CURRENT_SCHEMA_VERSION) {
    return {
      data: { ...raw, schemaVersion: fromVersion },
      migrated: false,
      fromVersion,
      toVersion: fromVersion,
      backedUp: false,
    };
  }

  let backedUp = false;
  if (storage && storageKey && typeof storage.setItem === 'function') {
    const backupKey = `${storageKey}${LEGACY_BACKUP_SUFFIX}`;
    try {
      if (typeof storage.getItem !== 'function' || !storage.getItem(backupKey)) {
        storage.setItem(backupKey, JSON.stringify({
          backedUpAt: Date.now(),
          fromVersion,
          payload: raw,
        }));
        backedUp = true;
      }
    } catch (err) {
      log.warn('迁移前写入备份失败，将继续安全迁移', err);
    }
  }

  let current = { ...raw };
  let version = fromVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATION_STEPS[version];
    if (typeof step !== 'function') {
      log.warn(`缺少从 schema v${version} 升级的迁移函数，中止后续步骤`);
      break;
    }
    try {
      current = step(current);
      version = Number(current.schemaVersion) || (version + 1);
    } catch (err) {
      log.error(`数据迁移 v${version} 失败，回退至原始快照`, err);
      return {
        data: { ...raw },
        migrated: false,
        fromVersion,
        toVersion: fromVersion,
        backedUp,
        error: err,
      };
    }
  }

  return {
    data: current,
    migrated: version > fromVersion,
    fromVersion,
    toVersion: version,
    backedUp,
  };
}
