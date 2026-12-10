import { describe, it, expect } from "vitest";
import {
  buildCalendarGrid,
  CALENDAR_DAY_HEADERS,
} from "@/components/wedding/templates/Template13GoldCreamLuxury";

describe("buildCalendarGrid", () => {
  it("dùng header tuần bắt đầu từ Thứ Hai", () => {
    expect([...CALENDAR_DAY_HEADERS]).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
  });

  it("Tháng 12/2026: ngày 1 rơi vào Thứ Ba, hàng 1 trống ở T2", () => {
    expect(buildCalendarGrid(2026, 11)).toEqual([
      [null, 1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12, 13],
      [14, 15, 16, 17, 18, 19, 20],
      [21, 22, 23, 24, 25, 26, 27],
      [28, 29, 30, 31, null, null, null],
    ]);
  });

  it("luôn trả về các hàng đủ 7 ô, tuần tự các ngày liên tiếp", () => {
    for (let month = 0; month < 12; month++) {
      const weeks = buildCalendarGrid(2026, month);
      const flat = weeks.flat();
      weeks.forEach((week) => expect(week).toHaveLength(7));
      const days = flat.filter((d): d is number => d !== null);
      const daysInMonth = new Date(2026, month + 1, 0).getDate();
      expect(days).toEqual(Array.from({ length: daysInMonth }, (_, i) => i + 1));
      // Không có ngày nào nằm ở cột Chủ nhật sai: mỗi cột cố định theo thứ.
      weeks.forEach((week) =>
        week.forEach((day, col) => {
          if (day === null) return;
          const weekday = (new Date(2026, month, day).getDay() + 6) % 7;
          expect(weekday).toBe(col);
        })
      );
    }
  });

  it("ngày 19/12/2026 (Thứ Bảy) nằm ở cột T7", () => {
    const weeks = buildCalendarGrid(2026, 11);
    const row = weeks.find((w) => w.includes(19));
    expect(row?.[5]).toBe(19);
    expect(new Date(2026, 11, 19).getDay()).toBe(6);
  });

  it("tháng bắt đầu bằng Chủ nhật không có ô trống đầu (Tháng 2/2026: 1 là CN)", () => {
    expect(new Date(2026, 1, 1).getDay()).toBe(0);
    expect(buildCalendarGrid(2026, 1)[0]).toEqual([null, null, null, null, null, null, 1]);
  });
});
