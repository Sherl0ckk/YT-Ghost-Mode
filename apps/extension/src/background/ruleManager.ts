import { DEFAULT_MANIFESTS, type PlatformId } from '@ghostwatch/shared';

const BASE_RULE_ID = 10000;
const RULES_PER_TAB = 20;

/**
 * Layer 2: Tab-Scoped DNR Redirect & Referer Stripper
 * Uses plain string literals (instead of Chrome-only runtime enum objects)
 * so rules register cleanly on BOTH Firefox MV3 and Chrome MV3.
 */
function getRuleIdsForTab(tabId: number): number[] {
  const start = BASE_RULE_ID + (tabId % 4000) * RULES_PER_TAB;
  return Array.from({ length: RULES_PER_TAB }, (_, i) => start + i);
}

export async function applyGhostRulesForTab(tabId: number, platform: PlatformId): Promise<void> {
  if (!chrome.declarativeNetRequest?.updateSessionRules) return;

  const manifest = DEFAULT_MANIFESTS[platform];
  const ruleIds = getRuleIdsForTab(tabId);
  const addRules: chrome.declarativeNetRequest.Rule[] = [];

  let cursor = 0;

  // 1. Strip Referer header on requests from this Ghost tab (Layer 0 header hygiene)
  addRules.push({
    id: ruleIds[cursor++],
    priority: 10,
    action: {
      type: 'modifyHeaders' as chrome.declarativeNetRequest.RuleActionType,
      requestHeaders: [
        {
          header: 'referer',
          operation: 'remove' as chrome.declarativeNetRequest.HeaderOperation,
        },
      ],
    },
    condition: {
      tabIds: [tabId],
      resourceTypes: [
        'main_frame',
        'xmlhttprequest',
        'ping',
        'image',
      ] as chrome.declarativeNetRequest.ResourceType[],
    },
  });

  // 2. Redirect telemetry endpoints to bundled empty 200 JSON (cross-browser Chrome & Firefox MV3)
  for (const pattern of manifest.telemetryPatterns) {
    if (!pattern.dnrUrlFilter || cursor >= ruleIds.length) continue;

    addRules.push({
      id: ruleIds[cursor++],
      priority: 20,
      action: {
        type: 'redirect' as chrome.declarativeNetRequest.RuleActionType,
        redirect: { extensionPath: '/empty-ok.json' },
      },
      condition: {
        tabIds: [tabId],
        urlFilter: pattern.dnrUrlFilter,
        resourceTypes: [
          'xmlhttprequest',
          'ping',
          'image',
          'other',
        ] as chrome.declarativeNetRequest.ResourceType[],
      },
    });
  }

  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: ruleIds,
    addRules,
  });
}

export async function clearGhostRulesForTab(tabId: number): Promise<void> {
  if (!chrome.declarativeNetRequest?.updateSessionRules) return;
  const ruleIds = getRuleIdsForTab(tabId);
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: ruleIds,
  });
}
