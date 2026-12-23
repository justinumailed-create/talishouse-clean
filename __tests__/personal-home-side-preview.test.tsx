import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../lib/i18n/client";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";
import { personalHomeEditorSidePreview } from "../lib/talispros/personal-home";
import PersonalHomeSidePreview from "../components/talispros/personal-home/PersonalHomeSidePreview";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/app/talispros/home/actions", () => ({
  savePersonalHomeAction: vi.fn(),
  resetPersonalHomeAction: vi.fn(),
}));
vi.mock("@/app/talispros/mapsite/dashboard-actions", () => ({
  saveMapSiteBrandingAction: vi.fn(),
}));

import PersonalHomeEditor from "../components/talispros/personal-home/PersonalHomeEditor";
import type { PersonalHomeContent, PersonalHomeDefaults } from "../lib/talispros/personal-home";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

const defaults: PersonalHomeDefaults = {
  imageUrl: "/default-button.jpg",
  kicker: "Welcome",
  headline: "Jane Doe",
  contactName: "Jane Doe",
  writeUp: "Default write-up",
  buttons: [{ label: "Open Mapsite", href: "/map/dc06", kind: "link" }],
};

function saved(sideMedia: PersonalHomeContent["sideMedia"]): PersonalHomeContent {
  return {
    imageUrl: "/button-photo.jpg",
    kicker: null,
    headline: null,
    contactName: null,
    contactPhone: null,
    contactEmail: null,
    writeUp: null,
    buttons: [],
    sideMedia,
    updatedAt: null,
  };
}

function renderPreview(kind: "" | "image" | "video" | "embed", url: string, locale: "en" | "de" = "en") {
  return renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <PersonalHomeSidePreview kind={kind} url={url} />
    </LocaleProvider>,
  );
}

function renderEditor(sideMedia: PersonalHomeContent["sideMedia"]) {
  return renderToStaticMarkup(
    <LocaleProvider locale="en">
      <PersonalHomeEditor
        fastCode="dc06"
        saved={saved(sideMedia)}
        defaults={defaults}
        initialOpen
      />
    </LocaleProvider>,
  );
}

describe("personal home editor side preview helper", () => {
  it("hides the preview when the left side is the same as the top button photo", () => {
    expect(personalHomeEditorSidePreview("", "")).toEqual({ mode: "hidden" });
    expect(personalHomeEditorSidePreview("", "/left.jpg")).toEqual({ mode: "hidden" });
    expect(personalHomeEditorSidePreview(null, "/left.jpg")).toEqual({ mode: "hidden" });
    expect(personalHomeEditorSidePreview("image", "")).toEqual({ mode: "hidden" });
    expect(personalHomeEditorSidePreview("video", "   ")).toEqual({ mode: "hidden" });
  });

  it("shows a still image when a different left-side picture is chosen", () => {
    expect(personalHomeEditorSidePreview("image", "https://cdn.example/left.jpg")).toEqual({
      mode: "image",
      url: "https://cdn.example/left.jpg",
    });
  });

  it("uses a video placeholder for MP4, YouTube and Vimeo, never a live player", () => {
    expect(personalHomeEditorSidePreview("video", "https://cdn.example/clip.mp4")).toEqual({
      mode: "video",
    });
    expect(
      personalHomeEditorSidePreview("embed", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toEqual({ mode: "video" });
    expect(personalHomeEditorSidePreview("embed", "https://youtu.be/dQw4w9WgXcQ")).toEqual({
      mode: "video",
    });
    expect(personalHomeEditorSidePreview("embed", "https://vimeo.com/123456789")).toEqual({
      mode: "video",
    });
    expect(personalHomeEditorSidePreview("image", "https://cdn.example/clip.mp4")).toEqual({
      mode: "video",
    });
    expect(personalHomeEditorSidePreview("embed", "https://example.com/not-a-video")).toEqual({
      mode: "hidden",
    });
  });
});

describe("PersonalHomeSidePreview", () => {
  it("renders nothing for same-as-top-button-photo", () => {
    expect(renderPreview("", "")).toBe("");
  });

  it("renders the chosen still image", () => {
    const html = renderPreview("image", "https://cdn.example/left.jpg");
    expect(html).toContain('data-testid="personal-home-side-preview-image"');
    expect(html).toContain('src="https://cdn.example/left.jpg"');
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<iframe");
    expect(html).toContain(en.personalHome.edit.sidePreview);
  });

  it("renders a green-screen video badge for MP4, YouTube and Vimeo", () => {
    for (const [kind, url] of [
      ["video", "https://cdn.example/clip.mp4"],
      ["embed", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
      ["embed", "https://vimeo.com/123456789"],
    ] as const) {
      const html = renderPreview(kind, url);
      expect(html).toContain('data-testid="personal-home-side-preview-video"');
      expect(html).toContain("bg-[#00b140]");
      expect(html).toContain(en.personalHome.edit.sideVideoBadge);
      expect(html).not.toContain("<video");
      expect(html).not.toContain("<iframe");
      expect(html).not.toContain(url);
    }
  });

  it("uses German preview copy", () => {
    const html = renderPreview("video", "https://cdn.example/clip.mp4", "de");
    expect(html).toContain(de.personalHome.edit.sidePreview);
    expect(html).toContain(de.personalHome.edit.sideVideoBadge);
  });
});

describe("Edit Home Page wiring", () => {
  it("keeps the top button photo preview and adds the left-side preview in shared editor code", () => {
    const editor = read("components/talispros/personal-home/PersonalHomeEditor.tsx");
    expect(editor).toContain("PersonalHomeSidePreview");
    expect(editor).toContain('data-testid="personal-home-button-photo-preview"');
    expect(editor).toContain("<PersonalHomeSidePreview kind={sideKind} url={sideUrl} />");
    expect(editor).not.toContain("<video");
    expect(editor).not.toContain("<iframe");
    const page = read("app/home/[fastCode]/page.tsx");
    expect(page).toContain("PersonalHomeEditor");
  });

  it("keeps EN and DE preview copy free of em dashes and brand mistakes", () => {
    for (const copy of [en.personalHome.edit, de.personalHome.edit]) {
      expect(copy.sidePreview).toBeTruthy();
      expect(copy.sidePreviewAlt).toBeTruthy();
      expect(copy.sideVideoBadge).toBeTruthy();
      expect(copy.leftPanelPhotoHint).toBeTruthy();
      expect(copy.buttonPhotoSizeHint).toBeTruthy();
      expect(`${copy.sidePreview} ${copy.sidePreviewAlt} ${copy.sideVideoBadge}`).not.toMatch(
        /[—–]/,
      );
      expect(`${copy.sidePreview} ${copy.sidePreviewAlt} ${copy.leftPanelPhotoHint}`).not.toMatch(
        /Kyptronix|scraped|TODO|TBD/i,
      );
    }
    expect(Object.keys(de.personalHome.edit).sort()).toEqual(Object.keys(en.personalHome.edit).sort());
  });

  it("shows no left-side preview when the left side matches the top button photo", () => {
    const html = renderEditor(null);
    expect(html).toContain('data-testid="personal-home-editor"');
    expect(html).toContain('data-testid="personal-home-button-photo-preview"');
    expect(html).toContain('data-testid="personal-home-button-photo-size"');
    expect(html).toContain(en.personalHome.edit.buttonPhotoSizeHint);
    expect(html).toContain('src="/button-photo.jpg"');
    expect(html).not.toContain('data-testid="personal-home-side-preview"');
  });

  it("shows the left-side image preview when a different picture is saved", () => {
    const html = renderEditor({ kind: "image", url: "https://cdn.example/left.jpg" });
    expect(html).toContain('data-testid="personal-home-side-preview-image"');
    expect(html).toContain('data-testid="personal-home-side-photo-size"');
    expect(html).toContain(en.personalHome.edit.leftPanelPhotoHint);
    expect(html).toContain('src="https://cdn.example/left.jpg"');
    expect(html).toContain('src="/button-photo.jpg"');
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<iframe");
  });

  it("shows the video placeholder for a saved MP4, YouTube or Vimeo left side", () => {
    const mp4 = renderEditor({ kind: "video", url: "https://cdn.example/clip.mp4" });
    expect(mp4).toContain('data-testid="personal-home-side-preview-video"');
    expect(mp4).not.toContain("<video");
    expect(mp4).not.toContain("https://cdn.example/clip.mp4");

    const youtube = renderEditor({
      kind: "embed",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      provider: "youtube",
    });
    expect(youtube).toContain('data-testid="personal-home-side-preview-video"');
    expect(youtube).not.toContain("<iframe");
    expect(youtube).not.toContain("youtube.com/embed");

    const vimeo = renderEditor({
      kind: "embed",
      url: "https://vimeo.com/123456789",
      provider: "vimeo",
    });
    expect(vimeo).toContain('data-testid="personal-home-side-preview-video"');
    expect(vimeo).not.toContain("<iframe");
    expect(vimeo).not.toContain("player.vimeo.com");
  });
});
