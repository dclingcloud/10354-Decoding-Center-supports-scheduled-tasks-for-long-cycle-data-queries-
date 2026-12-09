import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronUp, ChevronDown, Check } from 'lucide-react';
import { NetworkInterfaceOption } from '../types';

interface InterfaceSelectorDropdownProps {
  interfaces: NetworkInterfaceOption[];
  selectedIds: string[];
  onChange: (nextSelectedIds: string[]) => void;
  placeholder?: string;
  widthClass?: string;
}

/**
 * Diagonal blue plug SVG icon matching 图1 (image_138d2696.png)
 */
const BluePlugIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} shrink-0`}
  >
    {/* Prongs (top-right) */}
    <path
      d="M10.2 2.3L12.1 4.2M11.8 3.9L13.7 5.8"
      stroke="#2b85e4"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M9.5 3.8L11.2 2.1M12.2 6.5L13.9 4.8"
      stroke="#2b85e4"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Plug body (diagonal) */}
    <path
      d="M6.2 4.8L11.2 9.8C11.7 10.3 11.7 11.1 11.2 11.6L9.6 13.2C8.4 14.4 6.5 14.4 5.3 13.2L2.8 10.7C1.6 9.5 1.6 7.6 2.8 6.4L4.4 4.8C4.9 4.3 5.7 4.3 6.2 4.8Z"
      fill="#2b85e4"
    />
    {/* Cord tail (bottom-left) */}
    <path
      d="M4.1 11.9L1.8 14.2"
      stroke="#2b85e4"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Custom filled circle check icon for "已选"
 */
const FilledCheckCircleIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
    <circle cx="8" cy="8" r="6.5" fill={active ? '#2b85e4' : '#8c96a6'} />
    <path
      d="M5.2 8.1L7.1 10L10.8 6.2"
      stroke="#ffffff"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Custom filled circle cross icon for "未选"
 */
const FilledXCircleIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
    <circle cx="8" cy="8" r="6.5" fill={active ? '#2b85e4' : '#8c96a6'} />
    <path
      d="M5.7 5.7L10.3 10.3M10.3 5.7L5.7 10.3"
      stroke="#ffffff"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Custom broom/brush icon for "清除" matching 图1
 */
const BroomClearIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
    <path
      d="M7.2 2.2H8.8V5.5H7.2V2.2Z"
      fill="#8c96a6"
    />
    <path
      d="M4.2 5.5H11.8C12.2 5.5 12.5 5.8 12.5 6.2V8.2H3.5V6.2C3.5 5.8 3.8 5.5 4.2 5.5Z"
      fill="#8c96a6"
    />
    <path
      d="M3.5 8.8H12.5L13.2 13.5H10.6L10.2 11.2H9.3L9.1 13.5H6.9L6.7 11.2H5.8L5.4 13.5H2.8L3.5 8.8Z"
      fill="#8c96a6"
    />
  </svg>
);

export const InterfaceSelectorDropdown: React.FC<InterfaceSelectorDropdownProps> = ({
  interfaces,
  selectedIds,
  onChange,
  placeholder = '请选择对象接口',
  widthClass = 'w-[340px]',
}) => {
  const [open, setOpen] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [viewMode, setViewMode] = useState<'all' | 'selected' | 'unselected'>('all');
  // By default, match 图1 where 接口分析组 can be expanded/collapsed and 接口 is expanded
  const [groupExpanded, setGroupExpanded] = useState<boolean>(false);
  const [interfaceExpanded, setInterfaceExpanded] = useState<boolean>(true);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearchKeyword('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Separate items into 接口分析组 (category === 'group') and 接口 (category === 'interface')
  const allGroupItems = useMemo(
    () => interfaces.filter((item) => item.category === 'group'),
    [interfaces]
  );
  const allInterfaceItems = useMemo(
    () => interfaces.filter((item) => item.category === 'interface'),
    [interfaces]
  );

  // Apply search keyword and 已选 / 未选 view filter
  const filterItem = (item: NetworkInterfaceOption) => {
    if (viewMode === 'selected' && !selectedSet.has(item.id)) return false;
    if (viewMode === 'unselected' && selectedSet.has(item.id)) return false;
    if (searchKeyword.trim()) {
      const q = searchKeyword.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.lineType.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const visibleGroupItems = useMemo(
    () => allGroupItems.filter(filterItem),
    [allGroupItems, viewMode, selectedSet, searchKeyword]
  );

  const visibleInterfaceItems = useMemo(
    () => allInterfaceItems.filter(filterItem),
    [allInterfaceItems, viewMode, selectedSet, searchKeyword]
  );

  // Selected items summary for trigger display
  const selectedObjects = useMemo(
    () => interfaces.filter((i) => selectedSet.has(i.id)),
    [interfaces, selectedSet]
  );

  const triggerDisplayText = useMemo(() => {
    if (selectedObjects.length === 0) return '';
    if (selectedObjects.length === 1) return selectedObjects[0].name;
    return `${selectedObjects[0].name} 等 ${selectedObjects.length} 项`;
  }, [selectedObjects]);

  // Toggle single item checkbox
  const handleToggleItem = (id: string) => {
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  // Toggle all items in a category
  const handleToggleCategoryAll = (categoryItems: NetworkInterfaceOption[]) => {
    if (categoryItems.length === 0) return;
    const allChecked = categoryItems.every((i) => selectedSet.has(i.id));
    if (allChecked) {
      const removeIds = new Set(categoryItems.map((i) => i.id));
      onChange(selectedIds.filter((id) => !removeIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      categoryItems.forEach((i) => next.add(i.id));
      onChange(Array.from(next));
    }
  };

  const isGroupAllChecked =
    visibleGroupItems.length > 0 && visibleGroupItems.every((i) => selectedSet.has(i.id));
  const isGroupPartialChecked =
    !isGroupAllChecked && visibleGroupItems.some((i) => selectedSet.has(i.id));

  const isInterfaceAllChecked =
    visibleInterfaceItems.length > 0 &&
    visibleInterfaceItems.every((i) => selectedSet.has(i.id));
  const isInterfacePartialChecked =
    !isInterfaceAllChecked && visibleInterfaceItems.some((i) => selectedSet.has(i.id));

  const renderCheckbox = (checked: boolean, indeterminate = false) => (
    <span
      className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center transition-colors shrink-0 ${
        checked || indeterminate
          ? 'bg-[#2b85e4] border-[#2b85e4] text-white'
          : 'bg-white border-[#dcdfe6] hover:border-[#2b85e4]'
      }`}
    >
      {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
      {!checked && indeterminate && <span className="w-2 h-0.5 bg-white rounded-full" />}
    </span>
  );

  return (
    <div className={`relative ${widthClass}`} ref={containerRef}>
      {/* Trigger Input Box (faithful to 图1) */}
      <div
        onClick={() => setOpen((v) => !v)}
        className={`w-full h-8 px-3 text-xs border rounded-xs bg-white flex items-center justify-between cursor-pointer transition-colors ${
          open ? 'border-[#dcdfe6]' : 'border-[#dcdfe6] hover:border-[#c0c4cc]'
        }`}
      >
        {open ? (
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => {
              setSearchKeyword(e.target.value);
              if (e.target.value.trim()) {
                setGroupExpanded(true);
                setInterfaceExpanded(true);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            placeholder={triggerDisplayText || placeholder}
            className={`w-full bg-transparent text-xs focus:outline-none ${
              triggerDisplayText && !searchKeyword
                ? 'placeholder:text-gray-700'
                : 'placeholder:text-[#c0c4cc]'
            } text-gray-800`}
          />
        ) : (
          <span
            className={`truncate select-none ${
              triggerDisplayText ? 'text-gray-800' : 'text-[#c0c4cc]'
            }`}
            title={selectedObjects.map((o) => o.name).join('，')}
          >
            {triggerDisplayText || placeholder}
          </span>
        )}
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 text-[#a8abb2] shrink-0 ml-2" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-[#a8abb2] shrink-0 ml-2" />
        )}
      </div>

      {/* Dropdown Popover Panel (faithful to 图1) */}
      {open && (
        <div className="absolute left-0 top-[40px] z-40 w-full bg-white border border-[#e4e7ed] rounded-xs shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
          {/* Top Center Pointer Triangle */}
          <div className="w-2.5 h-2.5 bg-[#eef1f6] border-l border-t border-[#e4e7ed] rotate-45 absolute -top-[6px] left-1/2 -translate-x-1/2 z-10" />

          {/* Top Action Bar: 已选 | 未选 | 清除 */}
          <div className="relative z-20 h-9 bg-[#eef1f6] border-b border-[#e4e7ed] px-3 flex items-center justify-center text-xs text-[#7a8599] select-none">
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === 'selected' ? 'all' : 'selected'))
              }
              className={`flex-1 flex items-center justify-center gap-1.5 py-1 hover:text-[#2b85e4] transition-colors cursor-pointer ${
                viewMode === 'selected' ? 'text-[#2b85e4] font-medium' : ''
              }`}
              title="筛选查看已选中的接口与接口分析组"
            >
              <FilledCheckCircleIcon active={viewMode === 'selected'} />
              <span>已选{selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
            </button>

            <span className="h-3.5 w-px bg-[#cfd6e2]" />

            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === 'unselected' ? 'all' : 'unselected'))
              }
              className={`flex-1 flex items-center justify-center gap-1.5 py-1 hover:text-[#2b85e4] transition-colors cursor-pointer ${
                viewMode === 'unselected' ? 'text-[#2b85e4] font-medium' : ''
              }`}
              title="筛选查看未选中的接口与接口分析组"
            >
              <FilledXCircleIcon active={viewMode === 'unselected'} />
              <span>未选</span>
            </button>

            <span className="h-3.5 w-px bg-[#cfd6e2]" />

            <button
              type="button"
              onClick={() => {
                onChange([]);
                setViewMode('all');
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-1 hover:text-[#2b85e4] transition-colors cursor-pointer"
              title="清除全部已选项"
            >
              <BroomClearIcon />
              <span>清除</span>
            </button>
          </div>

          {/* Scrollable Tree List: 接口分析组 (21条) & 接口 (20条) */}
          <div className="max-h-[270px] overflow-y-auto py-1 select-none">
            {/* Section 1: 接口分析组 (21条) */}
            <div>
              <div
                onClick={() => setGroupExpanded((v) => !v)}
                className="h-8 px-3.5 flex items-center justify-between hover:bg-[#f5f7fa] cursor-pointer text-xs text-[#4e5969]"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCategoryAll(visibleGroupItems);
                      if (!groupExpanded) setGroupExpanded(true);
                    }}
                  >
                    {renderCheckbox(isGroupAllChecked, isGroupPartialChecked)}
                  </div>
                  <span className="font-medium">
                    接口分析组 ({visibleGroupItems.length}条)
                  </span>
                </div>
                {groupExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#7a8599]" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 text-[#7a8599]" />
                )}
              </div>

              {groupExpanded && (
                <div>
                  {visibleGroupItems.length === 0 ? (
                    <div className="py-2 px-8 text-[11px] text-gray-400">
                      暂无匹配的接口分析组
                    </div>
                  ) : (
                    visibleGroupItems.map((item) => {
                      const isChecked = selectedSet.has(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleToggleItem(item.id)}
                          className={`h-8 px-3.5 flex items-center gap-2.5 text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-[#f2f4f8] text-gray-900 font-medium'
                              : 'text-[#333333] hover:bg-[#f2f4f8]'
                          }`}
                        >
                          {renderCheckbox(isChecked)}
                          <BluePlugIcon />
                          <span className="truncate">{item.name}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Section 2: 接口 (20条) */}
            <div>
              <div
                onClick={() => setInterfaceExpanded((v) => !v)}
                className="h-8 px-3.5 flex items-center justify-between hover:bg-[#f5f7fa] cursor-pointer text-xs text-[#4e5969]"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCategoryAll(visibleInterfaceItems);
                      if (!interfaceExpanded) setInterfaceExpanded(true);
                    }}
                  >
                    {renderCheckbox(isInterfaceAllChecked, isInterfacePartialChecked)}
                  </div>
                  <span className="font-medium">
                    接口 ({visibleInterfaceItems.length}条)
                  </span>
                </div>
                {interfaceExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#7a8599]" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 text-[#7a8599]" />
                )}
              </div>

              {interfaceExpanded && (
                <div>
                  {visibleInterfaceItems.length === 0 ? (
                    <div className="py-2 px-8 text-[11px] text-gray-400">
                      暂无匹配的接口
                    </div>
                  ) : (
                    visibleInterfaceItems.map((item) => {
                      const isChecked = selectedSet.has(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleToggleItem(item.id)}
                          className={`h-8 px-3.5 flex items-center gap-2.5 text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-[#f2f4f8] text-gray-900 font-medium'
                              : 'text-[#333333] hover:bg-[#f2f4f8]'
                          }`}
                        >
                          {renderCheckbox(isChecked)}
                          <BluePlugIcon />
                          <span className="truncate">{item.name}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
