import { type OAuthStrategy } from "./oauth.strategy";
import { GoogleStrategy } from "./google.strategy";
import { AppleStrategy } from "./apple.strategy";

export class OAuthStrategyManager {
  private strategies: Map<string, OAuthStrategy> = new Map();

  constructor() {
    this.registerStrategy(new GoogleStrategy());
    this.registerStrategy(new AppleStrategy());
  }

  registerStrategy(strategy: OAuthStrategy) {
    this.strategies.set(strategy.name, strategy);
  }

  getStrategy(name: string): OAuthStrategy {
    const strategy = this.strategies.get(name);
    if (!strategy) {
      throw new Error(`OAuth strategy for ${name} not found`);
    }
    return strategy;
  }
}

export const oauthManager = new OAuthStrategyManager();
