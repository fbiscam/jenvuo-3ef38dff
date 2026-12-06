import { createServerFn } from "@tanstack/react-start";
import { botAccessSchema, botSaveSchema, botLicenseSchema } from "./bot-controls";

export const getBotControls = createServerFn({ method: "POST" }).inputValidator((v: unknown) => botAccessSchema.parse(v ?? {}))
  .handler(async ({ data }) => {
    const { readBotAdmin } = await import("./bot-controls-admin.server");
    return readBotAdmin(data.token);
  });
export const saveBotControls = createServerFn({ method: "POST" }).inputValidator((v: unknown) => botSaveSchema.parse(v))
  .handler(async ({ data }) => {
    const { writeBotAdmin } = await import("./bot-controls-admin.server");
    return writeBotAdmin(data);
  });
export const saveBotLicenseControl = createServerFn({ method: "POST" }).inputValidator((v: unknown) => botLicenseSchema.parse(v))
  .handler(async ({ data }) => {
    const { writeBotLicense } = await import("./bot-controls-admin.server");
    return writeBotLicense(data);
  });