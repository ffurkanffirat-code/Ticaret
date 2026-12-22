import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

export interface AppRelease {
  version: string;
  downloadUrl: string;
  releaseUrl: string;
}

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  assets: GitHubReleaseAsset[];
}

const releaseApiUrl =
  'https://api.github.com/repos/ffurkanffirat-code/Ticaret/releases/latest';

function normalizeVersion(version: string): number[] {
  return version
    .replace(/^app-v/i, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10))
    .filter((part) => Number.isFinite(part));
}

function isVersionNewer(latest: string, current: string): boolean {
  const latestParts = normalizeVersion(latest);
  const currentParts = normalizeVersion(current);
  const length = Math.max(latestParts.length, currentParts.length);

  for (let index = 0; index < length; index += 1) {
    const difference = (latestParts[index] ?? 0) - (currentParts[index] ?? 0);
    if (difference !== 0) {
      return difference > 0;
    }
  }

  return false;
}

export async function checkForAppUpdate(): Promise<AppRelease | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const [releaseResponse, appInfo] = await Promise.all([
    fetch(releaseApiUrl, { headers: { Accept: 'application/vnd.github+json' } }),
    CapacitorApp.getInfo(),
  ]);

  if (!releaseResponse.ok) {
    throw new Error(`Güncelleme kontrolü başarısız: ${releaseResponse.status}`);
  }

  const release = (await releaseResponse.json()) as GitHubRelease;
  if (!isVersionNewer(release.tag_name, appInfo.version)) {
    return null;
  }

  const apkAsset = release.assets.find((asset) =>
    asset.name.toLowerCase().endsWith('.apk'),
  );

  return {
    version: normalizeVersion(release.tag_name).join('.'),
    downloadUrl: apkAsset?.browser_download_url ?? release.html_url,
    releaseUrl: release.html_url,
  };
}

export async function openAppUpdate(release: AppRelease): Promise<void> {
  await Browser.open({ url: release.downloadUrl });
}
