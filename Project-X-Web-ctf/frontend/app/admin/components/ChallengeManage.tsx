"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Trash2, Search } from "lucide-react";
import type { Challenge } from "../types/Challenge";
import { CategoryMark } from "../../components/Mark";
import { getDifficultyColor } from "../../utils/difficultyColor";

/**
 * Props:
 * - challenges: full list (client-side filtering)
 * - loading: boolean
 * - onToggleRelease(id, currentState): Promise<void>
 * - onDelete(id, name): void (should open confirm, then call backend)
 * - onBulkRelease(ids), onBulkHide(ids), onBulkDelete(ids): Promise<void>
 * - showSuccess, showError: notifications
 */
export default function AdminChallengeManager({
  challenges,
  loading,
  onToggleRelease,
  onEdit,
  onDelete,
  onBulkRelease,
  onBulkHide,
  onBulkDelete,
  showSuccess,
  showError,
}: {
  challenges: Challenge[];
  loading: boolean;
  onToggleRelease: (id: number, currentState: boolean) => Promise<void>;
  onEdit: (challenge: Challenge) => void;
  onDelete: (id: number, name: string) => void;
  onBulkRelease: (ids: number[]) => Promise<void>;
  onBulkHide: (ids: number[]) => Promise<void>;
  onBulkDelete: (ids: number[]) => Promise<void>;
  showSuccess: (msg: string) => void;
  showError: (msg: string) => void;
}) {
  /* ----------------------- Local UI state ----------------------- */
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<
    "ALL" | "EASY" | "MEDIUM" | "HARD" | "INSANE"
  >("ALL");
  const [releaseFilter, setReleaseFilter] = useState<
    "ALL" | "RELEASED" | "HIDDEN"
  >("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const [selectedSet, setSelectedSet] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  /* ----------------------- Helpers ----------------------- */
  const toggleSelected = useCallback((id: number) => {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => setSelectedSet(new Set()), []);

  const bulkIds = useMemo(() => Array.from(selectedSet), [selectedSet]);
  const anySelected = bulkIds.length > 0;

  /* ----------------------- Derived category list ----------------------- */
  const categoryOptions = useMemo(() => {
    const set = new Set<string>(
      challenges.map((c) => c.category || "Uncategorized")
    );
    return ["ALL", ...Array.from(set)];
  }, [challenges]);

  /* ----------------------- Filtering (expensive) -----------------------
     Steps:
     1. filter by search/difficulty/release/category
     2. group by category
     3. sort inside each group (difficulty order, then points descending)
     4. produce paginated subset
  ---------------------------------------------------------------------- */
  const diffOrder = useMemo(() => ["EASY", "MEDIUM", "HARD", "INSANE"], []);

  const filteredAndGrouped = useMemo(() => {
    // 1) Filter
    const filtered = challenges.filter((c) => {
      if (search && !c.name.toLowerCase().includes(search.toLowerCase()))
        return false;
      if (
        difficultyFilter !== "ALL" &&
        c.difficulty.toUpperCase() !== difficultyFilter
      )
        return false;
      if (releaseFilter === "RELEASED" && !c.released) return false;
      if (releaseFilter === "HIDDEN" && c.released) return false;
      if (categoryFilter !== "ALL" && c.category !== categoryFilter)
        return false;
      return true;
    });

    // 2) Group
    const groups: Record<string, Challenge[]> = {};
    for (const c of filtered) {
      const key = c.category || "Uncategorized";
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    }

    // 3) Sort inside groups
    for (const k of Object.keys(groups)) {
      groups[k].sort((a, b) => {
        const da = diffOrder.indexOf(a.difficulty.toUpperCase());
        const db = diffOrder.indexOf(b.difficulty.toUpperCase());
        if (da !== db) return da - db;
        return b.points - a.points;
      });
    }

    return { groups, total: filtered.length };
  }, [
    challenges,
    search,
    difficultyFilter,
    releaseFilter,
    categoryFilter,
    diffOrder,
  ]);

  /* ----------------------- Pagination over grouped result -----------------------
     We'll iterate groups in stable order and pick items for current page.
  ----------------------------------------------------------------------------- */
  const paginatedGroups = useMemo(() => {
    const entries = Object.entries(filteredAndGrouped.groups);
    const result: Record<string, Challenge[]> = {};
    let counter = 0;
    const start = (page - 1) * PAGE_SIZE;
    const end = page * PAGE_SIZE - 1;

    // stable iteration of categories (alphabetical)
    entries.sort((a, b) => a[0].localeCompare(b[0]));

    for (const [cat, list] of entries) {
      for (const item of list) {
        if (counter >= start && counter <= end) {
          if (!result[cat]) result[cat] = [];
          result[cat].push(item);
        }
        counter++;
        if (counter > end) break;
      }
      if (counter > end) break;
    }

    const totalPages = Math.max(
      1,
      Math.ceil(filteredAndGrouped.total / PAGE_SIZE)
    );
    return { groups: result, totalPages, totalItems: filteredAndGrouped.total };
  }, [filteredAndGrouped, page]);

  /* ----------------------- Action Handlers ----------------------- */
  const handleToggleRelease = useCallback(
    async (id: number, currentState: boolean) => {
      try {
        const newState = !currentState; // flip
        await onToggleRelease(id, newState);
        showSuccess(newState ? "Released" : "Hidden");
      } catch (e) {
        console.error(e);
        showError("Failed to toggle release.");
      }
    },
    [onToggleRelease, showError, showSuccess]
  );

  const handleDelete = useCallback(
    (id: number, name: string) => {
      onDelete(id, name);
    },
    [onDelete]
  );

  const handleBulkRelease = useCallback(async () => {
    if (!bulkIds.length) return;
    try {
      await onBulkRelease(bulkIds);
      clearSelection();
      showSuccess("Selected challenges released.");
    } catch (e) {
      console.error(e);
      showError("Bulk release failed.");
    }
  }, [bulkIds, onBulkRelease, clearSelection, showSuccess, showError]);

  const handleBulkHide = useCallback(async () => {
    if (!bulkIds.length) return;
    try {
      await onBulkHide(bulkIds);
      clearSelection();
      showSuccess("Selected challenges hidden.");
    } catch (e) {
      console.error(e);
      showError("Bulk hide failed.");
    }
  }, [bulkIds, onBulkHide, clearSelection, showSuccess, showError]);

  const handleBulkDelete = useCallback(async () => {
    if (!bulkIds.length) return;
    try {
      await onBulkDelete(bulkIds);
      clearSelection();
      showSuccess("Selected challenges deleted.");
    } catch (e) {
      console.error(e);
      showError("Bulk delete failed.");
    }
  }, [bulkIds, onBulkDelete, clearSelection, showSuccess, showError]);

  /* ----------------------- Small memoized card component ----------------------- */
  const ChallengeCard = useMemo(
    () =>
      React.memo(function ChallengeCardComponent({
        c,
        isSelected,
        onToggle,
        onRelease,
        onEdit,
        onDel,
      }: {
        c: Challenge;
        isSelected: boolean;
        onToggle: (id: number) => void;
        onRelease: (id: number, current: boolean) => void;
        onEdit: (challenge: Challenge) => void;
        onDel: (id: number, name: string) => void;
      }) {
        return (
          <div
            className={`bg-panel border ${
              isSelected ? "border-signal" : "border-line"
            } p-5 rounded-xl flex flex-wrap justify-between items-center gap-4 transition-colors`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggle(c.id)}
                className="mt-1.5 w-4 h-4 accent-signal"
                aria-label={`Select ${c.name}`}
              />
              <div className="min-w-0">
                <h4 className="text-ink font-bold break-words">{c.name}</h4>
                <p className="num text-sm text-muted">
                  {c.category}, <span className={getDifficultyColor(c.difficulty)}>{c.difficulty}</span>,{" "}
                  {c.points} pts
                </p>
                <p
                  className={`text-sm font-semibold mt-1 ${
                    c.released ? "text-ok" : "text-faint"
                  }`}
                >
                  {c.released ? "Released" : "Hidden"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => onRelease(c.id, c.released)}
                className={`btn ${c.released ? "btn-quiet" : "btn-primary"} px-4 py-2`}
                aria-label={c.released ? "Hide challenge" : "Release challenge"}
              >
                {c.released ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                <span>{c.released ? "Hide" : "Release"}</span>
              </button>

              <button
                onClick={() => onEdit(c)}
                className="btn btn-quiet px-4 py-2"
                aria-label={`Edit ${c.name}`}
              >
                <Pencil className="w-4 h-4" />
                <span>Edit</span>
              </button>

              <button
                onClick={() => onDel(c.id, c.name)}
                className="btn btn-alert border-transparent p-2"
                aria-label="Delete challenge"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        );
      }),
    []
  );

  /* ----------------------- Render ----------------------- */
  return (
    <div className="space-y-6">
      {/* Header / Search / Filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h2 className="display text-2xl">Manage challenges</h2>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center field px-3 py-2">
            <Search className="w-4 h-4 text-faint mr-2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search challenges"
              placeholder="Search challenges"
              className="bg-transparent outline-none text-ink placeholder:text-faint"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value as any);
              setPage(1);
            }}
            className="field px-3 py-2"
          >
            <option value="ALL">All Difficulty</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
            <option value="INSANE">Insane</option>
          </select>

          <select
            aria-label="Filter by status"
            value={releaseFilter}
            onChange={(e) => {
              setReleaseFilter(e.target.value as any);
              setPage(1);
            }}
            className="field px-3 py-2"
          >
            <option value="ALL">Show All</option>
            <option value="RELEASED">Released</option>
            <option value="HIDDEN">Hidden</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="field px-3 py-2"
          >
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c === "ALL" ? "All Categories" : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk toolbar */}
      {anySelected && (
        <div className="flex flex-wrap items-center gap-3 bg-raised p-3 rounded-xl">
          <div className="num font-semibold text-ink">{bulkIds.length} selected</div>

          <button
            onClick={handleBulkRelease}
            className="btn btn-primary px-3 py-1"
          >
            Release selected
          </button>
          <button
            onClick={handleBulkHide}
            className="btn btn-quiet px-3 py-1"
          >
            Hide selected
          </button>
          <button
            onClick={handleBulkDelete}
            className="btn btn-alert-fill px-3 py-1"
          >
            Delete selected
          </button>
          <button
            onClick={clearSelection}
            className="btn px-3 py-1 text-muted hover:text-ink"
          >
            Clear
          </button>
        </div>
      )}

      {/* Empty / Loading */}
      {loading && filteredAndGrouped.total === 0 && (
        <div className="panel text-center text-muted py-12">
          Loading challenges…
        </div>
      )}
      {!loading && filteredAndGrouped.total === 0 && (
        <div className="panel text-center text-muted py-12">
          No challenges match your filters
        </div>
      )}

      {/* Grouped list paginated */}
      <div className="space-y-6">
        {Object.entries(paginatedGroups.groups).map(([cat, list]) => (
          <section key={cat} className="space-y-3">
            <h3 className="text-lg font-bold flex items-center gap-3"><CategoryMark name={cat} className="w-6 h-6" />{cat}</h3>
            <div className="space-y-3">
              {list.map((item) => (
                <ChallengeCard
                  key={item.id}
                  c={item}
                  isSelected={selectedSet.has(item.id)}
                  onToggle={toggleSelected}
                  onRelease={handleToggleRelease}
                  onEdit={onEdit}
                  onDel={handleDelete}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-3">
        <button
          disabled={page === 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="btn btn-quiet px-4 py-2"
        >
          Previous
        </button>
        <div className="num text-muted px-3">
          Page {page} of {paginatedGroups.totalPages}
        </div>
        <button
          disabled={page === paginatedGroups.totalPages}
          onClick={() =>
            setPage((p) => Math.min(paginatedGroups.totalPages, p + 1))
          }
          className="btn btn-quiet px-4 py-2"
        >
          Next
        </button>
      </div>
    </div>
  );
}
