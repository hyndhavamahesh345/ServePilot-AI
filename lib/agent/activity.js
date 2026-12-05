/**
 * Records a traceable agent action into `agent_runs`.
 */
export async function recordAgentActivity(
  supabase,
  {
    restaurantId,
    invoiceId = null,
    triggerType,
    actionName,
    inputPayload = {},
    resultPayload = {},
    status = 'success',
    modelName = null,
    inputTokens = 0,
    outputTokens = 0,
    durationMs = 0,
    estimatedCostUsd = 0,
  }
) {
  const { data, error } = await supabase
    .from('agent_runs')
    .insert({
      restaurant_id: restaurantId,
      invoice_id: invoiceId,
      trigger_type: triggerType,
      action_name: actionName,
      input_payload: inputPayload,
      result_payload: resultPayload,
      status,
      model_name: modelName,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      duration_ms: durationMs,
      estimated_cost_usd: estimatedCostUsd,
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to record agent activity:', error.message);
  }
  return data;
}
