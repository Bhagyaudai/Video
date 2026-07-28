import { AIProvider, ProviderName } from "./base";
import { MockProvider } from "./mock";
import { VeoProvider } from "./veo";
import { RunwayProvider } from "./runway";
import { KlingProvider } from "./kling";
import { PixVerseProvider } from "./pixverse";
import { HailuoProvider } from "./hailuo";
import { PikaProvider } from "./pika";
import { LtxProvider } from "./ltx";
import { WanProvider } from "./wan";

const mock = new MockProvider();

const providers: Record<ProviderName, AIProvider> = {
  MOCK: mock,
  VEO: VeoProvider,
  RUNWAY: RunwayProvider,
  KLING: KlingProvider,
  PIXVERSE: PixVerseProvider,
  HAILUO: HailuoProvider,
  PIKA: PikaProvider,
  LTX: LtxProvider,
  WAN: WanProvider,
};

const ENV_KEYS: Record<Exclude<ProviderName, "MOCK">, string> = {
  VEO: "GOOGLE_VEO_API_KEY",
  RUNWAY: "RUNWAY_API_KEY",
  KLING: "KLING_API_KEY",
  PIXVERSE: "PIXVERSE_API_KEY",
  HAILUO: "HAILUO_API_KEY",
  PIKA: "PIKA_API_KEY",
  LTX: "LTX_API_KEY",
  WAN: "WAN_API_KEY",
};

export function getProvider(name: ProviderName): AIProvider {
  if (name === "MOCK") return mock;
  const envKey = ENV_KEYS[name];
  if (!process.env[envKey] || process.env.DEMO_MODE === "true") {
    return mock;
  }
  return providers[name] || mock;
}

export function listProviders() {
  return (Object.keys(providers) as ProviderName[]).map((name) => {
    if (name === "MOCK") {
      return { name, configured: true, enabled: true };
    }
    return {
      name,
      configured: Boolean(process.env[ENV_KEYS[name]]),
      enabled: Boolean(process.env[ENV_KEYS[name]]) || process.env.DEMO_MODE === "true",
    };
  });
}

export { providers };
