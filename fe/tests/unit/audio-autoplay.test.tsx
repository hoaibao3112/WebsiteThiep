import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import { AudioPlayer } from "@/components/shared/AudioPlayer";
import { CanvasCardView } from "@/components/card/CanvasCardView";
import type { CardDetail } from "@/types/card.types";

const howlPlayMock = vi.fn();
const howlPauseMock = vi.fn();
const howlUnloadMock = vi.fn();
const howlPlayingMock = vi.fn(() => false);
const capturedHowlConfigs: Array<{ src: string[]; onplay?: () => void; onplayerror?: () => void }> = [];

vi.mock("howler", () => {
  return {
    Howl: vi.fn().mockImplementation(function (config: { src: string[]; onplay?: () => void; onplayerror?: () => void }) {
      capturedHowlConfigs.push(config);
      return {
        play: howlPlayMock,
        pause: howlPauseMock,
        unload: howlUnloadMock,
        playing: howlPlayingMock,
      };
    }),
  };
});

describe("Audio autoplay for template & user-designed cards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedHowlConfigs.length = 0;
    howlPlayingMock.mockReturnValue(false);
    class MockResizeObserver {
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
    }
    global.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  });

  it("AudioPlayer starts playback immediately on mount and unlocks on click or custom unlock event", () => {
    render(<AudioPlayer musicUrl="/music/ngay-dau-tien.mp3" autoPlay={true} startOnGesture={true} />);

    expect(capturedHowlConfigs[0]?.src).toEqual(["/music/ngay-dau-tien.mp3"]);
    // Attempts playback exactly once on mount (no duplicate overlapping start)
    expect(howlPlayMock).toHaveBeenCalledTimes(1);

    // Simulating browser blocking initial autoplay, then user clicks anywhere
    act(() => {
      capturedHowlConfigs[0]?.onplayerror?.();
    });
    fireEvent.click(document.body);
    expect(howlPlayMock).toHaveBeenCalledTimes(2);

    // Custom unlock event from opening envelope button
    window.dispatchEvent(new CustomEvent("wedding-card-unlock-audio"));
    expect(howlPlayMock).toHaveBeenCalledTimes(3);
  });

  it("CanvasCardView (user-designed card) autoplays default music even when musicUrl is null", () => {
    const customCanvasCard: CardDetail = {
      id: "custom-canvas-1",
      slug: "thiep-tu-thiet-ke",
      cardCategory: "WEDDING",
      status: "ACTIVE",
      openingEffect: "NONE",
      fallingEffect: "NONE",
      musicUrl: null,
      isAutoPlay: true,
      primaryColor: "#D494A3",
      fontFamily: "Quicksand",
      greetingMessage: "Chúc mừng",
      events: [],
      photos: [],
      categoryData: {
        elements: [],
        canvasElements: [],
      } as unknown as CardDetail["categoryData"],
    };

    render(<CanvasCardView card={customCanvasCard} />);

    expect(capturedHowlConfigs[0]?.src).toEqual(["/music/le-duong.mp3"]);
    expect(howlPlayMock).toHaveBeenCalledTimes(1);
  });

  it("CanvasCardView resolves nested canvasDocument.musicUrl for custom designs", () => {
    const customCanvasCard: CardDetail = {
      id: "custom-canvas-2",
      slug: "thiep-tu-thiet-ke-2",
      cardCategory: "WEDDING",
      status: "ACTIVE",
      openingEffect: "NONE",
      fallingEffect: "NONE",
      musicUrl: null,
      isAutoPlay: true,
      primaryColor: "#D494A3",
      fontFamily: "Quicksand",
      greetingMessage: "Chúc mừng",
      events: [],
      photos: [],
      categoryData: {
        canvasDocument: { musicUrl: "/music/a-thousand-years.mp3" },
        canvasElements: [],
      } as unknown as CardDetail["categoryData"],
    };

    render(<CanvasCardView card={customCanvasCard} />);

    expect(capturedHowlConfigs[0]?.src).toEqual(["/music/a-thousand-years.mp3"]);
    expect(howlPlayMock).toHaveBeenCalledTimes(1);
  });
});
