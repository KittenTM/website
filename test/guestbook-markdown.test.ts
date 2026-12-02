import { describe, expect, it } from "bun:test";
import { renderGuestbookMarkdown } from "../src/guestbook/markdown";

describe("Group Wall Markdown", () => {
  it("renders common Markdown formatting", () => {
    const html = renderGuestbookMarkdown(
      "**bold** and *italic*\n\n- first\n- second\n\n`code`",
    );

    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<code>code</code>");
  });

  it("escapes raw HTML and renders embedded image syntax as alt text", () => {
    const html = renderGuestbookMarkdown(
      '<script>alert("xss")</script>\n\n![tracking image](https://example.test/pixel.png)',
    );

    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("tracking image");
  });

  it("does not render unsafe link protocols", () => {
    const html = renderGuestbookMarkdown("[unsafe](javascript:alert(1))");

    expect(html).not.toContain('href="javascript:');
  });
});
