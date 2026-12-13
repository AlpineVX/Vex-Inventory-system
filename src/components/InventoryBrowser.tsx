import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  ArrowUpDown,
  RotateCcw,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  X,
  Copy,
  History,
  Cpu,
  ShieldAlert,
  Wrench,
  QrCode,
  Plus,
  Pencil,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import {
  InventoryItem,
  AuditLog,
  VexCategory,
  CLUB_TEAMS,
  SENSOR_CATEGORIES,
  CATEGORY_PREFIX_MAP,
  classifyVexCategory,
  getCategoryDefaultLocation,
  getDaysOut,
  normalizeItemId,
} from '../types';
import { MobileInventoryList } from './MobileInventoryList';
import { playClick, playBeep, playSuccess } from '../services/soundFx';
import { getVexHardwareSpec } from '../data/vexSpecs';
import { SpotlightCard, useSlidingIndicator } from './MotionPrimitives';
import { CategoryIcon } from './CategoryIcon';

interface InventoryBrowserProps {
  items: InventoryItem[];
  logs?: AuditLog[];
  selectedCategory: VexCategory | 'All';
  onSelectCategory: (cat: VexCategory | 'All') => void;
  onOpenCheckout: (item: InventoryItem, defaultAction?: 'Check Out' | 'Check In') => void;
  onBatchAction?: (items: InventoryItem[], action: 'Check Out' | 'Check In', targetTeam?: string) => void;
  onBatchSetCondition?: (items: InventoryItem[], condition: 'Good' | 'Needs Repair') => void;
  onToggleCondition?: (item: InventoryItem) => void;
  onToggleReserved?: (item: InventoryItem) => void;
  onAddParts?: (items: InventoryItem[]) => void;
  onUpdateItemDetails?: (itemId: string, updates: { itemName: string; location: string; notes: string }) => void;
  onDeleteItem?: (itemId: string) => void;
  onOpenLabelPrinter?: () => void;
  isAdmin?: boolean;
  onOpenAdminUnlock?: () => void;
  isMobileMode?: boolean;
}

const CATEGORIES: (VexCategory | 'All')[] = [
  'All',
  'Sensors',
  'Optical',
  'Distance',
  'Inertial',
  'Rotational',
  'Brain',
  'Radio',
  'Solenoids',
];

export const InventoryBrowser: React.FC<InventoryBrowserProps> = ({
  items,
  logs = [],
  selectedCategory,
  onSelectCategory,
  onOpenCheckout,
  onBatchAction,
  onBatchSetCondition,
  onToggleCondition,
  onToggleReserved,
  onAddParts,
  onUpdateItemDetails,
  onDeleteItem,
  onOpenLabelPrinter,
  isAdmin = false,
  onOpenAdminUnlock,
  isMobileMode = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Available' | 'Checked Out' | 'Needs Repair'>('All');
  const [teamFilter, setTeamFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<'itemId' | 'itemName' | 'category' | 'status' | 'dateOut'>('itemId');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchTargetTeam, setBatchTargetTeam] = useState<string>('654V');
  const [inspectedItemId, setInspectedItemId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [copiedCsv, setCopiedCsv] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(60);

  // Admin: Add new catalog parts modal state
  const [isAddPartsOpen, setIsAddPartsOpen] = useState<boolean>(false);
  const [addCategory, setAddCategory] = useState<VexCategory>('Solenoids');
  const [addMode, setAddMode] = useState<'single' | 'range'>('single');
  const [addStartNum, setAddStartNum] = useState<number>(32);
  const [addEndNum, setAddEndNum] = useState<number>(35);
  const [addPartName, setAddPartName] = useState<string>('Pneumatic Solenoid');
  const [addLocation, setAddLocation] = useState<string>('Pneumatics Cabinet');

  // Admin: Edit / Delete inside Part Inspector Drawer
  const [isEditingInspector, setIsEditingInspector] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>('');
  const [editLocation, setEditLocation] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');
  const [confirmDeleteInspector, setConfirmDeleteInspector] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVisibleLimit(60);
  }, [selectedCategory, statusFilter, teamFilter, searchQuery, sortField, sortAsc]);

  // Suggest next unused number & default name/location when category changes in Add Parts modal
  const suggestNextForCategory = (cat: VexCategory) => {
    let maxNum = 0;
    const prefix = CATEGORY_PREFIX_MAP[cat];
    items.forEach((it) => {
      if (classifyVexCategory(it.category, it.itemName, it.itemId) === cat || String(it.itemId).startsWith(prefix)) {
        const m = String(it.itemId).match(/(\d+)$/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
    });
    const nextNum = maxNum + 1;
    setAddStartNum(nextNum);
    setAddEndNum(nextNum + 2);
    const defaultNames: Record<VexCategory, string> = {
      Brain: 'V5 Robot Brain',
      Radio: 'V5 Robot Radio',
      Optical: 'Optical Sensor',
      Distance: 'Distance Sensor',
      Inertial: 'Inertial Sensor',
      Rotational: 'Rotational Sensor',
      Solenoids: 'Pneumatic Solenoid',
      Sensors: 'V5 Sensor',
    };
    setAddPartName(defaultNames[cat] || 'VEX Component');
    setAddLocation(getCategoryDefaultLocation(cat));
  };

  const inspectedItem = useMemo(() => {
    if (!inspectedItemId) return null;
    return items.find((i) => i.itemId === inspectedItemId) || null;
  }, [items, inspectedItemId]);

  useEffect(() => {
    setIsEditingInspector(false);
    setConfirmDeleteInspector(false);
    if (inspectedItem) {
      setEditName(inspectedItem.itemName || '');
      setEditLocation(inspectedItem.location || getCategoryDefaultLocation(inspectedItem.category));
      setEditNotes(inspectedItem.notes || '');
    }
  }, [inspectedItemId]);

  const inspectedItemLogs = useMemo(() => {
    if (!inspectedItem) return [];
    const targetNorm = normalizeItemId(String(inspectedItem.itemId || ''), inspectedItem.category).toUpperCase();
    const rawTarget = String(inspectedItem.itemId || '').toUpperCase();
    return logs
      .filter((l) => {
        const logNorm = normalizeItemId(String(l.itemId || ''), l.category).toUpperCase();
        return logNorm === targetNorm || String(l.itemId || '').toUpperCase() === rawTarget;
      })
      .sort((a, b) => (new Date(b.timestamp).getTime() || 0) - (new Date(a.timestamp).getTime() || 0))
      .slice(0, 6);
  }, [inspectedItem, logs]);

  const { containerRef: catBarRef, setItemRef: setCatTabRef, indicator: catIndicator } =
    useSlidingIndicator<VexCategory | 'All'>(selectedCategory);

  const { containerRef: statusBarRef, setItemRef: setStatusTabRef, indicator: statusIndicator } =
    useSlidingIndicator<'All' | 'Available' | 'Checked Out' | 'Needs Repair'>(statusFilter);

  // Compute category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: items.length };
    CATEGORIES.forEach((cat) => {
      if (cat !== 'All') {
        if (cat === 'Sensors') {
          counts[cat] = items.filter(
            (i) => SENSOR_CATEGORIES.includes(i.category) || i.category === 'Sensors'
          ).length;
        } else if (cat === 'Solenoids') {
          counts[cat] = items.filter(
            (i) => classifyVexCategory(i.category, i.itemName, i.itemId) === 'Solenoids'
          ).length;
        } else {
          counts[cat] = items.filter((i) => i.category === cat).length;
        }
      }
    });
    return counts;
  }, [items]);

  // Unique teams currently with items plus official club teams
  const activeTeams = useMemo(() => {
    const teams = new Set<string>(CLUB_TEAMS);
    items.forEach((item) => {
      if (item.currentUser) teams.add(item.currentUser);
    });
    return Array.from(teams);
  }, [items]);

  // Filtered & sorted items
  const filteredItems = useMemo(() => {
    let result = items;

    // Category filter
    if (selectedCategory !== 'All') {
      if (selectedCategory === 'Sensors') {
        result = result.filter(
          (i) => SENSOR_CATEGORIES.includes(i.category) || i.category === 'Sensors'
        );
      } else if (selectedCategory === 'Solenoids') {
        result = result.filter(
          (i) => classifyVexCategory(i.category, i.itemName, i.itemId) === 'Solenoids'
        );
      } else {
        result = result.filter((i) => i.category === selectedCategory);
      }
    }

    // Status / Condition filter
    if (statusFilter === 'Needs Repair') {
      result = result.filter((i) => i.condition === 'Needs Repair');
    } else if (statusFilter !== 'All') {
      result = result.filter((i) => i.status === statusFilter);
    }

    // Team filter
    if (teamFilter !== 'All') {
      if (teamFilter === 'Unassigned') {
        result = result.filter((i) => !i.currentUser);
      } else {
        result = result.filter((i) => i.currentUser === teamFilter);
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (i) =>
          String(i.itemId || '').toLowerCase().includes(q) ||
          String(i.itemName || '').toLowerCase().includes(q) ||
          String(i.category || '').toLowerCase().includes(q) ||
          String(i.currentUser || '').toLowerCase().includes(q) ||
          String(i.notes || '').toLowerCase().includes(q) ||
          String(i.location || '').toLowerCase().includes(q)
      );
    }

    // Sorting (with natural numeric sorting so VEXM-2 comes before VEXM-10)
    return [...result].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'itemId') {
        cmp = String(a.itemId || '').localeCompare(String(b.itemId || ''), undefined, { numeric: true, sensitivity: 'base' });
      } else if (sortField === 'itemName') {
        cmp = String(a.itemName || '').localeCompare(String(b.itemName || ''), undefined, { numeric: true, sensitivity: 'base' });
      } else if (sortField === 'category') {
        cmp = String(a.category || '').localeCompare(String(b.category || ''));
      } else if (sortField === 'status') {
        cmp = String(a.status || '').localeCompare(String(b.status || ''));
      } else if (sortField === 'dateOut') {
        cmp = String(a.dateOut || '').localeCompare(String(b.dateOut || ''));
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [items, selectedCategory, statusFilter, teamFilter, searchQuery, sortField, sortAsc]);

  useEffect(() => {
    if (!inspectedItemId || isAddPartsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedItemId(null);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const navSource = filteredItems.length > 0 ? filteredItems : items;
        const idx = navSource.findIndex((x) => x.itemId === inspectedItemId);
        if (idx < 0) return;
        if (e.key === 'ArrowLeft' && idx > 0) {
          e.preventDefault();
          playClick();
          setInspectedItemId(navSource[idx - 1].itemId);
        } else if (e.key === 'ArrowRight' && idx < navSource.length - 1) {
          e.preventDefault();
          playClick();
          setInspectedItemId(navSource[idx + 1].itemId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedItemId, isAddPartsOpen, filteredItems, items]);

  useEffect(() => {
    if (!isAddPartsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAddPartsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddPartsOpen]);

  // Instant Item Profile matching (Page 10 in spreadsheet)
  const matchedExactItem = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.trim().toUpperCase();
    return items.find((i) => String(i.itemId || '').toUpperCase() === q);
  }, [searchQuery, items]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredItems.map((i) => i.itemId)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const exportToCSV = () => {
    const headers = ['Item ID', 'Item Name', 'Category', 'Status', 'Current Team/User', 'Date Out', 'Notes', 'Location'];
    const rows = filteredItems.map((i) => [
      String(i.itemId || ''),
      `"${String(i.itemName || '').replace(/"/g, '""')}"`,
      String(i.category || ''),
      String(i.status || ''),
      String(i.currentUser || ''),
      String(i.dateOut || ''),
      `"${String(i.notes || '').replace(/"/g, '""')}"`,
      `"${String(i.location || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `VEX_Inventory_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyFilteredTable = () => {
    const headers = ['Item ID', 'Item Name', 'Category', 'Status', 'Team', 'Date Out', 'Location'];
    const rows = filteredItems.map((i) =>
      [
        i.itemId || '',
        i.itemName || '',
        i.category || '',
        i.status || '',
        i.currentUser || '',
        i.dateOut || '',
        i.location || '',
      ].join('\t')
    );
    const tsv = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard?.writeText(tsv).catch(() => {});
    playClick();
    setCopiedCsv(true);
    setTimeout(() => setCopiedCsv(false), 1800);
  };

  const selectedItemsList = useMemo(() => {
    return items.filter((i) => selectedIds.has(i.itemId));
  }, [items, selectedIds]);

  const resetFilters = () => {
    setSearchQuery('');
    onSelectCategory('All');
    setStatusFilter('All');
    setTeamFilter('All');
  };

  if (isMobileMode) {
    return (
      <MobileInventoryList
        items={items}
        logs={logs}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        onOpenCheckout={onOpenCheckout}
        onToggleCondition={onToggleCondition}
        onToggleReserved={onToggleReserved}
        onOpenLabelPrinter={onOpenLabelPrinter}
        isAdmin={isAdmin}
        onOpenAdminUnlock={onOpenAdminUnlock || (() => {})}
      />
    );
  }

  return (
    <>
      {/* Desktop Rich Table View (Mobile view is already routed via isMobileMode) */}
      <div className="space-y-4">
        {/* Top Header & Fast Filter Bar */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#27272d]">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-100 mt-0.5">
                Full Parts Inventory
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Search, sort, and update all {items.length} club parts.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && onAddParts && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    suggestNextForCategory(addCategory);
                    setIsAddPartsOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors btn-crimson-glow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Parts</span>
                </button>
              )}
              {onOpenLabelPrinter && (
                <button
                  onClick={() => {
                    playClick();
                    onOpenLabelPrinter();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-lg transition-colors btn-tactile"
                >
                  <QrCode className="w-3.5 h-3.5 text-red-400" />
                  <span>Print QR Labels</span>
                </button>
              )}
              <button
                type="button"
                onClick={copyFilteredTable}
                title="Copy current filtered rows to paste into Sheets"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-lg transition-colors btn-tactile"
              >
                {copiedCsv ? <Check className="w-3.5 h-3.5 text-zinc-100" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
                <span>{copiedCsv ? 'Copied' : 'Copy Rows'}</span>
              </button>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-lg transition-colors btn-tactile"
              >
                <Download className="w-3.5 h-3.5 text-zinc-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Category Segmented Filter Tabs with Spring Sliding Pill */}
          <div
            ref={catBarRef}
            className="relative flex items-center gap-1 mt-3.5 overflow-x-auto p-1 bg-[#111114] border border-[#27272d] rounded-xl scrollbar-none"
          >
            {catIndicator.ready && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translate3d(${catIndicator.left}px, ${catIndicator.top}px, 0)`,
                  width: `${catIndicator.width}px`,
                  height: `${catIndicator.height}px`,
                }}
                className="absolute top-0 left-0 rounded-lg bg-[#1a1a1f] border border-red-500/45 shadow-sm pointer-events-none transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
              />
            )}
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat;
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  ref={setCatTabRef(cat)}
                  onClick={() => {
                    playClick();
                    onSelectCategory(cat);
                  }}
                  className={`relative z-10 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-zinc-100 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-red-400 font-semibold' : 'text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Control Bar: Search + Status Filter + Team Filter */}
        <div className="p-3 bg-[#111114] border border-[#27272d] rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchInputRef}
              data-global-search="true"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search part ID, specs, team... (Press '/' to focus)"
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500 crimson-focus-glow font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-100 btn-tactile"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Secondary Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Segmented Control with Spring Sliding Pill */}
            <div
              ref={statusBarRef}
              className="relative flex items-center bg-[#09090b] p-0.5 rounded-lg border border-[#27272d] text-xs font-medium"
            >
              {statusIndicator.ready && (
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${statusIndicator.left}px, ${statusIndicator.top}px, 0)`,
                    width: `${statusIndicator.width}px`,
                    height: `${statusIndicator.height}px`,
                  }}
                  className={`absolute top-0 left-0 rounded-md pointer-events-none transition-[transform,width,height,background-color,border-color] duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)] border ${
                    statusFilter === 'Checked Out'
                      ? 'bg-amber-500/20 border-amber-500/40'
                      : statusFilter === 'Needs Repair'
                      ? 'bg-red-500/20 border-red-500/40'
                      : statusFilter === 'Available'
                      ? 'bg-zinc-200/15 border-zinc-400/40'
                      : 'bg-[#1a1a1f] border-red-500/40'
                  }`}
                />
              )}
              <button
                ref={setStatusTabRef('All')}
                onClick={() => {
                  playClick();
                  setStatusFilter('All');
                }}
                className={`relative z-10 px-2.5 py-1 rounded-md transition-colors duration-150 ${
                  statusFilter === 'All' ? 'text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                All
              </button>
              <button
                ref={setStatusTabRef('Available')}
                onClick={() => {
                  playClick();
                  setStatusFilter('Available');
                }}
                className={`relative z-10 px-2.5 py-1 rounded-md transition-colors duration-150 ${
                  statusFilter === 'Available' ? 'text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Available
              </button>
              <button
                ref={setStatusTabRef('Checked Out')}
                onClick={() => {
                  playClick();
                  setStatusFilter('Checked Out');
                }}
                className={`relative z-10 px-2.5 py-1 rounded-md transition-colors duration-150 ${
                  statusFilter === 'Checked Out' ? 'text-amber-400 font-semibold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Checked Out
              </button>
              <button
                ref={setStatusTabRef('Needs Repair')}
                onClick={() => {
                  playClick();
                  setStatusFilter('Needs Repair');
                }}
                className={`relative z-10 px-2.5 py-1 rounded-md transition-colors duration-150 ${
                  statusFilter === 'Needs Repair' ? 'text-red-400 font-semibold' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Needs Repair
              </button>
            </div>

            {/* Team Filter Dropdown */}
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-300 font-medium focus:outline-none focus:border-red-500"
            >
              <option value="All">All Teams</option>
              {activeTeams.map((t) => (
                <option key={t} value={t}>
                  Team {t}
                </option>
              ))}
              <option value="Unassigned">Unassigned in Pit</option>
            </select>

            {(searchQuery || selectedCategory !== 'All' || statusFilter !== 'All' || teamFilter !== 'All') && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-100 bg-[#1a1a1f] border border-[#27272d] rounded-lg transition-colors btn-tactile"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Instant Item Profile & Scan Tool */}
        {matchedExactItem && (
          <SpotlightCard tilt className="p-4 bg-[#1a1a1f] border border-red-500/35 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in-up">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 font-mono">
                  EXACT PART MATCH
                </span>
                <span className="text-xs font-mono font-bold text-zinc-100 bg-[#09090b] px-2 py-0.5 rounded border border-[#27272d]">
                  {matchedExactItem.itemId}
                </span>
              </div>
              <div className="text-sm font-semibold text-zinc-100">{matchedExactItem.itemName}</div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                <span>
                  Status:{' '}
                  <strong
                    className={
                      matchedExactItem.status === 'Available'
                        ? 'text-zinc-200 font-mono'
                        : 'text-amber-400 font-mono'
                    }
                  >
                    {matchedExactItem.status}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Checked Out To:{' '}
                  <strong className="text-zinc-200">
                    {matchedExactItem.currentUser
                      ? `Team ${matchedExactItem.currentUser}`
                      : 'In Pit Storage'}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Season Checkouts:{' '}
                  <strong className="text-zinc-200 font-mono">
                    {matchedExactItem.timesCheckedOut}
                  </strong>
                </span>
                {matchedExactItem.dateOut && (
                  <>
                    <span>·</span>
                    <span>Date Out: <span className="font-mono text-zinc-300">{matchedExactItem.dateOut}</span></span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {matchedExactItem.status === 'Available' ? (
                <button
                  onClick={() => onOpenCheckout(matchedExactItem, 'Check Out')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm btn-crimson-glow"
                >
                  Check Out {matchedExactItem.itemId}
                </button>
              ) : (
                <button
                  onClick={() => onOpenCheckout(matchedExactItem, 'Check In')}
                  className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-white rounded-lg transition-colors shadow-sm btn-tactile"
                >
                  Check In (Return)
                </button>
              )}
            </div>
          </SpotlightCard>
        )}

        {/* Bulk Action Toolbar if items selected */}
        {selectedIds.size > 0 && onBatchAction && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 bg-[#1a1a1f] border border-red-500/35 rounded-xl text-xs animate-fade-in-up">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-zinc-100 font-mono tabular-nums">{selectedIds.size} selected</span>
              {isAdmin && (
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <span>· Assign team:</span>
                  <select
                    value={batchTargetTeam}
                    onChange={(e) => setBatchTargetTeam(e.target.value)}
                    className="px-2 py-1 text-xs bg-[#09090b] border border-[#27272d] rounded-md text-zinc-100 font-mono focus:outline-none focus:border-red-500"
                    aria-label="Target team for batch checkout"
                  >
                    {CLUB_TEAMS.map((t) => (
                      <option key={t} value={t}>
                        Team {t}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap font-sans">
              <button
                onClick={() => {
                  onBatchAction(selectedItemsList, 'Check Out', isAdmin ? batchTargetTeam : undefined);
                  setSelectedIds(new Set());
                }}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg btn-crimson-glow"
              >
                {isAdmin ? `Check Out → ${batchTargetTeam}` : 'Batch Check Out'}
              </button>
              <button
                onClick={() => {
                  onBatchAction(selectedItemsList, 'Check In', isAdmin ? batchTargetTeam : undefined);
                  setSelectedIds(new Set());
                }}
                className="px-3 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-lg transition-colors btn-tactile"
              >
                Batch Check In
              </button>
              {isAdmin && onBatchSetCondition && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onBatchSetCondition(selectedItemsList, 'Needs Repair');
                      setSelectedIds(new Set());
                    }}
                    className="px-2.5 py-1.5 text-red-400 bg-[#09090b] hover:bg-red-500/15 border border-red-500/35 font-semibold rounded-lg transition-colors btn-tactile"
                  >
                    Flag Repair
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onBatchSetCondition(selectedItemsList, 'Good');
                      setSelectedIds(new Set());
                    }}
                    className="px-2.5 py-1.5 text-zinc-200 bg-[#09090b] hover:bg-[#27272d] border border-[#27272d] font-semibold rounded-lg transition-colors btn-tactile"
                  >
                    Mark Good
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedIds(new Set())}
                className="px-2.5 py-1.5 text-zinc-400 hover:text-zinc-100"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Dense High-Performance Data Table */}
        <div className="border border-[#27272d] bg-[#111114] rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[640px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-[#09090b] border-b border-[#27272d] text-zinc-400 select-none font-medium">
                <tr>
                  <th className="py-3 px-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={filteredItems.length > 0 && selectedIds.size === filteredItems.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-zinc-700 bg-[#09090b] text-amber-500 accent-amber-500 cursor-pointer"
                    />
                  </th>
                  <th
                    onClick={() => toggleSort('itemId')}
                    className={`py-3 px-3 w-32 font-semibold hover:text-zinc-100 cursor-pointer transition-colors ${sortField === 'itemId' ? 'text-zinc-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>PART ID</span>
                      {sortField === 'itemId' ? (
                        <ChevronDown className={`w-3.5 h-3.5 text-red-400 transition-transform duration-200 ${sortAsc ? '' : 'rotate-180'}`} />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('itemName')}
                    className={`py-3 px-3 w-64 font-semibold hover:text-zinc-100 cursor-pointer transition-colors ${sortField === 'itemName' ? 'text-zinc-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>PART NAME &amp; SPECS</span>
                      {sortField === 'itemName' ? (
                        <ChevronDown className={`w-3.5 h-3.5 text-red-400 transition-transform duration-200 ${sortAsc ? '' : 'rotate-180'}`} />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('category')}
                    className={`py-3 px-3 w-32 font-semibold hover:text-zinc-100 cursor-pointer transition-colors ${sortField === 'category' ? 'text-zinc-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>CATEGORY</span>
                      {sortField === 'category' ? (
                        <ChevronDown className={`w-3.5 h-3.5 text-red-400 transition-transform duration-200 ${sortAsc ? '' : 'rotate-180'}`} />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('status')}
                    className={`py-3 px-3 w-28 font-semibold hover:text-zinc-100 cursor-pointer transition-colors ${sortField === 'status' ? 'text-zinc-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>STATUS</span>
                      {sortField === 'status' ? (
                        <ChevronDown className={`w-3.5 h-3.5 text-red-400 transition-transform duration-200 ${sortAsc ? '' : 'rotate-180'}`} />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                      )}
                    </div>
                  </th>
                  <th className="py-3 px-3 w-36 font-semibold">TEAM</th>
                  <th
                    onClick={() => toggleSort('dateOut')}
                    className={`py-3 px-3 w-28 font-semibold hover:text-zinc-100 cursor-pointer transition-colors ${sortField === 'dateOut' ? 'text-zinc-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>DATE OUT</span>
                      {sortField === 'dateOut' ? (
                        <ChevronDown className={`w-3.5 h-3.5 text-red-400 transition-transform duration-200 ${sortAsc ? '' : 'rotate-180'}`} />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                      )}
                    </div>
                  </th>
                  <th className="py-3 px-3 min-w-[180px] font-semibold">LOCATION &amp; NOTES</th>
                  <th className="py-3 px-3 w-24 text-right font-semibold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1f] font-sans">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-zinc-400">
                      <p className="text-sm font-semibold text-zinc-100">No matching items found</p>
                      <p className="text-xs text-zinc-500 mt-1">Try adjusting search parameters or reset filters</p>
                      <button
                        onClick={resetFilters}
                        className="mt-3 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-lg transition-colors"
                      >
                        Reset All Filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  displayedItems.map((item, idx) => {
                    const isChecked = selectedIds.has(item.itemId);
                    const isAvailable = item.status === 'Available';
                    const cleanItemName =
                      !item.itemName || item.itemName === '#N/A' || item.itemName.startsWith('Dashboard #')
                        ? `VEX ${item.category} Component`
                        : item.itemName;
                    const cleanNotes =
                      item.notes && !item.notes.includes('█') && !item.notes.includes('#') && !item.notes.includes('░')
                        ? item.notes
                        : '';
                    const spec = getVexHardwareSpec(item.category);

                    return (
                      <tr
                        key={`${item.itemId}-${idx}`}
                        onClick={() => {
                          playClick();
                          setInspectedItemId(item.itemId);
                        }}
                        style={idx < 14 ? ({ '--row-idx': idx } as React.CSSProperties) : undefined}
                        className={`group cursor-pointer hover:bg-[#1a1a1f] transition-colors ${idx < 14 ? 'animate-row-enter' : ''} ${
                          inspectedItemId === item.itemId
                            ? 'bg-red-500/10'
                            : isChecked
                            ? 'bg-amber-500/10'
                            : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td
                          className="py-2.5 px-3.5 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              playClick();
                              handleToggleSelect(item.itemId);
                            }}
                            className="rounded border-zinc-700 bg-[#09090b] text-amber-500 accent-amber-500 cursor-pointer"
                          />
                        </td>

                        {/* Item ID */}
                        <td className="py-2.5 px-3 font-mono font-bold text-zinc-100 whitespace-nowrap">
                          <span className="truncate max-w-[140px] inline-block bg-[#1a1a1f] px-2 py-0.5 rounded border border-zinc-700 font-mono">
                            {item.itemId}
                          </span>
                        </td>

                        {/* Item Name */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <CategoryIcon
                              category={item.category}
                              itemName={cleanItemName}
                              itemId={item.itemId}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-zinc-100 group-hover:text-amber-400 line-clamp-1 transition-colors">
                                {cleanItemName}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono mt-0.5">
                                <span className="text-zinc-400 truncate max-w-[170px]" title={spec.interfaceProtocol}>
                                  {spec.interfaceProtocol}
                                </span>
                                {item.timesCheckedOut > 0 && (
                                  <span className="text-zinc-500">· {item.timesCheckedOut}x out</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-2.5 px-3 text-zinc-300 text-xs whitespace-nowrap font-mono">
                          {item.category}
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isAvailable ? (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-zinc-200/10 text-zinc-200 border border-zinc-400/25 rounded">
                                AVAILABLE
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded">
                                CHECKED OUT
                              </span>
                            )}
                            {item.reserved && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase bg-red-500/15 text-red-300 border border-red-500/35 rounded">
                                <Lock className="w-2.5 h-2.5" />
                                HOLD
                              </span>
                            )}
                            {item.condition === 'Needs Repair' && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase bg-red-500/15 text-red-400 border border-red-500/35 rounded">
                                <Wrench className="w-2.5 h-2.5" />
                                REPAIR
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Team / Holder */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {item.currentUser ? (
                            <span className="font-mono font-bold text-zinc-100">
                              Team {item.currentUser}
                            </span>
                          ) : (
                            <span className="text-zinc-600 font-mono">—</span>
                          )}
                        </td>

                        {/* Date Out */}
                        <td className="py-2.5 px-3 text-zinc-400 font-mono tabular-nums whitespace-nowrap">
                          {(() => {
                            if (!item.dateOut) return '—';
                            const days = !isAvailable ? getDaysOut(item.dateOut) : null;
                            return (
                              <div className="flex items-center gap-1.5">
                                <span>{item.dateOut}</span>
                                {days !== null && (
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      days >= 14
                                        ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                                        : days >= 7
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'text-zinc-500'
                                    }`}
                                  >
                                    {days}d
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        {/* Notes / Location */}
                        <td className="py-2.5 px-3 text-zinc-300 max-w-xs truncate" title={cleanNotes || item.location}>
                          <div className="truncate text-zinc-300">{cleanNotes || '—'}</div>
                          {item.location && (
                            <div className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5 font-mono">
                              <MapPin className="w-3 h-3 text-zinc-500 shrink-0" />
                              <span className="truncate">{item.location}</span>
                            </div>
                          )}
                        </td>

                        {/* Action Button */}
                        <td
                          className="py-2.5 px-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isAvailable ? (
                            <button
                              onClick={() => {
                                playBeep();
                                onOpenCheckout(item, 'Check Out');
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-zinc-100 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-md transition-colors active:translate-y-px btn-tactile"
                            >
                              Check Out
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                playBeep();
                                onOpenCheckout(item, 'Check In');
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-zinc-100 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-md transition-colors active:translate-y-px btn-tactile"
                            >
                              Check In
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer Summary */}
          <div className="px-4 py-3 bg-[#09090b] border-t border-[#27272d] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400 font-mono">
            <div className="flex items-center gap-2 flex-wrap">
              <span>
                SHOWING <span className="font-bold text-zinc-100">{displayedItems.length}</span> OF{' '}
                <span className="font-bold text-zinc-100">{filteredItems.length}</span> PARTS
              </span>
              {selectedCategory !== 'All' && <span>in {selectedCategory}</span>}
              {filteredItems.length > visibleLimit && (
                <div className="flex items-center gap-1.5 ml-1">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setVisibleLimit((prev) => prev + 60);
                    }}
                    className="px-2 py-0.5 rounded bg-[#1a1a1f] hover:bg-[#27272d] text-zinc-200 border border-[#27272d] text-[11px]"
                  >
                    + Show 60 More
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setVisibleLimit(filteredItems.length);
                    }}
                    className="px-2 py-0.5 rounded bg-[#1a1a1f] hover:bg-[#27272d] text-zinc-400 border border-[#27272d] text-[11px]"
                  >
                    Show All
                  </button>
                </div>
              )}
              <span className="hidden lg:inline text-zinc-600">· Click any row for specs &amp; history</span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                <strong className="text-zinc-200 font-bold">{filteredItems.filter((i) => i.status === 'Available').length}</strong> AVAILABLE
              </span>
              <span>·</span>
              <span>
                <strong className="text-amber-400 font-bold">{filteredItems.filter((i) => i.status === 'Checked Out').length}</strong> CHECKED OUT
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Part Details Slide-Over Drawer */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-black/70 backdrop-blur-xs animate-backdrop-enter"
          onClick={() => setInspectedItemId(null)}
        >
          <aside
            aria-label="Part Details"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-[#111114] border-t sm:border-t-0 sm:border-l border-[#27272d] rounded-t-3xl sm:rounded-none max-h-[92vh] sm:max-h-full sm:h-full flex flex-col shadow-2xl animate-drawer-enter"
          >
            {(() => {
              const spec = getVexHardwareSpec(inspectedItem.category);
              const isAvail = inspectedItem.status === 'Available';
              const navSource = filteredItems.length > 0 ? filteredItems : items;
              const currentIdx = navSource.findIndex((x) => x.itemId === inspectedItem.itemId);
              const prevItem = currentIdx > 0 ? navSource[currentIdx - 1] : null;
              const nextItem = currentIdx >= 0 && currentIdx < navSource.length - 1 ? navSource[currentIdx + 1] : null;
              return (
                <>
                  {/* Drawer Header */}
                  <div className="px-5 py-4 bg-[#09090b] border-b border-[#27272d] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 text-xs font-mono font-bold text-zinc-100 bg-[#1a1a1f] border border-zinc-700 rounded">
                          {inspectedItem.itemId}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(inspectedItem.itemId).catch(() => {});
                            playClick();
                            setCopiedId(true);
                            setTimeout(() => setCopiedId(false), 1600);
                          }}
                          className="text-[11px] font-mono text-zinc-400 hover:text-zinc-100 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1a1a1f] border border-[#27272d] btn-tactile"
                          title="Copy Part ID"
                        >
                          {copiedId ? <Check className="w-3 h-3 text-zinc-100" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId ? 'Copied' : 'Copy'}</span>
                        </button>
                        {currentIdx >= 0 && (
                          <div className="flex items-center gap-0.5 bg-[#1a1a1f] border border-[#27272d] rounded px-0.5 py-0.5">
                            <button
                              type="button"
                              disabled={!prevItem}
                              onClick={() => {
                                if (!prevItem) return;
                                playClick();
                                setInspectedItemId(prevItem.itemId);
                              }}
                              title="Previous part"
                              aria-label="Previous part"
                              className="p-0.5 text-zinc-400 hover:text-zinc-100 disabled:opacity-30 rounded transition-colors"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[10px] font-mono text-zinc-500 px-1 tabular-nums">
                              {currentIdx + 1}/{navSource.length}
                            </span>
                            <button
                              type="button"
                              disabled={!nextItem}
                              onClick={() => {
                                if (!nextItem) return;
                                playClick();
                                setInspectedItemId(nextItem.itemId);
                              }}
                              title="Next part"
                              aria-label="Next part"
                              className="p-0.5 text-zinc-400 hover:text-zinc-100 disabled:opacity-30 rounded transition-colors"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 mt-2">
                        <CategoryIcon
                          category={inspectedItem.category}
                          itemName={inspectedItem.itemName}
                          itemId={inspectedItem.itemId}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-zinc-100 truncate">
                            {inspectedItem.itemName}
                          </h2>
                          <p className="text-xs text-zinc-400 font-mono mt-0.5 truncate">
                            {inspectedItem.category} · {inspectedItem.location || 'Warehouse Storage'}
                          </p>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setInspectedItemId(null)}
                      aria-label="Close Inspector"
                      className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-[#1a1a1f] rounded-lg transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Drawer Body */}
                  <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* Status Card */}
                    <div className="p-4 rounded-xl bg-[#09090b] border border-[#27272d] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                          Current Status
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {inspectedItem.reserved && (
                            <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded border bg-red-500/15 text-red-300 border-red-500/35 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Competition Hold
                            </span>
                          )}
                          {inspectedItem.condition === 'Needs Repair' && (
                            <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded border bg-red-500/15 text-red-400 border-red-500/35 flex items-center gap-1">
                              <Wrench className="w-3 h-3" />
                              Needs Repair
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded border ${
                              isAvail
                                ? 'bg-zinc-200/10 text-zinc-200 border-zinc-400/25'
                                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            }`}
                          >
                            {inspectedItem.status}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                        <div>
                          <div className="text-[10px] text-zinc-500 font-mono uppercase">Team</div>
                          <div className="font-semibold text-zinc-100 font-mono mt-0.5">
                            {inspectedItem.currentUser ? `Team ${inspectedItem.currentUser}` : 'In Pit Storage'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-zinc-500 font-mono uppercase">Date Out</div>
                          <div className="font-semibold text-zinc-200 font-mono mt-0.5">
                            {inspectedItem.dateOut || '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-zinc-500 font-mono uppercase">Season Uses</div>
                          <div className="font-semibold text-zinc-200 font-mono mt-0.5">
                            {inspectedItem.timesCheckedOut || 0} checkouts
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-zinc-500 font-mono uppercase">Location</div>
                          <div className="font-semibold text-zinc-200 font-mono mt-0.5 truncate">
                            {inspectedItem.location || 'Main Pit'}
                          </div>
                        </div>
                      </div>

                      {inspectedItem.notes && (
                        <div className="pt-2 border-t border-[#1a1a1f] text-xs text-zinc-300">
                          <div className="text-[10px] text-zinc-500 font-mono uppercase mb-0.5">Active Notes</div>
                          <p className="font-sans leading-relaxed">{inspectedItem.notes}</p>
                        </div>
                      )}

                      {(onToggleCondition || (isAdmin && onToggleReserved)) && (
                        <div className="pt-2 border-t border-[#1a1a1f] space-y-2">
                          {onToggleCondition && (
                            <button
                              type="button"
                              onClick={() => {
                                playClick();
                                onToggleCondition(inspectedItem);
                              }}
                              className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors btn-tactile ${
                                inspectedItem.condition === 'Needs Repair'
                                  ? 'bg-zinc-100 hover:bg-white text-zinc-950 border-zinc-200'
                                  : 'bg-[#111114] hover:bg-red-500/10 text-red-400 border-red-500/35'
                              }`}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>
                                {inspectedItem.condition === 'Needs Repair'
                                  ? 'Clear Flag — Mark Part Good'
                                  : 'Flag Part as Needs Repair'}
                              </span>
                            </button>
                          )}

                          {isAdmin && onToggleReserved && (
                            <button
                              type="button"
                              onClick={() => {
                                playClick();
                                onToggleReserved(inspectedItem);
                              }}
                              className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors btn-tactile ${
                                inspectedItem.reserved
                                  ? 'bg-red-600/20 hover:bg-red-600/30 text-red-300 border-red-500/40'
                                  : 'bg-[#111114] hover:bg-[#1a1a1f] text-zinc-200 border-[#27272d]'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>
                                {inspectedItem.reserved
                                  ? 'Release Competition Hold'
                                  : 'Reserve for Competition'}
                              </span>
                            </button>
                          )}

                          {/* Admin Part Metadata Edit & Retire Controls */}
                          {isAdmin && (onUpdateItemDetails || onDeleteItem) && (
                            <div className="pt-2 border-t border-[#1a1a1f] space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                {onUpdateItemDetails && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playClick();
                                      setIsEditingInspector((prev) => !prev);
                                      setConfirmDeleteInspector(false);
                                    }}
                                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] text-xs font-medium text-zinc-200 flex items-center justify-center gap-1.5 transition-colors btn-tactile"
                                  >
                                    <Pencil className="w-3 h-3 text-zinc-400" />
                                    <span>{isEditingInspector ? 'Cancel Edit' : 'Edit Part Info'}</span>
                                  </button>
                                )}

                                {onDeleteItem && !confirmDeleteInspector && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playClick();
                                      setConfirmDeleteInspector(true);
                                      setIsEditingInspector(false);
                                    }}
                                    className="py-1.5 px-2.5 rounded-lg bg-[#111114] hover:bg-rose-500/15 border border-rose-500/30 text-xs font-medium text-rose-400 flex items-center justify-center gap-1.5 transition-colors btn-tactile"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Retire Part</span>
                                  </button>
                                )}
                              </div>

                              {confirmDeleteInspector && onDeleteItem && (
                                <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/35 flex items-center justify-between gap-2 text-xs animate-pop">
                                  <span className="text-rose-200 font-medium">Remove {inspectedItem.itemId}?</span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteInspector(false)}
                                      className="px-2.5 py-1 rounded bg-[#1a1a1f] text-zinc-300 border border-[#27272d]"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playClick();
                                        const deletedId = inspectedItem.itemId;
                                        setInspectedItemId(null);
                                        onDeleteItem(deletedId);
                                      }}
                                      className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold"
                                    >
                                      Confirm
                                    </button>
                                  </div>
                                </div>
                              )}

                              {isEditingInspector && onUpdateItemDetails && (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    playSuccess();
                                    onUpdateItemDetails(inspectedItem.itemId, {
                                      itemName: editName,
                                      location: editLocation,
                                      notes: editNotes,
                                    });
                                    setIsEditingInspector(false);
                                  }}
                                  className="p-3 rounded-lg bg-[#111114] border border-red-500/30 space-y-2.5 text-xs animate-fade-in-up"
                                >
                                  <div>
                                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                                      Part Name
                                    </label>
                                    <input
                                      type="text"
                                      value={editName}
                                      onChange={(e) => setEditName(e.target.value)}
                                      className="w-full px-2.5 py-1.5 bg-[#09090b] border border-[#27272d] rounded text-zinc-100 focus:outline-none focus:border-red-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                                      Cabinet / Bin Location
                                    </label>
                                    <input
                                      type="text"
                                      value={editLocation}
                                      onChange={(e) => setEditLocation(e.target.value)}
                                      className="w-full px-2.5 py-1.5 bg-[#09090b] border border-[#27272d] rounded text-zinc-100 focus:outline-none focus:border-red-500"
                                    />
                                    <div className="flex flex-wrap gap-1 mt-1.5">
                                      {['Cabinet 1', 'Sensor Cabinet', 'Pneumatics Cabinet', 'Competition Case'].map((loc) => (
                                        <button
                                          key={loc}
                                          type="button"
                                          onClick={() => setEditLocation(loc)}
                                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1a1a1f] text-zinc-300 hover:text-zinc-100 border border-[#27272d]"
                                        >
                                          {loc}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                                      Notes
                                    </label>
                                    <input
                                      type="text"
                                      value={editNotes}
                                      onChange={(e) => setEditNotes(e.target.value)}
                                      className="w-full px-2.5 py-1.5 bg-[#09090b] border border-[#27272d] rounded text-zinc-100 focus:outline-none focus:border-red-500"
                                    />
                                  </div>
                                  <button
                                    type="submit"
                                    className="w-full py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg btn-crimson-glow"
                                  >
                                    Save Changes
                                  </button>
                                </form>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* VEX Technical Specifications */}
                    <div className="p-4 rounded-xl bg-[#09090b] border border-[#27272d] space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-200">
                          <Cpu className="w-3.5 h-3.5 text-red-400" />
                          <span>VEX V5 Technical Spec</span>
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">
                          PN {spec.officialPartNumber}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-[11px] font-mono">
                        <div className="p-2 rounded bg-[#111114] border border-[#1a1a1f]">
                          <div className="text-zinc-500 text-[10px]">INTERFACE</div>
                          <div className="text-zinc-200 mt-0.5">{spec.interfaceProtocol}</div>
                        </div>
                        <div className="p-2 rounded bg-[#111114] border border-[#1a1a1f]">
                          <div className="text-zinc-500 text-[10px]">OPERATING RANGE</div>
                          <div className="text-zinc-200 mt-0.5">{spec.operatingRange}</div>
                        </div>
                      </div>

                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {spec.keySpecs.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1 h-1 rounded-full bg-red-500 mt-1.5 shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="p-2.5 rounded-lg bg-[#111114] border border-zinc-800 text-[11px] text-amber-300/90 font-mono flex items-start gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                        <span>{spec.gameManualRule}</span>
                      </div>
                    </div>

                    {/* Recent History */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-200">
                          <History className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Recent History</span>
                        </div>
                        <span className="text-[11px] font-mono text-zinc-500">
                          {inspectedItemLogs.length} entries
                        </span>
                      </div>

                      {inspectedItemLogs.length === 0 ? (
                        <div className="p-4 rounded-xl bg-[#09090b] border border-[#27272d] text-xs text-zinc-500 text-center font-mono">
                          No checkout history yet for {inspectedItem.itemId}.
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#09090b] border border-[#27272d] divide-y divide-[#1a1a1f]">
                          {inspectedItemLogs.map((log) => (
                            <div key={log.id} className="p-3 text-xs space-y-1">
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-mono font-semibold text-[11px] ${
                                    log.action === 'Check Out' ? 'text-amber-400' : 'text-zinc-200'
                                  }`}
                                >
                                  {log.action} · Team {log.team || '—'}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-500">
                                  {new Date(log.timestamp).toLocaleDateString()}
                                </span>
                              </div>
                              {log.notes && (
                                <p className="text-[11px] text-zinc-400">{log.notes}</p>
                              )}
                              {log.userEmail && (
                                <div className="text-[10px] font-mono text-zinc-500">{log.userEmail}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Drawer Sticky Footer CTA */}
                  <div className="p-4 bg-[#09090b] border-t border-[#27272d] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectedItemId(null)}
                      className="px-4 py-2.5 text-xs font-medium text-zinc-300 bg-[#1a1a1f] hover:bg-[#27272d] border border-[#27272d] rounded-xl transition-colors btn-tactile"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playBeep();
                        onOpenCheckout(inspectedItem, isAvail ? 'Check Out' : 'Check In');
                      }}
                      className={`flex-1 py-2.5 text-xs font-semibold rounded-xl transition-colors shadow-sm ${
                        isAvail
                          ? 'bg-red-600 hover:bg-red-700 text-white btn-crimson-glow'
                          : 'bg-zinc-100 hover:bg-white text-zinc-950 btn-tactile'
                      }`}
                    >
                      {isAvail ? `Check Out ${inspectedItem.itemId}` : `Check In ${inspectedItem.itemId}`}
                    </button>
                  </div>
                </>
              );
            })()}
          </aside>
        </div>
      )}

      {/* Admin Add Hardware Parts Modal */}
      {isAdmin && isAddPartsOpen && onAddParts && (
        <div
          onClick={() => setIsAddPartsOpen(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-backdrop-enter"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111114] border-t sm:border border-[#27272d] rounded-t-3xl sm:rounded-2xl max-w-md w-full overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom,0px)] animate-modal-enter"
          >
            <div className="w-12 h-1.5 bg-zinc-700/80 rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />
            <div className="px-5 py-3.5 bg-[#09090b] border-b border-[#27272d] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-red-400" />
                <h2 className="text-sm font-bold text-zinc-100">Add New Parts to Catalog</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddPartsOpen(false)}
                className="text-zinc-400 hover:text-zinc-100 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const start = Math.max(1, Math.min(999, addStartNum || 1));
                const end = addMode === 'range' ? Math.max(start, Math.min(start + 24, addEndNum || start)) : start;
                const prefix = CATEGORY_PREFIX_MAP[addCategory];
                const newItems: InventoryItem[] = [];
                for (let n = start; n <= end; n++) {
                  newItems.push({
                    itemId: `${prefix}-${n}`,
                    itemName: addPartName.trim() || `VEX ${addCategory}`,
                    category: addCategory,
                    status: 'Available',
                    currentUser: '',
                    dateOut: '',
                    notes: 'In storage, added by Admin',
                    timesCheckedOut: 0,
                    location: addLocation.trim() || getCategoryDefaultLocation(addCategory),
                    condition: 'Good',
                  });
                }
                playSuccess();
                onAddParts(newItems);
                setIsAddPartsOpen(false);
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1.5">
                  Category
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                  {(['Brain', 'Radio', 'Solenoids', 'Optical', 'Distance', 'Inertial', 'Rotational'] as VexCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        playClick();
                        setAddCategory(cat);
                        suggestNextForCategory(cat);
                      }}
                      className={`px-2 py-1.5 rounded-lg border font-medium transition-colors ${
                        addCategory === cat
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-200 font-bold'
                          : 'bg-[#09090b] text-zinc-300 border-[#27272d] hover:border-zinc-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono uppercase text-zinc-400">Part Number Mode</span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#09090b] border border-[#27272d] font-mono">
                  <button
                    type="button"
                    onClick={() => setAddMode('single')}
                    className={`px-2.5 py-1 rounded text-[11px] ${
                      addMode === 'single' ? 'bg-[#1a1a1f] text-zinc-100 font-bold' : 'text-zinc-400'
                    }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode('range')}
                    className={`px-2.5 py-1 rounded text-[11px] ${
                      addMode === 'range' ? 'bg-[#1a1a1f] text-zinc-100 font-bold' : 'text-zinc-400'
                    }`}
                  >
                    Number Range
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                    {addMode === 'range' ? 'Start #' : 'Part #'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={addStartNum}
                    onChange={(e) => setAddStartNum(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 font-mono focus:outline-none focus:border-red-500"
                  />
                </div>
                {addMode === 'range' ? (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                      End # (max +25)
                    </label>
                    <input
                      type="number"
                      min={addStartNum}
                      max={addStartNum + 24}
                      value={addEndNum}
                      onChange={(e) => setAddEndNum(parseInt(e.target.value, 10) || addStartNum)}
                      className="w-full px-3 py-2 bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 font-mono focus:outline-none focus:border-red-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                      Preview ID
                    </label>
                    <div className="px-3 py-2 bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 font-mono font-bold truncate">
                      {CATEGORY_PREFIX_MAP[addCategory]}-{Math.max(1, addStartNum || 1)}
                    </div>
                  </div>
                )}
              </div>

              {addMode === 'range' && (
                <div className="p-2.5 rounded-lg bg-[#09090b] border border-[#27272d] text-[11px] font-mono text-zinc-300">
                  Will add{' '}
                  <strong className="text-zinc-100">
                    {Math.max(1, Math.min(addStartNum + 24, addEndNum || addStartNum) - Math.max(1, addStartNum || 1) + 1)}
                  </strong>{' '}
                  parts: <span className="text-zinc-100">{CATEGORY_PREFIX_MAP[addCategory]}-{Math.max(1, addStartNum || 1)}</span>
                  {' '}..{' '}
                  <span className="text-zinc-100">
                    {CATEGORY_PREFIX_MAP[addCategory]}-{Math.max(Math.max(1, addStartNum || 1), Math.min(addStartNum + 24, addEndNum || addStartNum))}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                  Part Name
                </label>
                <input
                  type="text"
                  value={addPartName}
                  onChange={(e) => setAddPartName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                  Storage Cabinet
                </label>
                <input
                  type="text"
                  value={addLocation}
                  onChange={(e) => setAddLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-[#09090b] border border-[#27272d] rounded-lg text-zinc-100 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddPartsOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#1a1a1f] text-zinc-300 border border-[#27272d] hover:text-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold btn-crimson-glow"
                >
                  Add to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
  </>
);
};
