import type { ComponentType } from 'react'
import { template as welcomeTemplate } from './welcome'
import { template as planUpgradeTemplate } from './plan-upgrade'
import { template as signalAlertTemplate } from './signal-alert'
import { template as newsEventTemplate } from './news-event'
import { template as newDeviceTemplate } from './new-device'
import { template as adminMessageTemplate } from './admin-message'
import { template as planGiftTemplate } from './plan-gift'
import { template as promoActivatedTemplate } from './promo-activated'
import { template as structureAlertTemplate } from './structure-alert'
import { template as terminalEntryTemplate } from './terminal-entry'
import { template as terminalExitTemplate } from './terminal-exit'
import { template as terminalBreakevenTemplate } from './terminal-breakeven'
import { template as terminalRRTemplate } from './terminal-rr'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'welcome': welcomeTemplate,
  'plan-upgrade': planUpgradeTemplate,
  'signal-alert': signalAlertTemplate,
  'news-event': newsEventTemplate,
  'new-device': newDeviceTemplate,
  'admin-message': adminMessageTemplate,
  'plan-gift': planGiftTemplate,
  'promo-activated': promoActivatedTemplate,
  'structure-alert': structureAlertTemplate,
  'terminal-entry': terminalEntryTemplate,
  'terminal-exit': terminalExitTemplate,
  'terminal-breakeven': terminalBreakevenTemplate,
  'terminal-rr': terminalRRTemplate,
}
