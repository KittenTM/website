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

const GROUP_WALL_PREVIEW_SIZE = 3;

export default defineComponent({
  setup() {
    const { locale, t } = useLocale();
    const entries = ref([]);
    const threadEntries = computed(() => flattenGuestbookEntries(entries.value));
    const name = ref("");
    const ownerName = ref(null);
    const message = ref("");
    const editName = ref("");
    const editMessage = ref("");
    const recoveryCode = ref("");
    const recoveryInput = ref("");
    const editingEntryId = ref(null);
    const replyingToId = ref(null);
    const replyMessage = ref("");
    const isLoading = ref(true);
    const isSubmitting = ref(false);
    const isSavingEdit = ref(false);
    const isRecovering = ref(false);
    const isCopyingRecoveryCode = ref(false);
    const databaseUnavailable = ref(false);
    const loadErrorKey = ref("");
    const formStatusKey = ref("");
    const recoveryStatusKey = ref("");
    const formStatusMessage = computed(() =>
      formStatusKey.value ? t(formStatusKey.value) : "",
    );

    function formatDate(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return value;
      return date.toLocaleString(locale.value === "ja" ? "ja-JP" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }

    async function loadEntries(showLoading = true) {
      if (showLoading) isLoading.value = true;
      loadErrorKey.value = "";
      databaseUnavailable.value = false;
      try {
        const response = await fetch(
          `/api/guestbook?page=1&pageSize=${GROUP_WALL_PREVIEW_SIZE}`,
          {
            headers: { Accept: "application/json" },
            cache: "no-store",
          },
        );
        if (response.status === 503) {
          databaseUnavailable.value = true;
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
          payload.entries.length > GROUP_WALL_PREVIEW_SIZE ||
          !isGuestbookThread(payload.entries) ||
          !(payload.ownerName === null || typeof payload.ownerName === "string")
        ) {
          throw new Error("Group Wall response has an invalid shape.");
        }
        entries.value = payload.entries;
        ownerName.value = payload.ownerName;
        if (ownerName.value !== null) name.value = ownerName.value;
      } catch (error) {
        console.error("Unable to load Group Wall messages.", error);
        loadErrorKey.value = databaseUnavailable.value
          ? "guestbookNotConfigured"
          : "guestbookLoadError";
      } finally {
        if (showLoading) isLoading.value = false;
      }
    }

    function getPostErrorKey(error) {
      if (error === "database_unavailable") return "guestbookNotConfigured";
      if (error === "invalid_name") return "guestbookNameInvalid";
      if (error === "name_unchangeable") return "guestbookNameUnchangeable";
      if (error === "invalid_message") return "guestbookMessageInvalid";
      if (error === "rate_limiter_unavailable") {
        return "guestbookRateLimitUnavailable";
      }
      if (error === "rate_limit_unavailable") return "guestbookRateLimitError";
      if (error === "rate_limited") return "guestbookRateLimited";
      return "guestbookPostFailed";
    }

    function validateEntry(nameValue, messageValue) {
      const trimmedName = nameValue.trim();
      const trimmedMessage = messageValue.trim();
      if (
        trimmedName.length === 0 ||
        trimmedName.length > MAX_GUESTBOOK_NAME_LENGTH
      ) {
        formStatusKey.value = "guestbookNameInvalid";
        return null;
      }
      if (
        trimmedMessage.length === 0 ||
        trimmedMessage.length > MAX_GUESTBOOK_MESSAGE_LENGTH
      ) {
        formStatusKey.value = "guestbookMessageInvalid";
        return null;
      }
      return { name: trimmedName, message: trimmedMessage };
    }

    async function signGuestbook() {
      if (isSubmitting.value) return;
      const submission = validateEntry(name.value, message.value);
      if (!submission) return;

      isSubmitting.value = true;
      formStatusKey.value = "";
      recoveryCode.value = "";
      try {
        const response = await fetch("/api/guestbook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submission),
        });
        const payload = await response.json();
        if (!response.ok) {
          if (response.status === 503 && payload?.error === "database_unavailable") {
            databaseUnavailable.value = true;
          }
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
            return;
          }
          formStatusKey.value = getPostErrorKey(payload?.error);
          return;
        }
        if (
          payload?.success !== true ||
          typeof payload.recoveryCode !== "string"
        ) {
          throw new Error("Guestbook submit response has an invalid shape.");
        }

        ownerName.value = ownerName.value ?? submission.name;
        name.value = ownerName.value;
        message.value = "";
        recoveryCode.value = payload.recoveryCode;
        formStatusKey.value = "guestbookPosted";
        await loadEntries(false);
      } catch (error) {
        console.error("Unable to submit a guestbook message.", error);
        formStatusKey.value = "guestbookPostFailed";
      } finally {
        isSubmitting.value = false;
      }
    }

    function toggleReply(entry) {
      replyingToId.value = replyingToId.value === entry.id ? null : entry.id;
      replyMessage.value = "";
      formStatusKey.value = "";
    }

    async function replyToEntry(entry) {
      if (isSubmitting.value) return;
      const submission = validateEntry(
        ownerName.value ?? name.value,
        replyMessage.value,
      );
      if (!submission) return;

      isSubmitting.value = true;
      formStatusKey.value = "";
      try {
        const response = await fetch("/api/guestbook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...submission, parentId: entry.id }),
        });
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
            return;
          }
          const errorKey = getPostErrorKey(payload?.error);
          formStatusKey.value =
            errorKey === "guestbookPostFailed" ? "guestbookReplyFailed" : errorKey;
          return;
        }
        if (
          payload?.success !== true ||
          typeof payload.recoveryCode !== "string"
        ) {
          throw new Error("Guestbook reply response has an invalid shape.");
        }

        ownerName.value = ownerName.value ?? submission.name;
        name.value = ownerName.value;
        replyMessage.value = "";
        replyingToId.value = null;
        recoveryCode.value = payload.recoveryCode;
        formStatusKey.value = "guestbookReplyPosted";
        await loadEntries(false);
      } catch (error) {
        console.error("Unable to reply to a Group Wall message.", error);
        formStatusKey.value = "guestbookReplyFailed";
      } finally {
        isSubmitting.value = false;
      }
    }

    function startEditing(entry) {
      editingEntryId.value = entry.id;
      editName.value = entry.name;
      editMessage.value = entry.message;
      formStatusKey.value = "";
    }

    function cancelEditing() {
      editingEntryId.value = null;
      editName.value = "";
      editMessage.value = "";
    }

    async function saveEdit(entry) {
      if (isSavingEdit.value) return;
      const submission = validateEntry(editName.value, editMessage.value);
      if (!submission) return;

      isSavingEdit.value = true;
      formStatusKey.value = "";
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
            return;
          }
          formStatusKey.value =
            payload?.error === "invalid_name"
              ? "guestbookNameInvalid"
              : payload?.error === "name_unchangeable"
                ? "guestbookNameUnchangeable"
              : payload?.error === "invalid_message"
                ? "guestbookMessageInvalid"
                : payload?.error === "rate_limited"
                  ? "guestbookRateLimited"
                  : "guestbookUpdateFailed";
          return;
        }
        cancelEditing();
        formStatusKey.value = "guestbookUpdated";
        await loadEntries(false);
      } catch (error) {
        console.error("Unable to update a guestbook message.", error);
        formStatusKey.value = "guestbookUpdateFailed";
      } finally {
        isSavingEdit.value = false;
      }
    }

    async function deleteEntry(entry) {
      if (isSavingEdit.value) return;
      if (!window.confirm(t("guestbookDeleteConfirm"))) return;

      isSavingEdit.value = true;
      formStatusKey.value = "";
      try {
        const response = await fetch(`/api/guestbook/${entry.id}`, {
          method: "DELETE",
        });
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.error === "message_rejected") {
            window.alert("yeah absolutely not");
            return;
          }
          formStatusKey.value =
            payload?.error === "rate_limited"
              ? "guestbookRateLimited"
              : "guestbookDeleteFailed";
          return;
        }
        formStatusKey.value = "guestbookDeleted";
        await loadEntries(false);
      } catch (error) {
        console.error("Unable to delete a guestbook message.", error);
        formStatusKey.value = "guestbookDeleteFailed";
      } finally {
        isSavingEdit.value = false;
      }
    }

    async function claimOwnership() {
      if (isRecovering.value) return;
      const code = recoveryInput.value.trim();
      if (!/^[a-f0-9]{64}$/i.test(code)) {
        recoveryStatusKey.value = "guestbookRecoveryInvalid";
        return;
      }

      isRecovering.value = true;
      recoveryStatusKey.value = "";
      try {
        const response = await fetch("/api/guestbook/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recoveryCode: code }),
        });
        const payload = await response.json();
        if (!response.ok || payload?.success !== true) {
          if (
            payload?.error === "rate_limiter_unavailable" ||
            payload?.error === "rate_limit_unavailable"
          ) {
            recoveryStatusKey.value = getPostErrorKey(payload.error);
          } else if (payload?.error === "rate_limited") {
            recoveryStatusKey.value = "guestbookRateLimited";
          } else {
            recoveryStatusKey.value = "guestbookRecoveryFailed";
          }
          return;
        }
        recoveryInput.value = "";
        recoveryStatusKey.value = "guestbookRecoverySuccess";
        await loadEntries(false);
      } catch (error) {
        console.error("Unable to recover guestbook messages.", error);
        recoveryStatusKey.value = "guestbookRecoveryFailed";
      } finally {
        isRecovering.value = false;
      }
    }

    async function copyRecoveryCode() {
      if (!recoveryCode.value || isCopyingRecoveryCode.value) return;
      isCopyingRecoveryCode.value = true;
      try {
        await navigator.clipboard.writeText(recoveryCode.value);
        recoveryStatusKey.value = "guestbookRecoveryCopied";
      } catch (error) {
        console.error("Unable to copy the guestbook recovery code.", error);
        recoveryStatusKey.value = "guestbookRecoveryCopyFailed";
      } finally {
        isCopyingRecoveryCode.value = false;
      }
    }

    onMounted(() => {
      void loadEntries();
    });

    return {
      t,
      entries,
      threadEntries,
      name,
      ownerName,
      message,
      editName,
      editMessage,
      recoveryCode,
      recoveryInput,
      editingEntryId,
      replyingToId,
      replyMessage,
      isLoading,
      isSubmitting,
      isSavingEdit,
      isRecovering,
      isCopyingRecoveryCode,
      databaseUnavailable,
      loadErrorKey,
      formStatusMessage,
      recoveryStatusKey,
      maxNameLength: MAX_GUESTBOOK_NAME_LENGTH,
      maxMessageLength: MAX_GUESTBOOK_MESSAGE_LENGTH,
      renderGuestbookMarkdown,
      formatDate,
      signGuestbook,
      toggleReply,
      replyToEntry,
      startEditing,
      cancelEditing,
      saveEdit,
      deleteEntry,
      claimOwnership,
      copyRecoveryCode,
    };
  },
});
