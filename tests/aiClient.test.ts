import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiRequestError } from '../src/lib/aiClient';

test('temporary HTTP statuses and billing-forbidden errors are failover eligible', () => {
  for (const status of [408, 429, 500, 502, 503, 504]) {
    const error = new ApiRequestError({
      status,
      title: `${status} provider error`,
      detail: 'Temporary upstream failure.',
    });
    assert.equal(error.isFailoverEligible, true, `status ${status}`);
  }

  const billingError = new ApiRequestError({
    status: 403,
    title: '403 Forbidden',
    detail: 'Project billing is disabled.',
  });
  assert.equal(billingError.isBillingForbidden, true);
  assert.equal(billingError.isFailoverEligible, true);
});

test('permanent authorization failures and non-billing 403 errors are not failover eligible', () => {
  assert.equal(
    new ApiRequestError({ status: 401, title: '401 Invalid Key', detail: 'Rejected.' }).isFailoverEligible,
    false
  );
  assert.equal(
    new ApiRequestError({ status: 403, title: '403 Forbidden', detail: 'Access denied.' }).isFailoverEligible,
    false
  );
});

test('network errors fail over and credential-like values are redacted from details', () => {
  const error = new ApiRequestError({
    title: 'Network Error',
    detail: 'Request failed with api_key=demo-placeholder and ?key=another-placeholder',
  });
  assert.equal(error.isFailoverEligible, true);
  assert.doesNotMatch(error.detail, /demo-placeholder|another-placeholder/);
  assert.match(error.detail, /\[REDACTED\]/);
});

test('OpenRouter credentials in permanent 401 errors are redacted without enabling failover', () => {
  const error = new ApiRequestError({
    status: 401,
    title: '401 Invalid Key',
    detail: 'Invalid credentials sk-or-v1-TEST_ONLY_DUMMY_0123456789abcdef',
  });

  assert.equal(error.isFailoverEligible, false);
  assert.doesNotMatch(error.detail, /sk-or-v1-TEST_ONLY_DUMMY/);
  assert.match(error.detail, /\[REDACTED_API_KEY\]/);
});
