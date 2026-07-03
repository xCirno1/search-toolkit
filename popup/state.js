import { mergeSettings } from './utils.js';

export const state = {
  tab: null,
  tabUrl: null,
  result: null,
  profile: null,
  settings: mergeSettings({}),
  metadata: null
};
