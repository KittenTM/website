export function isGuestbookThread(entries) {
  const pending = entries.map((entry) => ({ entry, parentId: null }));

  while (pending.length > 0) {
    const { entry, parentId } = pending.pop();
    if (
      typeof entry !== "object" ||
      entry === null ||
      typeof entry.id !== "number" ||
      entry.parentId !== parentId ||
      typeof entry.name !== "string" ||
      typeof entry.message !== "string" ||
      typeof entry.createdAt !== "string" ||
      typeof entry.canManage !== "boolean" ||
      !Array.isArray(entry.replies)
    ) {
      return false;
    }

    for (const reply of entry.replies) {
      pending.push({ entry: reply, parentId: entry.id });
    }
  }
  return true;
}

export function flattenGuestbookEntries(entries) {
  const flattened = [];
  const pending = [];

  for (let index = entries.length - 1; index >= 0; index -= 1) {
    pending.push({ entry: entries[index], depth: 0 });
  }

  while (pending.length > 0) {
    const { entry, depth } = pending.pop();
    flattened.push({ ...entry, depth });
    for (let index = entry.replies.length - 1; index >= 0; index -= 1) {
      pending.push({ entry: entry.replies[index], depth: depth + 1 });
    }
  }
  return flattened;
}
