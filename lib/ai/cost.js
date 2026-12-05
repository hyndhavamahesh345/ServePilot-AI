/**
 * Configurable AI cost tracking utility.
 * Reads OPENAI_MODEL, OPENAI_INPUT_PRICE_PER_1M, and OPENAI_OUTPUT_PRICE_PER_1M from env.
 * Note: Estimates AI token processing cost only (excludes storage, database, and hosting).
 */

export function getAiModelConfig() {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const inputPricePer1M = Number(process.env.OPENAI_INPUT_PRICE_PER_1M ?? 0.15);
  const outputPricePer1M = Number(process.env.OPENAI_OUTPUT_PRICE_PER_1M ?? 0.60);

  return {
    model,
    inputPricePer1M: Number.isFinite(inputPricePer1M) ? inputPricePer1M : 0.15,
    outputPricePer1M: Number.isFinite(outputPricePer1M) ? outputPricePer1M : 0.60,
  };
}

export function calculateEstimatedAiCostUsd(inputTokens = 0, outputTokens = 0, config = getAiModelConfig()) {
  const inTokens = Math.max(0, Number(inputTokens || 0));
  const outTokens = Math.max(0, Number(outputTokens || 0));
  const inputCost = (inTokens / 1_000_000) * config.inputPricePer1M;
  const outputCost = (outTokens / 1_000_000) * config.outputPricePer1M;
  return Number((inputCost + outputCost).toFixed(6));
}
