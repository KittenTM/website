import { computed, defineComponent, onMounted, ref } from "vue";
import { useLocale } from "../../locales";
import {
  MAX_GUESTBOOK_MESSAGE_LENGTH,
  MAX_GUESTBOOK_NAME_LENGTH,
} from "../../guestbook/constants";
import { renderGuestbookMarkdown } from "../../guestbook/markdown";
import {
  flattenGuestbookEntries,
  isGuestbookThread,
} from "../../guestbook/thread";

const GROUP_WALL_PAGE_SIZE = 10;

function getInitialPage() {
  const rawPage = new URLSearchParams(window.location.search).get("page");
  if (!rawPage) return 1;
  if (!/^[1-9]\d*$/.test(rawPage)) return 1;
  const parsedPage = Number(rawPage);
  return Number.isSafeInteger(parsedPage) ? parsedPage : 1;
}

function isPagination(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    Number.isSafeInteger(value.page) &&
    Number.isSafeInteger(value.pageSize) &&
    Number.isSafeInteger(value.total) &&
    Number.isSafeInteger(value.totalPages) &&
    value.page >= 1 &&
    value.pageSize === GROUP_WALL_PAGE_SIZE &&
    value.total >= 0 &&
    value.totalPages >= 0
  );
}

export default defineComponent({
  setup() {
    const { locale, t } = useLocale();
    const entries = ref([]);
    const threadEntries = computed(() => flattenGuestbookEntries(entries.value));
    const page = ref(getInitialPage());
    const pagination = ref({
      page: page.value,
      pageSize: GROUP_WALL_PAGE_SIZE,
      total: 0,
      totalPages: 0,
    });
    const ownerName = ref(null);
    const name = ref("");
    const editName = ref("");
    const editMessage = ref("");
    const editingEntryId = ref(null);
    const isLoading = ref(true);
    const isSaving = ref(false);
    const isSubmitting = ref(false);
    const isCopyingRecoveryCode = ref(false);
    const replyingToId = ref(null);
    const replyMessage = ref("");
    const recoveryCode = ref("");
    const loadErrorKey = ref("");
    const statusKey = ref("");
    const firstItem = computed(() =>
      pagination.value.total === 0
        ? 0
        : (pagination.value.page - 1) * pagination.value.pageSize + 1,
    );
    const lastItem = computed(() =>
      Math.min(
        pagination.value.page * pagination.value.pageSize,
        pagination.value.total,
      ),
    );
    const pageButtons = computed(() => {
      const { page: currentPage, totalPages } = pagination.value;
      if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
      }

      const firstVisible = Math.max(2, currentPage - 2);
      const lastVisible = Math.min(totalPages - 1, currentPage + 2);
      const pages = [1];
      if (firstVisible > 2) pages.push(null);
      for (let pageNumber = firstVisible; pageNumber <= lastVisible; pageNumber += 1) {
        pages.push(pageNumber);
      }
      if (lastVisible < totalPages - 1) pages.push(null);
      pages.push(totalPages);
      return pages;
    });

    function formatDate(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return value;
      return date.toLocaleString(locale.value === "ja" ? "ja-JP" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }

    function updatePageAddress(nextPage) {
      const url = new URL(window.location.href);
      if (nextPage === 1) url.searchParams.delete("page");
      else url.searchParams.set("page", String(nextPage));
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }

    async function loadMessages() {
      isLoading.value = true;
      loadErrorKey.value = "";
      try {
        const response = await fetch(
          `/api/guestbook?page=${page.value}&pageSize=${GROUP_WALL_PAGE_SIZE}`,
          { headers: { Accept: "application/json" }, cache: "no-store" },
        );
        if (response.status === 503) {
          throw new Error("Group Wall D1 binding is not configured.");
        }
        if (!response.ok) {
          throw new Error(
            `Group Wall request failed with status ${response.status}.`,
          );
        }

        const payload = await response.json();
        if (
          typeof payload !== "object" ||
          payload === null ||
          !Array.isArray(payload.entries) ||
          !isGuestbookThread(payload.entries) ||
          !isPagination(payload.pagination) ||
          !(payload.ownerName === null || typeof payload.ownerName === "string")
        ) {
          throw new Error("Group Wall response has an invalid shape.");
        }

        entries.value = payload.entries;
        ownerName.value = payload.ownerName;
        if (ownerName.value !== null) name.value = ownerName.value;
        pagination.value = payload.pagination;
        if (page.value !== payload.pagination.page) {
          page.value = payload.pagination.page;
          updatePageAddress(page.value);
        }
      } catch (error) {
        console.error("Unable to load Group Wall messages.", error);
        loadErrorKey.value =
          error instanceof Error &&
          error.message === "Group Wall D1 binding is not configured."
            ? "guestbookNotConfigured"
            : "guestbookLoadError";
      } finally {
        isLoading.value = false;
      }
    }

    function validateEdit() {
      const name = editName.value.trim();
      const message = editMessage.value.trim();
      if (name.length === 0 || name.length > MAX_GUESTBOOK_NAME_LENGTH) {
        statusKey.value = "guestbookNameInvalid";
        return null;
      }
      if (
        message.length === 0 ||
        message.length > MAX_GUESTBOOK_MESSAGE_LENGTH
      ) {
        statusKey.value = "guestbookMessageInvalid";
        return null;
      }
      return { name, message };
    }

    function startEditing(entry) {
      editingEntryId.value = entry.id;
      editName.value = entry.name;
      editMessage.value = entry.message;
      statusKey.value = "";
    }

    function cancelEditing() {
      editingEntryId.value = null;
      editName.value = "";
      editMessage.value = "";
    }

    function toggleReply(entry) {
      replyingToId.value = replyingToId.value === entry.id ? null : entry.id;
      replyMessage.value = "";
      statusKey.value = "";
    }

    async function replyToEntry(entry) {
      if (isSubmitting.value) return;
      const authorName = ownerName.value ?? name.value.trim();
      const message = replyMessage.value.trim();
      if (authorName.length === 0 || authorName.length > MAX_GUESTBOOK_NAME_LENGTH) {
        statusKey.value = "guestbookNameInvalid";
        return;
      }
      if (message.length === 0 || message.length > MAX_GUESTBOOK_MESSAGE_LENGTH) {
        statusKey.value = "guestbookMessageInvalid";
        return;
      }

      isSubmitting.value = true;
      statusKey.value = "";
      try {
        const response = await fetch("/api/guestbook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: authorName, message, parentId: entry.id }),
        });
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
          } else if (payload?.error === "rate_limited") {
            statusKey.value = "guestbookRateLimited";
          } else {
            statusKey.value =
              payload?.error === "invalid_name"
                ? "guestbookNameInvalid"
                : payload?.error === "invalid_message"
                  ? "guestbookMessageInvalid"
                  : "guestbookReplyFailed";
          }
          return;
        }
        if (payload?.success !== true || typeof payload.recoveryCode !== "string") {
          throw new Error("Group Wall reply response has an invalid shape.");
        }

        ownerName.value = ownerName.value ?? authorName;
        name.value = ownerName.value;
        replyMessage.value = "";
        replyingToId.value = null;
        recoveryCode.value = payload.recoveryCode;
        statusKey.value = "guestbookReplyPosted";
        await loadMessages();
      } catch (error) {
        console.error("Unable to reply to a Group Wall message.", error);
        statusKey.value = "guestbookReplyFailed";
      } finally {
        isSubmitting.value = false;
      }
    }

    function cancelReply() {
      replyingToId.value = null;
      replyMessage.value = "";
    }

    async function copyRecoveryCode() {
      if (!recoveryCode.value || isCopyingRecoveryCode.value) return;
      isCopyingRecoveryCode.value = true;
      try {
        await navigator.clipboard.writeText(recoveryCode.value);
        statusKey.value = "guestbookRecoveryCopied";
      } catch (error) {
        console.error("Unable to copy the Group Wall recovery code.", error);
        statusKey.value = "guestbookRecoveryCopyFailed";
      } finally {
        isCopyingRecoveryCode.value = false;
      }
    }

    async function saveEdit(entry) {
      if (isSaving.value) return;
      const submission = validateEdit();
      if (!submission) return;

      isSaving.value = true;
      statusKey.value = "";
      try {
        const response = await fetch(`/api/guestbook/${entry.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submission),
        });
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
          } else if (payload?.error === "rate_limited") {
            statusKey.value = "guestbookRateLimited";
          } else {
            statusKey.value = "guestbookUpdateFailed";
          }
          return;
        }
        cancelEditing();
        statusKey.value = "guestbookUpdated";
        await loadMessages();
      } catch (error) {
        console.error("Unable to update a Group Wall message.", error);
        statusKey.value = "guestbookUpdateFailed";
      } finally {
        isSaving.value = false;
      }
    }

    async function deleteEntry(entry) {
      if (isSaving.value || !window.confirm(t("guestbookDeleteConfirm"))) {
        return;
      }

      isSaving.value = true;
      statusKey.value = "";
      try {
        const response = await fetch(`/api/guestbook/${entry.id}`, {
          method: "DELETE",
        });
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
          } else if (payload?.error === "rate_limited") {
            statusKey.value = "guestbookRateLimited";
          } else {
            statusKey.value = "guestbookDeleteFailed";
          }
          return;
        }
        statusKey.value = "guestbookDeleted";
        await loadMessages();
      } catch (error) {
        console.error("Unable to delete a Group Wall message.", error);
        statusKey.value = "guestbookDeleteFailed";
      } finally {
        isSaving.value = false;
      }
    }

    onMounted(() => {
      void loadMessages();
    });

    return {
      t,
      entries,
      threadEntries,
      pagination,
      ownerName,
      name,
      maxNameLength: MAX_GUESTBOOK_NAME_LENGTH,
      maxMessageLength: MAX_GUESTBOOK_MESSAGE_LENGTH,
      renderGuestbookMarkdown,
      editName,
      editMessage,
      editingEntryId,
      isLoading,
      isSaving,
      isSubmitting,
      isCopyingRecoveryCode,
      replyingToId,
      replyMessage,
      recoveryCode,
      loadErrorKey,
      statusKey,
      firstItem,
      lastItem,
      pageButtons,
      formatDate,
      startEditing,
      cancelEditing,
      saveEdit,
      deleteEntry,
      toggleReply,
      replyToEntry,
      cancelReply,
      copyRecoveryCode,
    };
  },
});
