import type {
  ProviderConfig,
  ProviderAdapter,
  ProviderName,
  ProviderType,
  ProviderHealth,
} from "./types";

import { SkyscannerAdapter } from "./skyscanner";
import { EaseMyTripAdapter } from "./easemytrip";
import { IxigoAdapter } from "./ixigo";

const PROVIDER_CONFIGS: Record<ProviderName, ProviderConfig> = {
  skyscanner: {
    name: "skyscanner",
    displayName: "Skyscanner",
    baseUrl: "https://www.skyscanner.co.in",
    accessMethod: "api",
    enabled: true,
    supportedTypes: ["autosuggest"],
    supportedCabins: ["economy", "premium_economy", "business", "first"],
    supportedTripTypes: ["round_trip", "one_way"],
    supportedCurrencies: ["USD", "INR", "EUR", "GBP"],
    rateLimit: {
      requestsPerMinute: 30,
      requestsPerDay: 1000,
    },
  },
  easemytrip: {
    name: "easemytrip",
    displayName: "EaseMyTrip",
    baseUrl: "https://flightservice-node.easemytrip.com",
    accessMethod: "api",
    enabled: true,
    supportedTypes: ["flight_availability", "fare_calendar"],
    supportedCabins: ["economy", "premium_economy", "business", "first"],
    supportedTripTypes: ["round_trip", "one_way"],
    supportedCurrencies: ["INR", "USD"],
    rateLimit: {
      requestsPerMinute: 20,
      requestsPerDay: 500,
    },
  },
  ixigo: {
    name: "ixigo",
    displayName: "ixigo",
    baseUrl: "https://www.ixigo.com",
    accessMethod: "api",
    enabled: true,
    supportedTypes: ["route_graph"],
    supportedCabins: ["economy", "premium_economy", "business", "first"],
    supportedTripTypes: ["round_trip", "one_way"],
    supportedCurrencies: ["INR", "USD"],
    rateLimit: {
      requestsPerMinute: 15,
      requestsPerDay: 300,
    },
  },
};

export class ProviderRegistry {
  private adapters: Map<ProviderName, ProviderAdapter> = new Map();
  private configs: Map<ProviderName, ProviderConfig> = new Map();
  private initialized = false;

  constructor() {
    for (const [name, config] of Object.entries(PROVIDER_CONFIGS)) {
      this.configs.set(name as ProviderName, config);
    }
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    for (const [name, config] of this.configs) {
      if (!config.enabled) continue;

      try {
        let adapter: ProviderAdapter;
        
        switch (name) {
          case "skyscanner":
            adapter = new SkyscannerAdapter(config);
            break;
          case "easemytrip":
            adapter = new EaseMyTripAdapter(config);
            break;
          case "ixigo":
            adapter = new IxigoAdapter(config);
            break;
          default:
            continue;
        }

        await adapter.initialize();
        this.adapters.set(name, adapter);
      } catch (error) {
        console.error(`Failed to initialize provider ${name}:`, error);
      }
    }

    this.initialized = true;
  }

  getAdapter(name: ProviderName): ProviderAdapter | undefined {
    return this.adapters.get(name);
  }

  getConfig(name: ProviderName): ProviderConfig | undefined {
    return this.configs.get(name);
  }

  getAllAdapters(): ProviderAdapter[] {
    return Array.from(this.adapters.values());
  }

  getAllProviders(): ProviderConfig[] {
    return Array.from(this.configs.values());
  }

  getAdaptersByType(type: string): ProviderAdapter[] {
    return Array.from(this.adapters.values()).filter((adapter) =>
      adapter.supportedTypes.includes(type as any)
    );
  }

  getEnabledProviders(): ProviderConfig[] {
    return Array.from(this.configs.values()).filter((c) => c.enabled);
  }

  async healthCheckAll(): Promise<Record<ProviderName, ProviderHealth>> {
    const results: Record<string, any> = {};
    
    for (const [name, adapter] of this.adapters) {
      try {
        results[name] = await adapter.healthCheck();
      } catch (error) {
        results[name] = {
          healthy: false,
          lastChecked: new Date(),
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }

    return results as Record<ProviderName, ProviderHealth>;
  }

  async closeAll(): Promise<void> {
    for (const [name, adapter] of this.adapters) {
      try {
        await adapter.close();
      } catch (error) {
        console.error(`Error closing adapter ${name}:`, error);
      }
    }
    this.adapters.clear();
    this.initialized = false;
  }
}

export const providerRegistry = new ProviderRegistry();

export function getProviderRegistry(): ProviderRegistry {
  return providerRegistry;
}

export function getProviderConfig(name: ProviderName): ProviderConfig | undefined {
  return PROVIDER_CONFIGS[name];
}

export function getAllProviderConfigs(): ProviderConfig[] {
  return Object.values(PROVIDER_CONFIGS);
}

export function isProviderEnabled(name: ProviderName): boolean {
  return PROVIDER_CONFIGS[name]?.enabled ?? false;
}

export function getProvidersByType(type: ProviderType): ProviderConfig[] {
  return Object.values(PROVIDER_CONFIGS).filter((c) => 
    c.enabled && c.supportedTypes.includes(type)
  );
}