import {
  Check,
  FolderPlus,
  Hash,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { api, apiErrorMessage } from '../lib/api.js';
import {
  assignmentsEqual,
  memoryAssignments,
  organizationCounts,
  toggleTagId,
  validateCategoryColor,
  validateNamedResource,
} from '../lib/organization.js';

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200';
const selectClass =
  'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-white/15 dark:bg-surface-50 dark:text-slate-100 dark:focus:border-brand-400 dark:focus:ring-brand-500/30';
const byName = (a, b) => a.name.localeCompare(b.name);

/**
 * Manage personal categories (LM-248) and tags (LM-249), and assign them to
 * memories (many-to-many tag relationships). All data comes from the owner's
 * /api/categories, /api/tags and /api/memories endpoints.
 */
export function OrganizationPage() {
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [memories, setMemories] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);

  const [tagName, setTagName] = useState('');
  const [tagError, setTagError] = useState('');
  const [editingTag, setEditingTag] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [memoryStatus, setMemoryStatus] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [categoriesResponse, tagsResponse, memoriesResponse] = await Promise.all([
        api.get('/api/categories', { params: { limit: 100 } }),
        api.get('/api/tags', { params: { limit: 100 } }),
        api.get('/api/memories', { params: { limit: 100 } }),
      ]);
      const nextCategories = categoriesResponse.data.categories ?? [];
      const nextTags = tagsResponse.data.tags ?? [];
      const nextMemories = memoriesResponse.data.memories ?? [];
      setCategories(nextCategories);
      setTags(nextTags);
      setMemories(nextMemories);
      setDrafts(Object.fromEntries(nextMemories.map((memory) => [memory.id, memoryAssignments(memory)])));
    } catch (error) {
      setLoadError(apiErrorMessage(error, 'Could not load your categories and tags.'));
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

  async function handleCreateCategory(event) {
    event.preventDefault();
    clearFeedback();
    const validation = validateNamedResource(categoryName, categories, { label: 'Category' });
    if (validation.status !== 'valid') {
      setCategoryError(validation.error);
      return;
    }
    const color = validateCategoryColor(categoryColor);
    if (color.status !== 'valid') {
      setCategoryError(color.error);
      return;
    }

    setCategoryError('');
    setBusy('create-category');
    try {
      const { data } = await api.post('/api/categories', {
        name: validation.value,
        ...(color.value ? { color: color.value } : {}),
      });
      setCategories((current) => [...current, data.category].sort(byName));
      setCategoryName('');
      setCategoryColor('');
      setFeedback({ tone: 'success', message: `Category “${data.category.name}” created.` });
    } catch (error) {
      setFeedback({ tone: 'error', message: apiErrorMessage(error, 'Could not create the category.') });
    } finally {
      setBusy('');
    }
  }

  async function handleSaveCategory(event) {
    event.preventDefault();
    if (!editingCategory) return;
    clearFeedback();
    const validation = validateNamedResource(editingCategory.name, categories, {
      ignoreId: editingCategory.id,
      label: 'Category',
    });
    if (validation.status !== 'valid') {
      setEditingCategory((current) => ({ ...current, error: validation.error }));
      return;
    }
    const color = validateCategoryColor(editingCategory.color);
    if (color.status !== 'valid') {
      setEditingCategory((current) => ({ ...current, error: color.error }));
      return;
    }

    const id = editingCategory.id;
    setBusy(`edit-category-${id}`);
    try {
      const { data } = await api.patch(`/api/categories/${id}`, {
        name: validation.value,
        ...(color.value ? { color: color.value } : {}),
      });
      setCategories((current) =>
        current.map((item) => (item.id === id ? data.category : item)).sort(byName),
      );
      setEditingCategory(null);
      setFeedback({ tone: 'success', message: `Category “${data.category.name}” updated.` });
    } catch (error) {
      setEditingCategory((current) => ({
        ...current,
        error: apiErrorMessage(error, 'Could not update the category.'),
      }));
    } finally {
      setBusy('');
    }
  }

  async function handleDeleteCategory(category) {
    clearFeedback();
    if (confirmDelete?.kind !== 'category' || confirmDelete.id !== category.id) {
      setConfirmDelete({ kind: 'category', id: category.id });
      return;
    }

    setBusy(`delete-category-${category.id}`);
    try {
      await api.delete(`/api/categories/${category.id}`);
      setCategories((current) => current.filter((item) => item.id !== category.id));
      // The backend detaches the deleted category from the user's memories.
      setMemories((current) =>
        current.map((memory) =>
          memory.categoryId === category.id ? { ...memory, categoryId: null } : memory,
        ),
      );
      setDrafts((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, draft]) => [
            id,
            draft.categoryId === category.id ? { ...draft, categoryId: '' } : draft,
          ]),
        ),
      );
      if (editingCategory?.id === category.id) setEditingCategory(null);
      setConfirmDelete(null);
      setFeedback({
        tone: 'success',
        message: `Category “${category.name}” deleted and removed from your memories.`,
      });
    } catch (error) {
      setFeedback({ tone: 'error', message: apiErrorMessage(error, 'Could not delete the category.') });
    } finally {
      setBusy('');
    }
  }

  async function handleCreateTag(event) {
    event.preventDefault();
    clearFeedback();
    const validation = validateNamedResource(tagName, tags, { label: 'Tag' });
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
    const validation = validateNamedResource(editingTag.name, tags, {
      ignoreId: editingTag.id,
      label: 'Tag',
    });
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
      setEditingTag(null);
      setFeedback({ tone: 'success', message: `Tag “${data.tag.name}” updated.` });
    } catch (error) {
      setEditingTag((current) => ({
        ...current,
        error: apiErrorMessage(error, 'Could not update the tag.'),
      }));
    } finally {
      setBusy('');
    }
  }

  async function handleDeleteTag(tag) {
    clearFeedback();
    if (confirmDelete?.kind !== 'tag' || confirmDelete.id !== tag.id) {
      setConfirmDelete({ kind: 'tag', id: tag.id });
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
          tagIds: (memory.tagIds ?? []).filter((id) => id !== tag.id),
        })),
      );
      setDrafts((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, draft]) => [
            id,
            { ...draft, tagIds: draft.tagIds.filter((tagId) => tagId !== tag.id) },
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

  function updateDraft(memoryId, updater) {
    setMemoryStatus((current) => ({ ...current, [memoryId]: undefined }));
    setDrafts((current) => ({
      ...current,
      [memoryId]: updater(current[memoryId] ?? { categoryId: '', tagIds: [] }),
    }));
  }

  async function handleSaveMemory(memory) {
    const draft = drafts[memory.id];
    if (!draft) return;
    clearFeedback();
    setMemoryStatus((current) => ({ ...current, [memory.id]: undefined }));
    setBusy(`memory-${memory.id}`);
    try {
      const { data } = await api.patch(`/api/memories/${memory.id}`, {
        categoryId: draft.categoryId || null,
        tagIds: draft.tagIds,
      });
      setMemories((current) =>
        current.map((item) => (item.id === memory.id ? data.memory : item)),
      );
      setDrafts((current) => ({ ...current, [memory.id]: memoryAssignments(data.memory) }));
      setMemoryStatus((current) => ({
        ...current,
        [memory.id]: { tone: 'success', message: 'Saved' },
      }));
    } catch (error) {
      setMemoryStatus((current) => ({
        ...current,
        [memory.id]: {
          tone: 'error',
          message: apiErrorMessage(error, 'Could not save this memory.'),
        },
      }));
    } finally {
      setBusy('');
    }
  }

  const counts = organizationCounts(categories, tags, memories);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-300">Organization</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
          Categories &amp; tags
        </h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Create your own labels and organize your memories. Only you can see and manage them.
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
          Loading your categories, tags and memories…
        </Card>
      ) : loadError ? null : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Categories — LM-248 */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <FolderPlus className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Categories</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    One category per memory, with an optional colour.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateCategory} className="mt-5 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <Input
                    label="New category"
                    placeholder="e.g. Travel"
                    value={categoryName}
                    onChange={(event) => {
                      setCategoryName(event.target.value);
                      setCategoryError('');
                    }}
                    error={categoryError}
                    className="flex-1"
                    maxLength={80}
                  />
                  <div className="flex items-end gap-2">
                    <div>
                      <label htmlFor="new-category-color" className={labelClass}>
                        Color
                      </label>
                      <input
                        id="new-category-color"
                        type="color"
                        value={categoryColor || '#3b82f6'}
                        onChange={(event) => setCategoryColor(event.target.value)}
                        aria-label="Category color (optional)"
                        className="h-11 w-12 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 dark:border-white/15 dark:bg-surface-50"
                      />
                    </div>
                    {categoryColor ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCategoryColor('')}
                        aria-label="Clear category color"
                        title="Clear color"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                    <Button type="submit" loading={busy === 'create-category'}>
                      <Plus className="size-4" aria-hidden="true" />
                      Add
                    </Button>
                  </div>
                </div>
              </form>

              {categories.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  No categories yet. Add one above to start grouping your memories.
                </p>
              ) : (
                <ul className="mt-5 space-y-2.5">
                  {categories.map((category, index) => {
                    const isEditing = editingCategory?.id === category.id;
                    const isConfirming =
                      confirmDelete?.kind === 'category' && confirmDelete.id === category.id;
                    return (
                      <li
                        key={category.id}
                        className="rounded-xl border border-slate-200/80 bg-surface-50 p-3 dark:border-white/10 dark:bg-white/5"
                      >
                        {isEditing ? (
                          <form onSubmit={handleSaveCategory} className="space-y-2.5">
                            <div className="flex flex-wrap items-end gap-2">
                              <Input
                                label="Rename category"
                                value={editingCategory.name}
                                onChange={(event) =>
                                  setEditingCategory((current) => ({
                                    ...current,
                                    name: event.target.value,
                                    error: undefined,
                                  }))
                                }
                                error={editingCategory.error}
                                className="min-w-40 flex-1"
                                maxLength={80}
                              />
                              <div>
                                <label htmlFor={`edit-color-${category.id}`} className={labelClass}>
                                  Color
                                </label>
                                <input
                                  id={`edit-color-${category.id}`}
                                  type="color"
                                  value={editingCategory.color || '#3b82f6'}
                                  onChange={(event) =>
                                    setEditingCategory((current) => ({
                                      ...current,
                                      color: event.target.value,
                                    }))
                                  }
                                  aria-label={`Color for ${category.name}`}
                                  className="h-11 w-12 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 dark:border-white/15 dark:bg-surface-50"
                                />
                              </div>
                              <Button
                                type="submit"
                                size="sm"
                                loading={busy === `edit-category-${category.id}`}
                              >
                                <Check className="size-4" aria-hidden="true" />
                                Save
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCategory(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center gap-3">
                            <span
                              className="size-3 shrink-0 rounded-full ring-1 ring-slate-300 dark:ring-white/20"
                              style={{ backgroundColor: category.color || '#94a3b8' }}
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
                              {category.name}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {counts.forCategories[index]} {counts.forCategories[index] === 1 ? 'memory' : 'memories'}
                            </span>
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setEditingCategory({
                                    id: category.id,
                                    name: category.name,
                                    color: category.color ?? '',
                                  })
                                }
                                aria-label={`Rename ${category.name}`}
                              >
                                <Pencil className="size-4" aria-hidden="true" />
                              </Button>
                              {isConfirming ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="danger"
                                    size="sm"
                                    loading={busy === `delete-category-${category.id}`}
                                    onClick={() => handleDeleteCategory(category)}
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
                                  onClick={() => handleDeleteCategory(category)}
                                  aria-label={`Delete ${category.name}`}
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </div>
                        )}
                        {isConfirming ? (
                          <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                            Deleting this category leaves its memories intact but uncategorized.
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Tags — LM-249 */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <Tag className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Tags</h2>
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
                    const isConfirming =
                      confirmDelete?.kind === 'tag' && confirmDelete.id === tag.id;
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
                              onClick={() => setEditingTag(null)}
                            >
                              Cancel
                            </Button>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center gap-3">
                            <Hash className="size-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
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
                                onClick={() =>
                                  setEditingTag({ id: tag.id, name: tag.name })
                                }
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
          </div>

          {/* Assign categories and tags to memories */}
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Assign to your memories
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pick one category and any combination of tags for each memory, then save.
            </p>

            {memories.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
                No memories yet. Once you save a memory, you can assign categories and tags here.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-200 dark:divide-white/10">
                {memories.map((memory) => {
                  const draft = drafts[memory.id] ?? memoryAssignments(memory);
                  const dirty = !assignmentsEqual(draft, memoryAssignments(memory));
                  const status = memoryStatus[memory.id];
                  return (
                    <li key={memory.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {memory.title}
                          </p>
                          {memory.date ? (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {memory.date.slice(0, 10)}
                            </p>
                          ) : null}
                          <div className="mt-3">
                            <label htmlFor={`category-${memory.id}`} className={labelClass}>
                              Category
                            </label>
                            <select
                              id={`category-${memory.id}`}
                              value={draft.categoryId}
                              onChange={(event) =>
                                updateDraft(memory.id, (current) => ({
                                  ...current,
                                  categoryId: event.target.value,
                                }))
                              }
                              className={selectClass}
                            >
                              <option value="">No category</option>
                              {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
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
                                const checked = draft.tagIds.includes(tag.id);
                                return (
                                  <label
                                    key={tag.id}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                                      checked
                                        ? 'bg-brand-50 text-brand-700 ring-brand-300 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-500/40'
                                        : 'bg-surface-50 text-slate-600 ring-slate-200 hover:bg-surface-100 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        updateDraft(memory.id, (current) => ({
                                          ...current,
                                          tagIds: toggleTagId(current.tagIds, tag.id),
                                        }))
                                      }
                                      className="sr-only"
                                    />
                                    <Hash className="size-3" aria-hidden="true" />
                                    {tag.name}
                                  </label>
                                );
                              })}
                            </div>
                          )}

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
                                  setMemoryStatus((current) => ({
                                    ...current,
                                    [memory.id]: undefined,
                                  }));
                                  setDrafts((current) => ({
                                    ...current,
                                    [memory.id]: memoryAssignments(memory),
                                  }));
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
                        </div>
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
