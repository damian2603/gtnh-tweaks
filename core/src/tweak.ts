import type { DownloadContext } from './downloadContext';
import { gtnhVersionIds } from './data/versions';

export type TweakId = string;
export type VersionId = string;

export type ConfigValue = string | number | boolean;

export type CheckboxConfig = {
  type: 'checkbox';
  label: string;
  default: boolean;
};

export type SliderConfig = {
  type: 'slider';
  label: string;
  default: number;
  min: number;
  max: number;
  step: number;
  /** Values the validator runs in addition to `default`. Defaults to only `default`. */
  toVerify?: number[];
};

export type TextBoxConfig = {
  type: 'textbox';
  label: string;
  default: string;
  /** Values the validator runs in addition to `default`. Defaults to only `default`. */
  toVerify?: string[];
};

export type NumberBoxConfig = {
  type: 'number';
  label: string;
  default: number;
  min: number;
  max: number;
  step: number;
  /** Values the validator runs in addition to `default`. Defaults to only `default`. */
  toVerify?: number[];
};

export type SelectConfig = {
  type: 'select';
  label: string;
  default: string;
  options: string[];
};

export type ConfigSchema = CheckboxConfig | SliderConfig | TextBoxConfig | NumberBoxConfig | SelectConfig;

export type TweakIcon = { kind: 'emoji'; value: string } | { kind: 'image'; src: string; alt?: string };

export interface TweakDef {
  group: string;
  id: TweakId;
  name: string;
  description: string;
  icon: TweakIcon;
  configs?: Record<string, ConfigSchema>;
  incompatibleWith?: TweakId[];

  supportedVersions: 'all' | VersionId[] | Set<VersionId>;
  followsStargateRules: ((config: Record<string, ConfigValue>) => boolean) | boolean;

  filesToDelete?: (modpackVersion: string, config: Record<string, ConfigValue>) => string[];
  filesToDownload?: (modpackVersion: string, config: Record<string, ConfigValue>) => ModToDownload[];
  onDownload: (config: Record<string, ConfigValue>, ctx: DownloadContext) => Promise<void>;
}
export type ModToDownload = { description: string; url: string; filename: string };

export type TweakConfig = Record<string, ConfigValue>;
export type SelectedTweaksMap = Record<TweakId, TweakConfig>;

const VERSION_COMPATIBILITY_FALLBACKS: Partial<Record<VersionId, VersionId[]>> = {
  // GTNH 2.9.2 keeps the 2.9.0 tweak targets, except for version-specific patches handled by the tweak itself.
  [gtnhVersionIds.v2_9_2]: [gtnhVersionIds.v2_9_0],
};

export function supportsVersion(tweak: TweakDef, version: VersionId): boolean {
  const supportedVersions = tweak.supportedVersions;
  if (supportedVersions === 'all') return true;

  const hasVersion =
    supportedVersions instanceof Set
      ? (candidate: VersionId) => supportedVersions.has(candidate)
      : Array.isArray(supportedVersions)
        ? (candidate: VersionId) => supportedVersions.includes(candidate)
        : undefined;
  if (!hasVersion) throw new Error(`Invalid ${tweak.id} supportedVersions: ${supportedVersions}`);

  return hasVersion(version) || (VERSION_COMPATIBILITY_FALLBACKS[version] ?? []).some(hasVersion);
}

export function defineTweak(
  tweak: Omit<TweakDef, 'group' | 'id'>,
): Omit<TweakDef, 'group' | 'id'> & { defineTweak: true } {
  let supportedVersions = tweak.supportedVersions;
  if (Array.isArray(supportedVersions) && supportedVersions.length > 2) {
    supportedVersions = new Set(supportedVersions);
  }
  return { ...tweak, defineTweak: true, supportedVersions };
}
