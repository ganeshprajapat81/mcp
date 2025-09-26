# How It Works

This guide walks you through the complete flow of using the API, inspired by ReviewData's How It Works guide (see [How It Works](https://docs.reviewdata.ai/docs/how-it-works)).

## Overview

A streamlined five-step process for efficient usage:

1. Obtain your API key
2. Configure webhooks (optional)
3. Submit your request
4. Receive webhook notifications
5. Retrieve results

## Step 1: Obtain Your API Key

Request an API key via your dashboard or support. Keep it secret; do not embed in public code.

## Step 2: Configure Webhooks

Webhooks provide real-time notifications when tasks complete.

- Endpoint: `POST https://your.api/webhooks`
- Payload:

```json
{
  "api_key": "YOUR_API_KEY_HERE",
  "webhook": "https://your.site/webhook-endpoint"
}
```

## Step 3: Submit Request

Use the appropriate endpoint defined in your OpenAPI.

```json
{
  "job": "TaskType",
  "data": {
    "api_key": "YOUR_API_KEY_HERE",
    "payload": {}
  }
}
```

## Step 4: Receive Webhook Notifications

Respond with HTTP 200 to acknowledge. Validate signatures if provided, and implement retries.

## Step 5: Retrieve Results

Use the task retrieval endpoint or poll your resource endpoint. Handle pagination where applicable.

## Best Practices

- Use pagination for large datasets
- Handle errors and rate limits gracefully
- Secure API keys and rotate periodically
- Prefer providing precise identifiers (e.g., profile keys) to avoid additional search costs

_Last updated today._
