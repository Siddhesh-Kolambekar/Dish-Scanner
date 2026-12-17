import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

/**
 * Searchable multi-select dropdown.
 *
 * options:  [{ value, label, sublabel? }]
 * value:    array of selected option values
 * onChange: (nextValues) => void
 * onOpen:   optional, called each time the panel opens
 * onSearch: optional, (query) => void, called (debounced) as the user types.
 *           When given, filtering is left to the caller (server-side search)
 *           and `options` is shown as-is.
 * knownOptions: optional extra options used only to label selected chips
 *           (e.g. users already selected but not in the current results).
 */
function MultiSelectDropdown({
  options = [],
  value = [],
  onChange,
  onOpen,
  onSearch,
  knownOptions = [],
  searchDelay = 300,
  hint,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyText = "No results found",
  loading = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const searchRef = useRef(null);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target))
        setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) searchRef.current?.focus();
    else setQuery("");
  }, [open]);

  // Remember labels of every option seen so chips keep their names after the
  // option list changes (e.g. a new server-side search result).
  const labelCache = useRef(new Map());
  knownOptions.forEach((o) => labelCache.current.set(o.value, o.label));
  options.forEach((o) => labelCache.current.set(o.value, o.label));

  // Debounced server-side search.
  useEffect(() => {
    if (!open || !onSearch) return;
    const t = setTimeout(() => onSearch(query.trim()), searchDelay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, open, searchDelay]);

  const selected = useMemo(() => new Set(value), [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (onSearch || !q) return options;
    return options.filter(
      (o) =>
        String(o.label).toLowerCase().includes(q) ||
        String(o.sublabel ?? "")
          .toLowerCase()
          .includes(q),
    );
  }, [options, query, onSearch]);

  const toggle = (v) => {
    const next = new Set(selected);
    next.has(v) ? next.delete(v) : next.add(v);
    onChange?.([...next]);
  };

  const labelFor = (v) => labelCache.current.get(v) ?? String(v);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) onOpen?.();
    setOpen((o) => !o);
  };

  return (
    <div ref={rootRef} className="relative w-full text-left">
      <button
        type="button"
        onClick={toggleOpen}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:cursor-not-allowed disabled:bg-gray-100"
      >
        <span className="flex flex-wrap gap-1">
          {value.length === 0 ? (
            <span className="text-gray-400">{placeholder}</span>
          ) : (
            value.map((v) => (
              <span
                key={v}
                className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700"
              >
                {labelFor(v)}
                <X
                  className="h-3 w-3 cursor-pointer hover:text-blue-900"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(v);
                  }}
                />
              </span>
            ))
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-20 mt-1 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <ul
            role="listbox"
            aria-multiselectable="true"
            className="max-h-48 overflow-y-auto py-1"
          >
            {loading ? (
              <li className="px-3 py-2 text-sm text-gray-500">Loading...</li>
            ) : filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-gray-500">
                {onSearch && !query.trim() && hint ? hint : emptyText}
              </li>
            ) : (
              filtered.map((o) => {
                const isSel = selected.has(o.value);
                return (
                  <li
                    key={o.value}
                    role="option"
                    aria-selected={isSel}
                    onClick={() => toggle(o.value)}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-blue-50 ${isSel ? "bg-blue-50" : ""}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-gray-800">
                        {o.label}
                      </span>
                      {o.sublabel && (
                        <span className="block truncate text-xs text-gray-500">
                          {o.sublabel}
                        </span>
                      )}
                    </span>
                    {isSel && (
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default MultiSelectDropdown;
