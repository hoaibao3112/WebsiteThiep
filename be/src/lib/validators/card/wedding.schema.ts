import { z } from "zod";
import { EventSchema } from "./event.schema";
import { Album3DConfigSchema } from "../../../schemas/album-3d.schema";

const ParentInfoSchema = z.object({
  fatherName: z.string().nullable().optional(),
  motherName: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  isPassedAwayFather: z.boolean().default(false),
  isPassedAwayMother: z.boolean().default(false),
});

const PersonBioSchema = z.object({
  fullName: z.string().min(1, "Họ tên không được để trống"),
  shortName: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional().or(z.literal("")),
  birthOrder: z.string().nullable().optional(), // "Trưởng nam", "Út nữ"...
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  parents: ParentInfoSchema.nullable().optional(),
  story: z.string().nullable().optional(),
});

const LoveStoryMilestoneSchema = z.object({
  title: z.string().trim().max(120).default(""),
  date: z.string().trim().max(80).default(""),
  description: z.string().trim().max(1_000).nullable().optional(),
  imageUrl: z.string().nullable().optional().or(z.literal("")),
});

const WeddingPhotoSchema = z.object({
  id: z.string().nullable().optional(),
  url: z.string().min(1),
  alt: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  thumbUrl: z.string().nullable().optional(),
  isCover: z.boolean().nullable().optional(),
  category: z.enum(["ALL", "STUDIO", "OUTDOOR"]).nullable().optional(),
});

import { CanvasElementSchema, CanvasDocumentSchema } from "./canvas-element.schema";
import { WeddingSceneDocumentSchema } from "./wedding-scene.schema";
import { EnvelopeConfigSchema } from "../../../schemas/envelope.schema";

export const DressCodeSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  colors: z.array(z.string()).optional(),
  note: z.string().optional(),
});

export const TimelineEventSchema = z.object({
  time: z.string(),
  title: z.string(),
  icon: z.string().optional(),
});

export const WeddingPassSchema = z.object({
  enabled: z.boolean().default(false),
  passType: z.enum(["boarding-pass", "cinema-ticket", "vintage-stamp"]).default("boarding-pass"),
  title: z.string().trim().max(160).optional(),
  departing: z.string().trim().max(100).optional(),
  arriving: z.string().trim().max(100).optional(),
  gate: z.string().trim().max(30).optional(),
  seat: z.string().trim().max(50).optional(),
  boardingTime: z.string().trim().max(50).optional(),
  passengerName: z.string().trim().max(120).optional(),
  waxSealStyle: z.enum(["dove-rose-gold", "song-hy-red", "gold-royal", "none"]).optional(),
  ribbonStyle: z.enum(["silk-champagne", "none"]).optional(),
  flowerCornerStyle: z.enum(["peony-blush", "olive-gold", "none"]).optional(),
  note: z.string().trim().max(500).optional(),
});

export type WeddingPassConfig = z.infer<typeof WeddingPassSchema>;

export const WeddingDataSchema = z.object({
  cardCategory: z.literal("WEDDING"),
  ceremonyAnnouncementType: z.enum(["VU_QUY", "TAN_HON", "THANH_HON"]).nullable().optional(),
  heroSubtitle: z.string().nullable().optional(),
  headerSubtitle: z.string().nullable().optional(),
  headerDate: z.string().nullable().optional(),
  invitationTitle: z.string().nullable().optional(),
  coverPhotoUrl: z.string().nullable().optional().or(z.literal("")),
  isReverseOrder: z.boolean().optional().default(false),
  videoUrl: z.string().max(2000).nullable().optional(),
  groom: PersonBioSchema,
  bride: PersonBioSchema,
  greeting: z.string().nullable().optional(),
  loveStory: z.array(LoveStoryMilestoneSchema).default([]),
  timelineEvents: z.array(TimelineEventSchema).optional().default([]),
  dressCode: DressCodeSchema.optional(),
  weddingPass: WeddingPassSchema.optional(),
  events: z.array(EventSchema).optional().default([]),
  photos: z.array(WeddingPhotoSchema).optional().default([]),
  album3d: Album3DConfigSchema.optional(),
  canvas: CanvasDocumentSchema.optional(),
  canvasElements: z.array(CanvasElementSchema).optional(),
  canvasDocument: WeddingSceneDocumentSchema.optional(),
  envelopeConfig: EnvelopeConfigSchema.optional(),
  elementAnimations: z.record(z.unknown()).optional(),
  canvasWidth: z.number().optional(),
  canvasHeight: z.number().optional(),
  canvasBackgroundColor: z.string().optional(),
  canvasBackgroundPattern: z.enum(["none", "flower-small", "flower-large"]).optional(),
  showBottomToolbar: z.boolean().optional(),
  showWishButton: z.boolean().optional(),
  showGiftQR: z.boolean().optional(),
  showRSVP: z.boolean().optional(),
  fieldPositions: z.record(z.unknown()).optional(),
  fieldScales: z.record(z.unknown()).optional(),
}).passthrough();

export type WeddingData = z.infer<typeof WeddingDataSchema>;
