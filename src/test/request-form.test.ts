import { describe, expect, it } from "vitest";
import { requestToForm, checkUpload, DEFAULT_UPLOAD_LIMITS, parseUploadLimits, readRequestDetails, requestColumns, EMPTY_REQUEST_FORM } from "@/lib/request-form";

const MB = 1024 * 1024;

describe("request attachments", () => {
  it("allows an image up to 1 MB and refuses a larger one", () => {
    expect(checkUpload({ name: "logo.png", type: "image/png", size: MB }, DEFAULT_UPLOAD_LIMITS)).toBeNull();
    expect(checkUpload({ name: "logo.png", type: "image/png", size: MB + 1 }, DEFAULT_UPLOAD_LIMITS)).toBe("image_too_large");
  });

  it("allows a file up to 2 MB and refuses a larger one", () => {
    expect(checkUpload({ name: "brief.pdf", type: "application/pdf", size: 2 * MB }, DEFAULT_UPLOAD_LIMITS)).toBeNull();
    expect(checkUpload({ name: "brief.pdf", type: "application/pdf", size: 2 * MB + 1 }, DEFAULT_UPLOAD_LIMITS)).toBe("file_too_large");
  });

  it("refuses file kinds outside the allowed list", () => {
    expect(checkUpload({ name: "setup.exe", type: "application/x-msdownload", size: 10 }, DEFAULT_UPLOAD_LIMITS)).toBe("type");
    expect(checkUpload({ name: "icon.svg", type: "image/svg+xml", size: 10 }, DEFAULT_UPLOAD_LIMITS)).toBe("type");
  });

  it("uses the limits the admin saved and falls back to 1 MB / 2 MB", () => {
    expect(parseUploadLimits(null)).toEqual(DEFAULT_UPLOAD_LIMITS);
    const raised = parseUploadLimits({ imageMb: 3, fileMb: 5, maxFiles: 8 });
    expect(checkUpload({ name: "a.png", type: "image/png", size: 2 * MB }, raised)).toBeNull();
    expect(parseUploadLimits({ imageMb: 500, fileMb: -1 })).toMatchObject({ imageMb: 10, fileMb: 2 });
  });
});

describe("request answers", () => {
  it("keeps the domain name only when the client has a domain", () => {
    const form = { ...EMPTY_REQUEST_FORM, title: " Shop ", hasDomain: "no", domainName: "shop.com" };
    expect(requestColumns(form, []).specs.domain_name).toBeNull();
    const saved = requestColumns({ ...form, hasDomain: "yes" }, []);
    expect(saved.title).toBe("Shop");
    expect(readRequestDetails(saved.specs, saved.design_prefs)).toMatchObject({ hasDomain: "yes", domainName: "shop.com" });
  });

  it("reads requests the assistant created", () => {
    const details = readRequestDetails({ pages: ["Home"], features: ["Booking"], deadline: null }, { style: null, references: ["https://a.com"] });
    expect(details).toMatchObject({ pages: ["Home"], features: ["Booking"], deadline: "", references: ["https://a.com"], attachments: [] });
  });
});

describe("admin edit of a saved request", () => {
  it("keeps answers the form does not show and applies the edited ones", () => {
    const saved = {
      title: "Clinic",
      site_type: "website",
      description: "old",
      budget_min: null,
      budget_max: 500,
      specs: { pages: ["Home", "About"], has_domain: "no", source: "ai_assistant" },
      design_prefs: { style: "blue", references: ["https://a.com"], mood: "calm" },
    };
    const form = requestToForm(saved);
    expect(form).toMatchObject({ title: "Clinic", hasDomain: "no", budgetMax: 500, style: "blue", references: "https://a.com" });
    const next = requestColumns({ ...form, hasDomain: "yes", domainName: "clinic.com", description: "new" }, [], {
      specs: saved.specs,
      designPrefs: saved.design_prefs,
    });
    expect(next.description).toBe("new");
    expect(next.specs).toMatchObject({ pages: ["Home", "About"], source: "ai_assistant", has_domain: "yes", domain_name: "clinic.com", attachments: [] });
    expect(next.design_prefs).toMatchObject({ mood: "calm", style: "blue" });
  });
});
