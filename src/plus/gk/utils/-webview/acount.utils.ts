import type { Uri } from 'vscode';
import type { Source } from '../../../../constants.telemetry.js';
import type { Container } from '../../../../container.js';
import type { PlusFeatures } from '../../../../features.js';

export function ensureAccount(_container: Container, _title: string, _source: Source): Promise<boolean> {
	return Promise.resolve(false);
}

export function ensureAccountQuickPick(
	_container: Container,
	_descriptionItem: unknown,
	_source: Source,
	_silent?: boolean,
): Promise<boolean> {
	return Promise.resolve(false);
}

export function ensureFeatureAccess(
	_container: Container,
	_title: string,
	_feature: PlusFeatures,
	_source: Source,
	_repoPath?: string | Uri,
): Promise<boolean> {
	return Promise.resolve(false);
}
