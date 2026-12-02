<script lang="js" src="./GroupWallMessages.js"></script>

<template>
  <section class="guestbook guestbook__archive" aria-labelledby="group-wall-archive-title">
    <div class="guestbook__heading">
      <h1 id="group-wall-archive-title">{{ t("groupWallArchiveTitle") }}</h1>
      <p>{{ t("groupWallArchiveDescription") }}</p>
      <a class="guestbook__archive-link" href="/#group-wall">
        {{ t("groupWallBackToWall") }}
      </a>
    </div>

    <p v-if="statusKey" class="guestbook__status" role="status" aria-live="polite">
      {{ t(statusKey) }}
    </p>
    <div v-if="recoveryCode" class="guestbook__recovery-code guestbook__status">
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
    <p v-if="loadErrorKey" class="guestbook__status" role="status">
      {{ t(loadErrorKey) }}
    </p>
    <p v-else-if="isLoading" class="guestbook__status" role="status">
      {{ t("guestbookLoading") }}
    </p>
    <template v-else>
      <p class="guestbook__status" role="status">
        {{ t("groupWallShowingMessages", { first: firstItem, last: lastItem, total: pagination.total }) }}
      </p>
      <ul v-if="entries.length" class="guestbook__entries">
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
                <button class="guestbook__action" type="submit" :disabled="isSaving">
                  {{ t(isSaving ? "guestbookSaving" : "guestbookSave") }}
                </button>
                <button
                  class="guestbook__action guestbook__action--secondary"
                  type="button"
                  :disabled="isSaving"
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
                    :disabled="isSaving"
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
                    :disabled="isSaving"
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
              <div class="guestbook__actions">
                <button class="guestbook__action" type="submit" :disabled="isSubmitting">
                  {{ t(isSubmitting ? "guestbookReplying" : "guestbookReplySubmit") }}
                </button>
                <button
                  class="guestbook__action guestbook__action--secondary"
                  type="button"
                  :disabled="isSubmitting"
                  @click="cancelReply"
                >
                  {{ t("guestbookCancel") }}
                </button>
              </div>
            </form>
          </template>
        </li>
      </ul>
      <p v-else class="guestbook__status">{{ t("guestbookEmpty") }}</p>

      <nav
        v-if="pagination.totalPages > 1"
        class="guestbook__pagination"
        :aria-label="t('groupWallPaginationLabel')"
      >
        <a
          v-if="pagination.page > 1"
          class="guestbook__action guestbook__action--secondary"
          :href="`/group-wall/messages?page=${pagination.page - 1}`"
        >
          {{ t("groupWallPrevious") }}
        </a>
        <template v-for="(pageNumber, index) in pageButtons" :key="`${pageNumber ?? 'ellipsis'}-${index}`">
          <span v-if="pageNumber === null" aria-hidden="true">…</span>
          <a
            v-else
            class="guestbook__action guestbook__pagination-page"
            :class="{ 'guestbook__pagination-page--current': pageNumber === pagination.page }"
            :href="`/group-wall/messages?page=${pageNumber}`"
            :aria-label="t('groupWallGoToPage', { page: pageNumber })"
            :aria-current="pageNumber === pagination.page ? 'page' : undefined"
          >
            {{ pageNumber }}
          </a>
        </template>
        <a
          v-if="pagination.page < pagination.totalPages"
          class="guestbook__action"
          :href="`/group-wall/messages?page=${pagination.page + 1}`"
        >
          {{ t("groupWallNext") }}
        </a>
      </nav>
    </template>
  </section>
</template>
