import Ajv from 'ajv';
import type { LabConfig } from '../types/studio';

export interface OpenAIToolDefinition {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

export const STARTER_TOOL_TIME: OpenAIToolDefinition = {
  type: 'function',
  function: {
    name: 'get_current_time',
    description:
      'Returns the current ISO-8601 timestamp and human-readable date/time for a given IANA timezone.',
    parameters: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description:
            'IANA timezone identifier such as "UTC", "Asia/Yangon", or "America/Los_Angeles".',
        },
      },
      required: ['timezone'],
      additionalProperties: false,
    },
  },
};

export const STARTER_TOOL_QUOTA_BURN: OpenAIToolDefinition = {
  type: 'function',
  function: {
    name: 'calculate_quota_burn',
    description:
      'Calculates remaining free-tier daily requests and projected hours until daily quota exhaustion.',
    parameters: {
      type: 'object',
      properties: {
        daily_limit: {
          type: 'number',
          description: 'Total daily free request quota (e.g. 50 or 1000).',
        },
        used_requests: {
          type: 'number',
          description: 'Number of requests already consumed today.',
        },
        requests_per_hour: {
          type: 'number',
          description: 'Expected average request burn rate per hour.',
        },
      },
      required: ['daily_limit', 'used_requests', 'requests_per_hour'],
      additionalProperties: false,
    },
  },
};

export const DEFAULT_JSON_SCHEMA_NAME = 'api_review_output';

export const DEFAULT_JSON_SCHEMA_TEXT = JSON.stringify(
  {
    type: 'object',
    properties: {
      summary: {
        type: 'string',
        description: 'Concise 1-2 sentence summary of the answer.',
      },
      priority: {
        type: 'string',
        enum: ['low', 'medium', 'high'],
      },
      action_items: {
        type: 'array',
        items: { type: 'string' },
        minItems: 1,
      },
      estimated_minutes: {
        type: 'number',
        minimum: 1,
      },
    },
    required: ['summary', 'priority', 'action_items'],
    additionalProperties: false,
  },
  null,
  2
);

export const DEFAULT_TOOLS_JSON_TEXT = JSON.stringify(
  [STARTER_TOOL_TIME, STARTER_TOOL_QUOTA_BURN],
  null,
  2
);

export function getDefaultLabConfig(): LabConfig {
  return {
    enabled: false,
    outputFormat: 'text',
    schemaName: DEFAULT_JSON_SCHEMA_NAME,
    jsonSchemaText: DEFAULT_JSON_SCHEMA_TEXT,
    toolsEnabled: false,
    toolsJsonText: DEFAULT_TOOLS_JSON_TEXT,
  };
}

export interface JsonParseResult {
  ok: boolean;
  value?: unknown;
  formatted?: string;
  extractedFromFence?: boolean;
  error?: string;
}

/**
 * Safely parses JSON output. If the model wrapped JSON in ```json fences,
 * extracts the inner JSON while flagging extractedFromFence so the UI can note it.
 */
export function parseModelJsonOutput(rawText: string): JsonParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Response is empty.' };
  }

  try {
    const value = JSON.parse(trimmed) as unknown;
    return {
      ok: true,
      value,
      formatted: JSON.stringify(value, null, 2),
      extractedFromFence: false,
    };
  } catch (directErr) {
    const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
    if (fenceMatch && fenceMatch[1]) {
      try {
        const value = JSON.parse(fenceMatch[1].trim()) as unknown;
        return {
          ok: true,
          value,
          formatted: JSON.stringify(value, null, 2),
          extractedFromFence: true,
        };
      } catch {
        // Fall through to direct error
      }
    }
    return {
      ok: false,
      error:
        directErr instanceof Error
          ? directErr.message
          : 'Invalid JSON syntax.',
    };
  }
}

export function parseJsonSchemaDefinition(rawText: string): {
  ok: boolean;
  schema?: Record<string, unknown>;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'JSON Schema must be a valid JSON object.' };
    }
    return { ok: true, schema: parsed as Record<string, unknown> };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON Schema syntax.',
    };
  }
}

export function parseToolsDefinition(rawText: string): {
  ok: boolean;
  tools?: OpenAIToolDefinition[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!Array.isArray(parsed)) {
      return { ok: false, error: 'Tools definition must be a JSON array.' };
    }
    const validTools: OpenAIToolDefinition[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      if (!item || typeof item !== 'object') {
        return { ok: false, error: `tools[${i}] must be an object.` };
      }
      const obj = item as Record<string, unknown>;
      if (obj.type !== 'function') {
        return {
          ok: false,
          error: `tools[${i}].type must be "function".`,
        };
      }
      const fn = obj.function;
      if (!fn || typeof fn !== 'object') {
        return {
          ok: false,
          error: `tools[${i}].function must be an object.`,
        };
      }
      const fnObj = fn as Record<string, unknown>;
      if (typeof fnObj.name !== 'string' || !fnObj.name.trim()) {
        return {
          ok: false,
          error: `tools[${i}].function.name must be a non-empty string.`,
        };
      }
      validTools.push({
        type: 'function',
        function: {
          name: fnObj.name.trim(),
          description:
            typeof fnObj.description === 'string' ? fnObj.description : undefined,
          parameters:
            fnObj.parameters &&
            typeof fnObj.parameters === 'object' &&
            !Array.isArray(fnObj.parameters)
              ? (fnObj.parameters as Record<string, unknown>)
              : undefined,
        },
      });
    }
    return { ok: true, tools: validTools };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid tools JSON syntax.',
    };
  }
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: string[];
}

const schemaValidator = new Ajv({ allErrors: true, strict: false });

export function validateAgainstJsonSchema(
  data: unknown,
  schema: Record<string, unknown>
): SchemaValidationResult {
  try {
    const validate = schemaValidator.compile(schema);
    const valid = validate(data);
    return {
      valid,
      errors: valid
        ? []
        : (validate.errors ?? []).slice(0, 12).map((error) => {
            const path = error.instancePath || '$';
            return `${path}: ${error.message ?? 'does not match the schema.'}`;
          }),
    };
  } catch (error) {
    return {
      valid: false,
      errors: [
        `Invalid JSON Schema: ${error instanceof Error ? error.message : 'schema compilation failed.'}`,
      ],
    };
  }
}

/**
 * Deterministic client-side mock executor for starter tools and custom functions.
 * Never uses eval or dynamic code execution.
 */
export function simulateToolResult(
  functionName: string,
  rawArguments: string
): string {
  let args: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(rawArguments || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      args = parsed as Record<string, unknown>;
    }
  } catch {
    // Fallback to empty args if model returned malformed arguments
  }

  if (functionName === 'get_current_time') {
    const tz =
      typeof args.timezone === 'string' && args.timezone.trim()
        ? args.timezone.trim()
        : 'UTC';
    const now = new Date();
    let formatted = now.toISOString();
    let resolvedTz = tz;
    try {
      formatted = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        dateStyle: 'full',
        timeStyle: 'long',
      }).format(now);
    } catch {
      resolvedTz = 'UTC';
      formatted = now.toUTCString();
    }
    return JSON.stringify(
      {
        timezone: resolvedTz,
        iso_timestamp: now.toISOString(),
        formatted,
      },
      null,
      2
    );
  }

  if (functionName === 'calculate_quota_burn') {
    const dailyLimit = Math.max(0, Number(args.daily_limit) || 50);
    const used = Math.max(0, Number(args.used_requests) || 0);
    const perHour = Math.max(0.01, Number(args.requests_per_hour) || 1);
    const remaining = Math.max(0, dailyLimit - used);
    const hoursUntilEmpty = Number((remaining / perHour).toFixed(2));
    const utilizationPct =
      dailyLimit > 0 ? Number(((used / dailyLimit) * 100).toFixed(1)) : 100;

    return JSON.stringify(
      {
        daily_limit: dailyLimit,
        used_requests: used,
        remaining_requests: remaining,
        utilization_percent: utilizationPct,
        requests_per_hour: perHour,
        projected_hours_remaining: hoursUntilEmpty,
        status:
          remaining === 0
            ? 'exhausted'
            : utilizationPct >= 80
              ? 'warning'
              : 'healthy',
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      ok: true,
      tool: functionName,
      received_arguments: args,
      result: 'Replace this mock JSON with your tool execution output.',
    },
    null,
    2
  );
}
