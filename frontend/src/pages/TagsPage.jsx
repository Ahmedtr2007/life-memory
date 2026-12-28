import {
  Check,
  Hash,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { api, apiErrorMessage } from '../lib/api.js';
import {
  canAddTag,
  fetchAllPages,
  MAX_TAGS_PER_MEMORY,
  memoryTagIds,
  tagIdsEqual,
  tagUsageCounts,
  toggleTagId,
  validateTagName,
} from '../lib/tags.js';

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200';
const byName = (a, b) => a.name.localeCompare(b.name);

/**
 * Manage personal tags (LM-249) and assign many tags to each memory.
 * All data comes from the owner's /api/tags and /api/memories endpoints.
 */
export function TagsPage() {
  const [tags, setTags] = useState([]);
  const [memories, setMemories] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const [tagName, setTagName] = useState('');
  const [tagError, setTagError] = useState('');
  const [editingTag, setEditingTag] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [memoryStatus, setMemoryStatus] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const get = (path, config) => api.get(path, config);
      const [nextTags, nextMemories] = await Promise.all([
        fetchAllPages(get, '/api/tags', 'tags'),
        fetchAllPages(get, '/api/memories', 'memories'),
      ]);
      setTags(nextTags.sort(byName));
      setMemories(nextMemories);
      setDrafts(
        Object.fromEntries(nextMemories.map((memory) => [memory.id, memoryTagIds(memory)])),
      );
    } catch (error) {
      setLoadError(apiErrorMessage(error, 'Could not load your tags.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, retryKey]);

  function clearFeedback() {
    setFeedback(null);
  }

  async function handleCreateTag(event) {
    event.preventDefault();
    clearFeedback();
    const validation = validateTagName(tagName, tags);
    if (validation.status !== 'valid') {
      setTagError(validation.error);
      return;
    }

    setTagError('');
    setBusy('create-tag');
    try {
      const { data } = await api.post('/api/tags', { name: validation.value });
      setTags((current) => [...current, data.tag].sort(byName));
      setTagName('');
      setFeedback({ tone: 'success', message: `Tag “${data.tag.name}” created.` });
    } catch (error) {
      setFeedback({ tone: 'error', message: apiErrorMessage(error, 'Could not create the tag.') });
    } finally {
      setBusy('');
    }
  }

  async function handleSaveTag(event) {
    event.preventDefault();
    if (!editingTag) return;
    clearFeedback();
    const validation = validateTagName(editingTag.name, tags, { ignoreId: editingTag.id });
    if (validation.status !== 'valid') {
      setEditingTag((current) => ({ ...current, error: validation.error }));
      return;
    }

    const id = editingTag.id;
    setBusy(`edit-tag-${id}`);
    try {
      const { data } = await api.patch(`/api/tags/${id}`, { name: validation.value });
      setTags((current) =>
        current.map((item) => (item.id === id ? data.tag : item)).sort(byName),
      );
      setEditingTag((current) => (current && current.id === id ? null : current));
      setFeedback({ tone: 'success', message: `Tag “${data.tag.name}” updated.` });
    } catch (error) {
      const message = apiErrorMessage(error, 'Could not update the tag.');
      setEditingTag((current) =>
        current && current.id === id ? { ...current, error: message } : current,
      );
    } finally {
      setBusy('');
    }
  }

  async function handleDeleteTag(tag) {
    clearFeedback();
    if (confirmDelete !== tag.id) {
      setConfirmDelete(tag.id);
      return;
    }

    setBusy(`delete-tag-${tag.id}`);
    try {
      await api.delete(`/api/tags/${tag.id}`);
      setTags((current) => current.filter((item) => item.id !== tag.id));
      // The backend strips the deleted tag from every memory that referenced it.
      setMemories((current) =>
        current.map((memory) => ({
          ...memory,
          tagIds: memoryTagIds(memory).filter((id) => id !== tag.id),
        })),
      );
      setDrafts((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, draft]) => [
            id,
            draft.filter((tagId) => tagId !== tag.id),
          ]),
        ),
      );
      if (editingTag?.id === tag.id) setEditingTag(null);
      setConfirmDelete(null);
      setFeedback({
        tone: 'success',
        message: `Tag “${tag.name}” deleted and removed from your memories.`,
      });
    } catch (error) {
      setFeedback({ tone: 'error', message: apiErrorMessage(error, 'Could not delete the tag.') });
    } finally {
      setBusy('');
    }
  }

  function toggleMemoryTag(memoryId, tagId) {
    setMemoryStatus((current) => ({ ...current, [memoryId]: undefined }));
    setDrafts((current) => ({
      ...current,
      [memoryId]: toggleTagId(current[memoryId] ?? [], tagId),
    }));
  }

  async function handleSaveMemory(memory) {
    const draft = drafts[memory.id] ?? memoryTagIds(memory);
    clearFeedback();
    setMemoryStatus((current) => ({ ...current, [memory.id]: undefined }));
    setBusy(`memory-${memory.id}`);
    try {
      const { data } = await api.patch(`/api/memories/${memory.id}`, { tagIds: draft });
      setMemories((current) =>
        current.map((item) => (item.id === memory.id ? data.memory : item)),
      );
      setDrafts((current) => ({ ...current, [memory.id]: memoryTagIds(data.memory) }));
      setMemoryStatus((current) => ({
        ...current,
        [memory.id]: { tone: 'success', message: 'Saved' },
      }));
    } catch (error) {
      setMemoryStatus((current) => ({
        ...current,
        [memory.id]: { tone: 'error', message: apiErrorMessage(error, 'Could not save this memory.') },
      }));
    } finally {
      setBusy('');
    }
  }

  const counts = tagUsageCounts(tags, memories);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-300">Organization</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">Tags</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Create and manage your own tags, then assign many tags to each memory. Only you can see them.
        </p>
      </header>

      {feedback ? <Alert tone={feedback.tone}>{feedback.message}</Alert> : null}

      {loadError ? (
        <Alert tone="error">
          <span className="flex flex-wrap items-center gap-3">
            {loadError}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setRetryKey((key) => key + 1)}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Try again
            </Button>
          </span>
        </Alert>
      ) : null}

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading your tags and memories…
        </Card>
      ) : loadError ? null : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <Tag className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your tags</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Many tags per memory, so one memory can belong to several topics.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateTag} className="mt-5 flex items-end gap-2">
              <Input
                label="New tag"
                placeholder="e.g. Weekend"
                value={tagName}
                onChange={(event) => {
                  setTagName(event.target.value);
                  setTagError('');
                }}
                error={tagError}
                className="flex-1"
                maxLength={80}
              />
              <Button type="submit" loading={busy === 'create-tag'}>
                <Plus className="size-4" aria-hidden="true" />
                Add
              </Button>
            </form>

            {tags.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                No tags yet. Add one above, then assign it to your memories below.
              </p>
            ) : (
              <ul className="mt-5 space-y-2.5">
                {tags.map((tag, index) => {
                  const isEditing = editingTag?.id === tag.id;
                  const isConfirming = confirmDelete === tag.id;
                  return (
                    <li
                      key={tag.id}
                      className="rounded-xl border border-slate-200/80 bg-surface-50 p-3 dark:border-white/10 dark:bg-white/5"
                    >
                      {isEditing ? (
                        <form onSubmit={handleSaveTag} className="flex flex-wrap items-end gap-2">
                          <Input
                            label="Rename tag"
                            value={editingTag.name}
                            onChange={(event) =>
                              setEditingTag((current) => ({
                                ...current,
                                name: event.target.value,
                                error: undefined,
                              }))
                            }
                            error={editingTag.error}
                            className="min-w-40 flex-1"
                            maxLength={80}
                          />
                          <Button type="submit" size="sm" loading={busy === `edit-tag-${tag.id}`}>
                            <Check className="size-4" aria-hidden="true" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy === `edit-tag-${tag.id}`}
                            onClick={() => setEditingTag(null)}
                          >
                            Cancel
                          </Button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <Hash
                            className="size-4 shrink-0 text-brand-600 dark:text-brand-300"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
                            {tag.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {counts.forTags[index]} {counts.forTags[index] === 1 ? 'memory' : 'memories'}
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingTag({ id: tag.id, name: tag.name })}
                              aria-label={`Rename ${tag.name}`}
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                            {isConfirming ? (
                              <>
                                <Button
                                  type="button"
                                  variant="danger"
                                  size="sm"
                                  loading={busy === `delete-tag-${tag.id}`}
                                  onClick={() => handleDeleteTag(tag)}
                                >
                                  Confirm
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDelete(null)}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteTag(tag)}
                                aria-label={`Delete ${tag.name}`}
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      {isConfirming ? (
                        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                          Deleting this tag removes it from every memory, without deleting the memories.
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Assign to your memories
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pick any combination of tags for each memory (up to {MAX_TAGS_PER_MEMORY}), then save.
            </p>

            {memories.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
                No memories yet. Once you save a memory, you can assign tags here.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-200 dark:divide-white/10">
                {memories.map((memory) => {
                  const stored = memoryTagIds(memory);
                  const draft = drafts[memory.id] ?? stored;
                  const dirty = !tagIdsEqual(draft, stored);
                  const atLimit = !canAddTag(draft);
                  const status = memoryStatus[memory.id];
                  return (
                    <li key={memory.id} className="py-4 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {memory.title}
                      </p>
                      {memory.date ? (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {memory.date.slice(0, 10)}
                        </p>
                      ) : null}

                      <div className="mt-3">
                        <span className={labelClass}>Tags</span>
                        {tags.length === 0 ? (
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            Create a tag above to assign it here.
                          </p>
                        ) : (
                          <div
                            role="group"
                            aria-label={`Tags for ${memory.title}`}
                            className="flex flex-wrap gap-2"
                          >
                            {tags.map((tag) => {
                              const checked = draft.includes(tag.id);
                              return (
                                <label
                                  key={tag.id}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors focus-within:ring-2 focus-within:ring-brand-500 ${
                                    checked
                                      ? 'cursor-pointer bg-brand-50 text-brand-700 ring-brand-300 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-500/40'
                                      : atLimit
                                        ? 'cursor-not-allowed opacity-50 bg-surface-50 text-slate-600 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10'
                                        : 'cursor-pointer bg-surface-50 text-slate-600 ring-slate-200 hover:bg-surface-100 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={!checked && atLimit}
                                    onChange={() => toggleMemoryTag(memory.id, tag.id)}
                                    className="sr-only"
                                  />
                                  <Hash className="size-3" aria-hidden="true" />
                                  {tag.name}
                                </label>
                              );
                            })}
                          </div>
                        )}
                        {atLimit ? (
                          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            Maximum {MAX_TAGS_PER_MEMORY} tags per memory reached.
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={!dirty}
                          loading={busy === `memory-${memory.id}`}
                          onClick={() => handleSaveMemory(memory)}
                        >
                          Save changes
                        </Button>
                        {dirty ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy === `memory-${memory.id}`}
                            onClick={() => {
                              setMemoryStatus((current) => ({ ...current, [memory.id]: undefined }));
                              setDrafts((current) => ({ ...current, [memory.id]: stored }));
                            }}
                          >
                            Reset
                          </Button>
                        ) : null}
                        {status ? (
                          <span
                            role={status.tone === 'error' ? 'alert' : 'status'}
                            className={`text-xs ${
                              status.tone === 'error'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {status.message}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
