const retryableNetworkCodes = [
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "EPIPE",
  "EAI_AGAIN",
];

const retryableFirebaseCodes = [
  "messaging/server-unavailable",
  "messaging/internal-error",
  "messaging/unknown-error",
  "messaging/message-rate-exceeded",
];

const permanentTwilioCodes = [20003, 21211, 21608];

export const isRetryableProviderError = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return true;
  }

  const providerError = error as Record<string, unknown>;

  const status = Number(providerError.statusCode ?? providerError.status);

  const code = providerError.code;

  if (typeof code === "string") {
    if (retryableNetworkCodes.includes(code)) {
      return true;
    }

    if (retryableFirebaseCodes.includes(code)) {
      return true;
    }

    if (code.startsWith("messaging/")) {
      return false;
    }
  }

  if (typeof code === "number" && permanentTwilioCodes.includes(code)) {
    return false;
  }

  if (status === 408 || status === 429) {
    return true;
  }

  if (status >= 500 && status <= 599) {
    return true;
  }

  if (status >= 400 && status <= 499) {
    return false;
  }

  return true;
};
