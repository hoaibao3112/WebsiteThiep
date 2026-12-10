import { beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoSectionsUpdateSchema } from "../../src/schemas/album-photo.schema";

const mockFindUnique = vi.fn();
const mockTransaction = vi.fn();

vi.mock("../../src/lib/prisma", () => ({
  prisma: {
    card: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

vi.mock("../../src/services/media.service", () => ({
  MediaService: {
    assertValidImageFile: vi.fn(),
    uploadAlbumPhoto: vi.fn(),
    deleteByUrl: vi.fn(),
  },
}));

import { AlbumPhotoService } from "../../src/services/album-photo.service";

describe("PhotoSectionsUpdateSchema", () => {
  it("accepts valid section arrays and rejects unknown keys", () => {
    const valid = PhotoSectionsUpdateSchema.safeParse({
      bride: ["p1", "p2"],
      groom: [],
    });
    expect(valid.success).toBe(true);

    const invalid = PhotoSectionsUpdateSchema.safeParse({
      unknownSection: ["p1"],
    });
    expect(invalid.success).toBe(false);
  });
});

describe("AlbumPhotoService.updateSections", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("filters out photo IDs that do not belong to the card and persists cleaned sections", async () => {
    mockFindUnique.mockResolvedValue({ id: "card-1", accountId: "acc-1" });

    const txCardUpdate = vi.fn().mockResolvedValue({});
    mockTransaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $queryRaw: vi.fn().mockResolvedValue([]),
        cardPhoto: {
          findMany: vi.fn().mockResolvedValue([
            { id: "p1", url: "https://cdn/1.jpg", thumbUrl: null, caption: null, isCover: true, sortOrder: 0 },
            { id: "p2", url: "https://cdn/2.jpg", thumbUrl: null, caption: null, isCover: false, sortOrder: 1 },
          ]),
        },
        card: {
          findUniqueOrThrow: vi.fn().mockResolvedValue({
            categoryData: { photoSections: { groom: ["p2", "stale-id"] } },
          }),
          update: txCardUpdate,
        },
      };
      return callback(tx);
    });

    const result = await AlbumPhotoService.updateSections("thiep-549194", {
      bride: ["p1", "p1", "foreign-card-photo"],
    });

    expect(result.sections).toEqual({
      bride: ["p1"],
      groom: ["p2"],
    });
    expect(txCardUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "card-1" },
        data: expect.objectContaining({
          version: { increment: 1 },
        }),
      })
    );
  });
});
