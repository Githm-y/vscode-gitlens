import type { Source } from '../../../../constants.telemetry.js';
import type { Container } from '../../../../container.js';

export function arePlusFeaturesEnabled(): boolean {
	return true;
}

export function ensurePlusFeaturesEnabled(): Promise<boolean> {
	return Promise.resolve(true);
}

export function ensurePaidPlan(_container: Container, _title: string, _source: Source): Promise<boolean> {
	return Promise.resolve(false);
}
