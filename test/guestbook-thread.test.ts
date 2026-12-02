import { describe, expect, it } from "bun:test";
import {
  flattenGuestbookEntries,
  isGuestbookThread,
} from "../src/guestbook/thread";

describe("Group Wall reply threads", () => {
  it("validates and flattens nested replies in display order", () => {
    const entries = [
      {
        id: 1,
        parentId: null,
        name: "Original",
        message: "Root",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
        replies: [
          {
            id: 2,
            parentId: 1,
            name: "Reply",
            message: "Child",
            createdAt: "2026-12-02T10:01:00.000Z",
            canManage: false,
            replies: [
              {
                id: 3,
                parentId: 2,
                name: "Nested reply",
                message: "Grandchild",
                createdAt: "2026-12-02T10:02:00.000Z",
                canManage: false,
                replies: [],
              },
            ],
          },
        ],
      },
    ];

    expect(isGuestbookThread(entries)).toBe(true);
    expect(flattenGuestbookEntries(entries).map(({ id, depth }) => [id, depth])).toEqual([
      [1, 0],
      [2, 1],
      [3, 2],
    ]);
  });

  it("rejects a reply attached to the wrong parent", () => {
    const entries = [
      {
        id: 1,
        parentId: null,
        name: "Original",
        message: "Root",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
        replies: [
          {
            id: 2,
            parentId: 9,
            name: "Reply",
            message: "Child",
            createdAt: "2026-12-02T10:01:00.000Z",
            canManage: false,
            replies: [],
          },
        ],
      },
    ];

    expect(isGuestbookThread(entries)).toBe(false);
  });
});
