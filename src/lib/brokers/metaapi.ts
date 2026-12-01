// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
// Stubbed MetaApi bridge — wire up MetaApi.cloud credentials here for live MT4/5 sync
// This is a paid service ($10-50/mo per account) that bridges MetaTrader accounts via REST
// For now, statement import is the free path; this stub is ready for future integration

export interface MetaApiConfig {
  token: string;
  accountId: string;
}

export async function connectMetaApi(_config: MetaApiConfig): Promise<void> {
  throw new Error('MetaApi integration is not yet configured. Use statement import for MT4/5 brokers.');
}

export async function fetchMetaApiTrades(_config: MetaApiConfig) {
  throw new Error('MetaApi integration is not yet configured.');
}
