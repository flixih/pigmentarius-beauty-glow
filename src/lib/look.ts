// Each service's colour as the salon had it in Goldie (so the calendar looks the way the team knows it),
// and its length as the owner gave it in the questionnaire.
const LOOK: Record<string, [string, number]> = {
  "57d777eb-d4ce-4e54-ad1c-aa3771a9157e": ["#EA477F", 30], // Corte de Cabello
  "1b13d0f0-2a98-4f70-bd78-8ebe7a0a9d9f": ["#F9B424", 60], // Coloración
  "281c4626-911b-4d2f-be7a-89be561c83c7": ["#FFD700", 180], // Highlights
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c01": ["#FFD700", 240], // Balayage
  "8bf9375d-a654-4e49-9d9e-bb4f4a01ffdc": ["#EA477F", 60], // Keratina
  "627563f8-a890-4012-897d-b811d2856c76": ["#EA477F", 90], // Botox Capilar
  "c649399f-30a2-4b28-a8e7-969547213f3a": ["#FF69B4", 120], // Cirugía Plástica Capilar
  "10c7616c-df18-466a-9e5a-93f2e48c1aa5": ["#E5C499", 90], // Brazilian Blowout
  "9de6c725-cdd4-44e9-8112-bfe84b15a555": ["#FFD700", 120], // Microblading
  "c44087b4-7439-4cf6-804f-a6b3cef2a3aa": ["#F9B424", 15], // Wax y Diseño de Cejas
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c02": ["#FF944F", 60], // Laminado de Cejas
  "cd5f4717-6d65-44e9-81f7-10fe8feca346": ["#FFD700", 60], // Sombreado de Cejas
  "f3e59847-1389-5dbe-a81c-33cf6b3eb1cc": ["#FFD700", 120], // Cejas Permanentes
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c03": ["#FFD700", 90], // Retoque de Cejas
  "8aad6574-fe96-4db4-99c8-e6bda4ab303e": ["#FFD700", 60], // Maquillaje Permanente Labios
  "73bd26c7-f095-4f0d-909d-a253f3a62e82": ["#FFD700", 120], // Delineado Permanente
  "42b5c161-315a-4223-87b4-da2d2c8d2129": ["#F9B424", 15], // Láser · Rostro
  "4369aed5-9a4e-41da-af26-720b94801f9b": ["#FF944F", 15], // Láser · Bigote
  "581be707-7f46-4e00-a1e9-7ad0917af4b6": ["#FF944F", 75], // Láser · Mentón
  "148d71e0-c18a-4a69-9658-e8a962674ee1": ["#DC143C", 15], // Láser · Axilas
  "336b473b-f016-45c8-bc74-a9ac4a7a22a4": ["#FF944F", 60], // Láser · Piernas
  "6797e7f1-3ebe-4a72-8447-1c0ad3ba1e81": ["#FF944F", 15], // Láser · Bikini
  "80cb73ef-80d7-4830-9f5f-5c8cbd107649": ["#FF944F", 30], // Láser · Brazilian
  "358c6de5-5f4b-4c59-bb17-c7e12df5654a": ["#FF944F", 60], // Láser · Cuerpo
  "3935dcb1-0eda-4eb1-a5ed-d61e7fe9198c": ["#FF944F", 60], // Shellac / Gel
  "db7e67be-dcf4-430b-b4bf-34a34bcf1aeb": ["#00BFFF", 60], // Pedicura
  "8dec4e59-3ca8-4d9d-b16e-1120af584e40": ["#FFD700", 60], // Facial
  // Services kept for the Goldie history
  "71a25405-4ae9-5de2-be5b-dff5485a5528": ["#EA477F", 35], // Blower
  "34a1a857-40b4-58e1-b262-60d3e5a6902f": ["#EA477F", 30], // Plancha
  "69ac7d96-47f2-5860-ac19-bcde207aae7a": ["#FF69B4", 60], // Peinado
  "2a133259-ccfa-5558-940e-683a1b1a05ba": ["#EA477F", 60], // Tratamiento capilar
  "a794eb2b-60d1-5d93-a99d-efab945644c3": ["#FF69B4", 60], // Maquillaje
  "984fc861-39a1-5fff-9c7c-0ef9a117a0e5": ["#F9B424", 20], // Depilación
  "7dbdfb1f-98b4-508d-a592-20cfc1c58f60": ["#FF944F", 45], // Láser
  "b21efa75-b88f-59c1-b03c-994a05e82808": ["#BC8F8F", 60], // Manicura
  "4646f9d2-d8ea-4d45-9d6e-c31ef931a309": ["#F9B424", 20], // Wax de Cejas (antes)
};
const NONE = "#A99AA2";

export const svcColor = (id?: string | null) => (id && LOOK[id]?.[0]) || NONE;
/** Usual minutes for a service, or undefined when the salon never set one. */
export const svcMinutes = (id?: string | null) => (id ? LOOK[id]?.[1] : undefined);
/** Dark text on light colours (yellow, gold, sky), white on the rest. */
export const inkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#2B0F1F" : "#FFFFFF";
};
