<script lang="js" src="./Guestbook.js"></script>

<template>
  <section
    id="group-wall"
    class="guestbook"
    aria-labelledby="group-wall-title"
  >
    <div class="guestbook__heading">
      <h2 id="group-wall-title">{{ t("guestbookTitle") }}</h2>
      <p>{{ t("guestbookDescription") }}</p>
    </div>

    <p class="guestbook__privacy">{{ t("guestbookPrivacyNote") }}</p>
    <form
      class="guestbook__form"
      :class="{ 'guestbook__form--owner': ownerName !== null }"
      @submit.prevent="signGuestbook"
    >
      <label v-if="ownerName === null" class="guestbook__field">
        <span>{{ t("guestbookNameLabel") }}</span>
        <input
          v-model="name"
          type="text"
          name="name"
          autocomplete="name"
          :placeholder="t('guestbookNamePlaceholder')"
          :maxlength="maxNameLength"
          required
        >
      </label>
      <label class="guestbook__field">
        <span>{{ t("guestbookMessageLabel") }}</span>
        <textarea
          v-model="message"
          name="message"
          :placeholder="t('guestbookMessagePlaceholder')"
          rows="3"
          :maxlength="maxMessageLength"
          required
        ></textarea>
      </label>
      <button
        class="guestbook__submit"
        type="submit"
        :disabled="isSubmitting || databaseUnavailable"
      >
        {{ t(isSubmitting ? "guestbookSubmitting" : "guestbookSubmit") }}
      </button>
    </form>

    <p
      v-if="formStatusMessage"
      class="guestbook__status"
      role="status"
      aria-live="polite"
    >
      {{ formStatusMessage }}
    </p>
    <p v-if="loadErrorKey" class="guestbook__status" role="status">
      {{ t(loadErrorKey) }}
    </p>
    <p v-else-if="isLoading" class="guestbook__status" role="status">
      {{ t("guestbookLoading") }}
    </p>
    <ul v-else-if="entries.length" class="guestbook__entries">
      <li
        v-for="entry in threadEntries"
        :key="entry.id"
        class="guestbook__entry"
        :class="{ 'guestbook__entry--reply': entry.depth > 0 }"
        :style="entry.depth > 0 ? { marginLeft: `${Math.min(entry.depth * 16, 96)}px` } : undefined"
      >
        <template v-if="editingEntryId === entry.id">
          <form class="guestbook__edit-form" @submit.prevent="saveEdit(entry)">
            <label
              v-if="ownerName === null && !entry.canManage"
              class="guestbook__field"
            >
              <span>{{ t("guestbookNameLabel") }}</span>
              <input
                v-model="editName"
                type="text"
                :maxlength="maxNameLength"
                required
              >
            </label>
            <label class="guestbook__field">
              <span>{{ t("guestbookMessageLabel") }}</span>
              <textarea
                v-model="editMessage"
                rows="3"
                :maxlength="maxMessageLength"
                required
              ></textarea>
            </label>
            <div class="guestbook__actions">
              <button
                class="guestbook__action"
                type="submit"
                :disabled="isSavingEdit"
              >
                {{ t(isSavingEdit ? "guestbookSaving" : "guestbookSave") }}
              </button>
              <button
                class="guestbook__action guestbook__action--secondary"
                type="button"
                :disabled="isSavingEdit"
                @click="cancelEditing"
              >
                {{ t("guestbookCancel") }}
              </button>
            </div>
          </form>
        </template>
        <template v-else>
          <div class="guestbook__entry-heading">
            <div class="guestbook__entry-meta">
              <strong>{{ entry.name }}</strong>
              <time :datetime="entry.createdAt">{{ formatDate(entry.createdAt) }}</time>
            </div>
            <div class="guestbook__entry-actions">
              <button
                class="guestbook__action guestbook__action--secondary guestbook__reply-toggle"
                type="button"
                :disabled="isSubmitting"
                :aria-expanded="replyingToId === entry.id"
                @click="toggleReply(entry)"
              >
                {{ t(replyingToId === entry.id ? "guestbookReplyCancel" : "guestbookReply") }}
              </button>
              <template v-if="entry.canManage">
                <button
                  class="guestbook__action guestbook__entry-icon"
                  type="button"
                  :disabled="isSavingEdit"
                  :aria-label="t('guestbookEdit')"
                  :title="t('guestbookEdit')"
                  @click="startEditing(entry)"
                >
                  <img
                    class="guestbook__entry-icon-image"
                    src="/icons/guestbook/edit.svg"
                    alt=""
                    aria-hidden="true"
                  >
                </button>
                <button
                  class="guestbook__action guestbook__action--secondary guestbook__entry-icon"
                  type="button"
                  :disabled="isSavingEdit"
                  :aria-label="t('guestbookDelete')"
                  :title="t('guestbookDelete')"
                  @click="deleteEntry(entry)"
                >
                  <img
                    class="guestbook__entry-icon-image"
                    src="/icons/guestbook/delete.svg"
                    alt=""
                    aria-hidden="true"
                  >
                </button>
              </template>
            </div>
          </div>
          <div
            class="guestbook__message"
            v-html="renderGuestbookMarkdown(entry.message)"
          ></div>
          <form
            v-if="replyingToId === entry.id"
            class="guestbook__reply-form"
            @submit.prevent="replyToEntry(entry)"
          >
            <label v-if="ownerName === null" class="guestbook__field">
              <span>{{ t("guestbookNameLabel") }}</span>
              <input
                v-model="name"
                type="text"
                :maxlength="maxNameLength"
                required
              >
            </label>
            <label class="guestbook__field">
              <span>{{ t("guestbookReplyMessageLabel") }}</span>
              <textarea
                v-model="replyMessage"
                rows="2"
                :maxlength="maxMessageLength"
                required
              ></textarea>
            </label>
            <button class="guestbook__action" type="submit" :disabled="isSubmitting">
              {{ t(isSubmitting ? "guestbookReplying" : "guestbookReplySubmit") }}
            </button>
          </form>
        </template>
      </li>
    </ul>
    <p v-else class="guestbook__status">{{ t("guestbookEmpty") }}</p>
    <div class="guestbook__wall-actions">
      <a class="guestbook__archive-link" href="/group-wall/messages">
        {{ t("guestbookViewAllMessages") }}
      </a>
      <details class="guestbook__recovery-disclosure">
        <summary>{{ t("guestbookRecoveryShow") }}</summary>
        <div class="guestbook__recovery-popup">
          <div v-if="recoveryCode" class="guestbook__recovery-code">
            <p>{{ t("guestbookRecoveryCodeNote") }}</p>
            <code>{{ recoveryCode }}</code>
            <button
              class="guestbook__action"
              type="button"
              :disabled="isCopyingRecoveryCode"
              @click="copyRecoveryCode"
            >
              {{ t(isCopyingRecoveryCode ? "guestbookRecoveryCopying" : "guestbookRecoveryCopy") }}
            </button>
          </div>
          <form class="guestbook__recovery" @submit.prevent="claimOwnership">
            <label class="guestbook__field">
              <span>{{ t("guestbookRecoveryLabel") }}</span>
              <input
                v-model="recoveryInput"
                type="text"
                name="recoveryCode"
                autocomplete="off"
                :placeholder="t('guestbookRecoveryPlaceholder')"
                maxlength="64"
                required
              >
            </label>
            <button class="guestbook__action" type="submit" :disabled="isRecovering">
              {{ t(isRecovering ? "guestbookRecovering" : "guestbookRecover") }}
            </button>
          </form>
          <p
            v-if="recoveryStatusKey"
            class="guestbook__status"
            role="status"
            aria-live="polite"
          >
            {{ t(recoveryStatusKey) }}
          </p>
        </div>
      </details>
    </div>
  </section>
</template>
