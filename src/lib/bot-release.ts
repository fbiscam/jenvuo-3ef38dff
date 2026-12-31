/** Update only when the matching owner-compiled customer archive has been released. */
export const CUSTOMER_BOT_RELEASE = {
  version: "8.10",
  title: "JX Bot v8.10",
  filename: "JX_EA_v8.10.zip",
  storagePath: "releases/JX_EA_v8.10.zip",
} as const;
/** No customer receiver binary is released until the owner compiles and demo-verifies it. */
export const TERMINAL_COPIER_RELEASE = { verified: false, version: "1.00", title: "JX Terminal Copier", filename: "JX_Terminal_Copier.zip", storagePath: "releases/JX_Terminal_Copier.zip" } as const;
