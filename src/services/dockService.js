/**
 * src/services/dockService.js — P1 业务编排服务层
 *
 * 职责：
 *  - 作为唯一允许同时连接 scanner / dockEngine / diagnostics / ui 的编排层，
 *    通过 serviceBridge 与 eventBus 绑定跨模块回调，彻底消除下层模块之间的循环依赖。
 *  - 同步维护统一对象注册表（registry）与生命周期清理。
 */
import { registerActions, clearActions } from '../core/serviceBridge.js';
import { eventBus } from '../core/eventBus.js';
import { registry } from '../core/registry.js';
import { setErrorSink } from '../core/logger.js';
import {
  dockElement,
  undockElement,
  flushDirtyIcons,
  syncExpandedStates,
  reconcileReleasedElements,
  pruneDeadItems,
} from '../../modules/dockEngine.js';
import {
  insertSlotByOrder,
  updateCounts,
  updateReleasedBar,
  setPanelOpen,
  renderItemEditor,
  switchSubView,
  applyFolderFilter,
  schedulePositionOrb,
} from '../../modules/ui.js';
import { recordDiagError } from '../../modules/diagnostics.js';

let wiredDisposer = null;

export function wireDockServices() {
  if (wiredDisposer) wiredDisposer();

  setErrorSink((scope, message, err, meta) => {
    recordDiagError('ERR_RUNTIME_EXCEPTION', scope, message, err, meta || {});
  });

  const unregisterActions = registerActions({
    // Scanner -> DockEngine
    'dock:dockElement': dockElement,
    'dock:undockElement': undockElement,
    'dock:flushDirtyIcons': flushDirtyIcons,
    'dock:syncExpandedStates': syncExpandedStates,
    'dock:reconcileReleasedElements': reconcileReleasedElements,
    'dock:pruneDeadItems': pruneDeadItems,

    // DockEngine / Scanner / Diagnostics -> UI
    'ui:insertSlotByOrder': insertSlotByOrder,
    'ui:updateCounts': updateCounts,
    'ui:updateReleasedBar': updateReleasedBar,
    'ui:setPanelOpen': setPanelOpen,
    'ui:renderItemEditor': renderItemEditor,
    'ui:switchSubView': switchSubView,
    'ui:applyFolderFilter': applyFolderFilter,
    'ui:schedulePositionOrb': schedulePositionOrb,

    // DockEngine -> Diagnostics
    'diag:recordError': recordDiagError,
  });

  const offDocked = eventBus.on('dock:itemDocked', (item) => {
    if (!item || !item.sig) return;
    registry.register({
      id: `floating:${item.sig}`,
      type: 'floating-ui',
      subtype: item.isIsland ? 'island' : 'ball',
      source: {
        provider: item.sourceType === 'script' ? 'tavern-helper' : 'sillytavern',
        name: item.label || item.sig,
        pluginId: item.hostId || null,
      },
      metadata: {
        title: item.label || item.sig,
        description: '',
        icon: '',
        tags: [],
        legacySig: item.sig,
      },
      state: {
        available: Boolean(item.el && item.el.isConnected),
        favorite: false,
        categoryId: null,
        dockMode: item.dockMode || 'mirror',
      },
      capabilities: ['open', 'undock'],
      adapter: 'floating-ui-default',
    });
  });

  const offUndocked = eventBus.on('dock:itemUndocked', ({ sig } = {}) => {
    if (sig) registry.unregister(`floating:${sig}`);
  });

  wiredDisposer = () => {
    unregisterActions();
    offDocked();
    offUndocked();
    setErrorSink(null);
    clearActions();
    registry.clear();
    wiredDisposer = null;
  };

  return wiredDisposer;
}

export function disposeDockServices() {
  if (wiredDisposer) wiredDisposer();
}
