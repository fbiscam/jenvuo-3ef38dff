import { copierSettingsSchema } from "./copier-settings";
import { z } from "zod";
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
export const saveCopierSettings=createServerFn({method:'POST'}).inputValidator((v:unknown)=>botAccessSchema.extend({settings:copierSettingsSchema,expected_updated_at:z.string().datetime()}).parse(v)).handler(async({data})=>{const {writeCopierAdmin}=await import('./bot-controls-admin.server');return writeCopierAdmin(data);});
