export const CREGIS_DEPOSIT_CREATE_FLAG = "VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED";

export function resolveCregisDepositCreateEnabled(value: unknown): boolean {
  return typeof value === "string" && value.trim().toLowerCase() === "true";
}

export function cregisDepositCreateEnabled(): boolean {
  return resolveCregisDepositCreateEnabled(
    import.meta.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED,
  );
}
