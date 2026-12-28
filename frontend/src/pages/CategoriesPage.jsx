import {
  Check,
  FolderPlus,
  Pencil,
  Plus,
  RefreshCw,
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
  categoryPayload,
  categoryUsageCounts,
  fetchAllPages,
  memoryCategoryAssignment,
  validateCategoryColor,
  validateCategoryName,
} from '../lib/categories.js';

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200';
const selectClass =
  'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-white/15 dark:bg-surface-50 dark:text-slate-100 dark:focus:border-brand-400 dark:focus:ring-brand-500/30';
const byName = (a, b) => a.name.localeCompare(b.name);
const DEFAULT_COLOR = '#3b82f6';

/** Color field for category create/edit; empty state is shown explicitly as "No color". */
function CategoryColorField({ id, color, onChange }) {
  return (
    <div>
      <span className={labelClass}>Color</span>
      {color ? (
        <div className="flex h-11 items-center gap-1.5">
          <input
            id={id}
            type="color"
            value={color}
            onChange={(event) => onChange(event.target.value)}
            aria-label="Category color"
            className="h-11 w-12 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 dark:border-white/15 dark:bg-surface-50"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange('')}
            aria-label="Clear category color"
            title="Clear color"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div className="flex h-11 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span
              className="size-3 rounded-full bg-slate-400 ring-1 ring-slate-300 dark:ring-white/20"
              aria-hidden="true"
            />
            No color
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={() => onChange(DEFAULT_COLOR)}>
            Add color
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Manage personal categories (LM-248) and assign one category to each memory.
 * All data comes from the owner's /api/categories and /api/memories endpoints.
 */
export function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [memories, setMemories] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState('');
  const [savingMemories, setSavingMemories] = useState({});
  const [retryKey, setRetryKey] = useState(0);

  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [memoryStatus, setMemoryStatus] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const get = (path, config) => api.get(path, config);
      const [nextCategories, nextMemories] = await Promise.all([
        fetchAllPages(get, '/api/categories', 'categories'),
        fetchAllPages(get, '/api/memories', 'memories'),
      ]);
      setCategories(nextCategories.sort(byName));
      setMemories(nextMemories);
      setDrafts(
        Object.fromEntries(
          nextMemories.map((memory) => [memory.id, memoryCategoryAssignment(memory)]),
        ),
      );
    } catch (error) {
      setLoadError(apiErrorMessage(error, 'Could not load your categories.'));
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
    if (busy) return;
    clearFeedback();
    const validation = validateCategoryName(categoryName, categories);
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
      const { data } = await api.post('/api/categories', categoryPayload(validation.value, color.value));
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
    if (busy || !editingCategory) return;
    const id = editingCategory.id;
    clearFeedback();
    const validation = validateCategoryName(editingCategory.name, categories, { ignoreId: id });
    if (validation.status !== 'valid') {
      setEditingCategory((current) =>
        current && current.id === id ? { ...current, error: validation.error } : current,
      );
      return;
    }
    const color = validateCategoryColor(editingCategory.color);
    if (color.status !== 'valid') {
      setEditingCategory((current) =>
        current && current.id === id ? { ...current, error: color.error } : current,
      );
      return;
    }

    setBusy(`edit-category-${id}`);
    try {
      const { data } = await api.patch(
        `/api/categories/${id}`,
        categoryPayload(validation.value, color.value, { update: true }),
      );
      setCategories((current) =>
        current.map((item) => (item.id === id ? data.category : item)).sort(byName),
      );
      setEditingCategory((current) => (current && current.id === id ? null : current));
      setFeedback({ tone: 'success', message: `Category “${data.category.name}” updated.` });
    } catch (error) {
      setEditingCategory((current) =>
        current && current.id === id
          ? { ...current, error: apiErrorMessage(error, 'Could not update the category.') }
          : current,
      );
    } finally {
      setBusy('');
    }
  }

  async function handleDeleteCategory(category) {
    if (busy) return;
    clearFeedback();
    if (confirmDelete !== category.id) {
      setConfirmDelete(category.id);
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
          Object.entries(current).map(([id, draft]) => [id, draft === category.id ? '' : draft]),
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

  async function handleSaveMemory(memory) {
    if (savingMemories[memory.id]) return;
    const draft = drafts[memory.id] ?? '';
    clearFeedback();
    setMemoryStatus((current) => ({ ...current, [memory.id]: undefined }));
    setSavingMemories((current) => ({ ...current, [memory.id]: true }));
    try {
      const { data } = await api.patch(`/api/memories/${memory.id}`, {
        categoryId: draft || null,
      });
      setMemories((current) => current.map((item) => (item.id === memory.id ? data.memory : item)));
      setDrafts((current) => ({ ...current, [memory.id]: memoryCategoryAssignment(data.memory) }));
      setMemoryStatus((current) => ({ ...current, [memory.id]: { tone: 'success', message: 'Saved' } }));
    } catch (error) {
      setMemoryStatus((current) => ({
        ...current,
        [memory.id]: { tone: 'error', message: apiErrorMessage(error, 'Could not save this memory.') },
      }));
    } finally {
      setSavingMemories((current) => {
        const { [memory.id]: _saved, ...rest } = current;
        return rest;
      });
    }
  }

  const counts = categoryUsageCounts(categories, memories);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-300">Organization</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">Categories</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Create and manage your own categories, then assign one to each memory. Only you can see them.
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
          Loading your categories and memories…
        </Card>
      ) : loadError ? null : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <FolderPlus className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your categories</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  One category per memory, with an optional color.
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
                  <CategoryColorField
                    id="new-category-color"
                    color={categoryColor}
                    onChange={setCategoryColor}
                  />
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
                  const isConfirming = confirmDelete === category.id;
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
                            <CategoryColorField
                              id={`edit-color-${category.id}`}
                              color={editingCategory.color}
                              onChange={(color) =>
                                setEditingCategory((current) =>
                                  current && current.id === category.id
                                    ? { ...current, color }
                                    : current,
                                )
                              }
                            />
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
                              disabled={Boolean(busy)}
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
                            {counts.forCategories[index]}{' '}
                            {counts.forCategories[index] === 1 ? 'memory' : 'memories'}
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

          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Assign to your memories
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pick one category for each memory, then save.
            </p>

            {memories.length === 0 ? (
              <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
                No memories yet. Once you save a memory, you can assign a category here.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-slate-200 dark:divide-white/10">
                {memories.map((memory) => {
                  const draft = drafts[memory.id] ?? memoryCategoryAssignment(memory);
                  const dirty = draft !== memoryCategoryAssignment(memory);
                  const status = memoryStatus[memory.id];
                  return (
                    <li key={memory.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:items-end">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {memory.title}
                          </p>
                          {memory.date ? (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {memory.date.slice(0, 10)}
                            </p>
                          ) : null}
                        </div>
                        <div>
                          <label htmlFor={`category-${memory.id}`} className={labelClass}>
                            Category
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              id={`category-${memory.id}`}
                              value={draft}
                              onChange={(event) => {
                                setMemoryStatus((current) => ({ ...current, [memory.id]: undefined }));
                                setDrafts((current) => ({ ...current, [memory.id]: event.target.value }));
                              }}
                              className={selectClass}
                            >
                              <option value="">No category</option>
                              {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                            <Button
                              type="button"
                              size="sm"
                              disabled={!dirty}
                              loading={Boolean(savingMemories[memory.id])}
                              onClick={() => handleSaveMemory(memory)}
                            >
                              Save
                            </Button>
                          </div>
                          {status ? (
                            <span
                              role={status.tone === 'error' ? 'alert' : 'status'}
                              className={`mt-2 block text-xs ${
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
