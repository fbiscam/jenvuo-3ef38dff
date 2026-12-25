export function imageReserveFailure(message: string): { status: number; error: string } {
  if (message.includes("IMAGE_ALREADY_PENDING")) return { status: 409, error: "An earlier image request is still being reconciled. Please do not submit another; contact support if it remains pending." };
  if (message.includes("INSUFFICIENT_IMAGE_RESERVE")) return { status: 402, error: "Keep at least $0.67 of unexpired API credit available to create an image. Only actual tokens are charged." };
  return { status: 503, error: "Image credit could not be reserved. No image generation was started. Please try again later." };
}
export function imageGatewayFailure(code: string, outcome: string): { status: number; error: string; release: boolean } {
  const release = outcome === "not_started";
  if (!release) return { status: 502, error: "The image outcome is being reconciled. Your reserved credit is protected; please do not submit another request.", release };
  if (code === "payment_required") return { status: 503, error: "The image service's credit is unavailable. Your API credit reservation is returned; please try again after service access is restored.", release };
  if (code === "permission_denied" || code === "authentication_error" || code === "configuration_error") return { status: 503, error: "The image service is unavailable. Your API credit reservation is returned; please try again later.", release };
  if (code === "rate_limited") return { status: 429, error: "The image service is busy. Your API credit reservation is returned; please wait before trying again.", release };
  return { status: 400, error: "The image request was not accepted. Your API credit reservation is returned. Please review your prompt before trying again.", release };
}
