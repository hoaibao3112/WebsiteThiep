import { describe, expect, it } from "vitest";
import { mergeAlbumPages } from "../../src/services/album-pages";

const CLOUD = "https://res.cloudinary.com/demo/image/upload/v1/cardvite";

describe("mergeAlbumPages", () => {
  it("giữ trang owner và nối ảnh guest mới vào cuối", () => {
    const result = mergeAlbumPages(
      [{ id: "o1", url: "https://drive.example/a.jpg", sortOrder: 0 }],
      [{ id: "p1", url: `${CLOUD}/1.jpg`, caption: null }]
    );
    expect(result.map((p) => [p.id, p.source])).toEqual([
      ["o1", "owner"],
      ["p1", "guest"],
    ]);
    expect(result.map((p) => p.sortOrder)).toEqual([0, 1]);
  });

  it("bỏ trang guest đã bị xóa khỏi CardPhoto (state cũ của editor)", () => {
    const result = mergeAlbumPages(
      [
        { id: "p1", url: `${CLOUD}/1.jpg`, sortOrder: 0, source: "guest" },
        { id: "p2", url: `${CLOUD}/2.jpg`, sortOrder: 1, source: "guest" },
      ],
      [{ id: "p2", url: `${CLOUD}/2.jpg`, caption: null }]
    );
    expect(result.map((p) => p.id)).toEqual(["p2"]);
  });

  it("giữ thứ tự guest theo editor đã sắp xếp", () => {
    const result = mergeAlbumPages(
      [
        { id: "p2", url: `${CLOUD}/2.jpg`, sortOrder: 0, source: "guest" },
        { id: "p1", url: `${CLOUD}/1.jpg`, sortOrder: 1, source: "guest" },
      ],
      [
        { id: "p1", url: `${CLOUD}/1.jpg`, caption: null },
        { id: "p2", url: `${CLOUD}/2.jpg`, caption: null },
      ]
    );
    expect(result.map((p) => p.id)).toEqual(["p2", "p1"]);
  });

  it("nhận diện ảnh guest theo url kể cả khi thiếu tag source", () => {
    const result = mergeAlbumPages(
      [{ id: "old", url: `${CLOUD}/1.jpg`, sortOrder: 0 }],
      [{ id: "p1", url: `${CLOUD}/1.jpg`, caption: "Cưới" }]
    );
    expect(result).toEqual([{ id: "p1", url: `${CLOUD}/1.jpg`, caption: "Cưới", sortOrder: 0, source: "guest" }]);
  });

  it("không đưa caption null vào kết quả và bỏ qua phần tử thiếu url", () => {
    const result = mergeAlbumPages([{ id: "x", sortOrder: 0 }, null, "abc"], [{ id: "p1", url: `${CLOUD}/1.jpg`, caption: null }]);
    expect(result).toHaveLength(1);
    expect(result[0]).not.toHaveProperty("caption");
  });

  it("không tạo trang trùng khi cùng một url xuất hiện nhiều lần", () => {
    const result = mergeAlbumPages(
      [
        { id: "p1", url: `${CLOUD}/1.jpg`, sortOrder: 0, source: "guest" },
        { id: "p1b", url: `${CLOUD}/1.jpg`, sortOrder: 1, source: "guest" },
      ],
      [{ id: "p1", url: `${CLOUD}/1.jpg`, caption: null }]
    );
    expect(result).toHaveLength(1);
  });
});