import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';

export interface L2ProtocolOption {
  value: string;
  label: string;
  description: string;
}

export const DEFAULT_L2_PROTOCOLS: L2ProtocolOption[] = [
  {
    value: '全部',
    label: '全部',
    description: '匹配所有以太网帧',
  },
  {
    value: 'ARP(0x0806)',
    label: 'ARP(0x0806)',
    description: '地址解析（IP -> MAC）',
  },
  {
    value: 'RARP(0x8035)',
    label: 'RARP(0x8035)',
    description: '反向地址解析（MAC -> IP）',
  },
  {
    value: 'LLDP(0x88CC)',
    label: 'LLDP(0x88CC)',
    description: '链路层发现协议（802.1AB）',
  },
  {
    value: 'STP(0x8181)',
    label: 'STP(0x8181)',
    description: '生成树协议（STP, HIPPI-ST 封装）',
  },
  {
    value: 'MAC_CONTROL(0x8808)',
    label: 'MAC_CONTROL(0x8808)',
    description: 'MAC 流控（802.3x PAUSE 等）',
  },
  {
    value: 'WOL(0x0842)',
    label: 'WOL(0x0842)',
    description: 'Wake-on-LAN 远程唤醒',
  },
  {
    value: 'L2ISIS(0x22F4)',
    label: 'L2ISIS(0x22F4)',
    description: 'IS-IS 路由协议的以太网封装',
  },
  {
    value: 'DLR(0x80E1)',
    label: 'DLR(0x80E1)',
    description: 'EtherNet/IP 设备级环网',
  },
  {
    value: 'VLAN(0x8100)',
    label: 'VLAN(0x8100)',
    description: 'IEEE 802.1Q 虚拟局域网标签',
  },
  {
    value: 'PPPoE_Discovery(0x8863)',
    label: 'PPPoE_Discovery(0x8863)',
    description: 'PPPoE 发现阶段协议',
  },
  {
    value: 'PPPoE_Session(0x8864)',
    label: 'PPPoE_Session(0x8864)',
    description: 'PPPoE 会话阶段协议',
  },
];

interface Layer2FilterPanelProps {
  value: string;
  onChange: (nextProtocol: string) => void;
}

export const Layer2FilterPanel: React.FC<Layer2FilterPanelProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [options, setOptions] = useState<L2ProtocolOption[]>(DEFAULT_L2_PROTOCOLS);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customProtocolName, setCustomProtocolName] = useState('');
  const [customProtocolDesc, setCustomProtocolDesc] = useState('');
  const [showHelpTip, setShowHelpTip] = useState(false);
  const dropdownWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownWrapperRef.current &&
        !dropdownWrapperRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setShowCustomInput(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = useMemo(() => {
    return (
      options.find((opt) => opt.value === value) || {
        value,
        label: value || '全部',
        description: value === '全部' || !value ? '匹配所有以太网帧' : '自定义二层协议',
      }
    );
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) || opt.description.toLowerCase().includes(q)
    );
  }, [options, searchKeyword]);

  const handleAddCustomProtocol = () => {
    const trimmed = customProtocolName.trim();
    if (!trimmed) return;
    const desc = customProtocolDesc.trim() || '自定义二层协议类型';
    const existing = options.find((o) => o.value.toLowerCase() === trimmed.toLowerCase());
    if (!existing) {
      setOptions((prev) => [
        ...prev,
        {
          value: trimmed,
          label: trimmed,
          description: desc,
        },
      ]);
    }
    onChange(trimmed);
    setCustomProtocolName('');
    setCustomProtocolDesc('');
    setShowCustomInput(false);
    setIsOpen(false);
  };

  return (
    <div className="border border-gray-200 rounded-xs bg-[#f7f8fa]">
      {/* Header Bar matching 图1 & 图3 */}
      <div className="px-4 py-2.5 bg-[#f0f2f5] border-b border-gray-200 flex items-center gap-1.5 relative">
        <span className="text-xs font-semibold text-gray-800">二层过滤器</span>
        <button
          type="button"
          onClick={() => setShowHelpTip((v) => !v)}
          onMouseEnter={() => setShowHelpTip(true)}
          onMouseLeave={() => setShowHelpTip(false)}
          className="w-3.5 h-3.5 rounded-full bg-gray-400 hover:bg-gray-500 text-white text-[10px] font-bold inline-flex items-center justify-center cursor-pointer leading-none"
          title="二层过滤器说明"
        >
          ?
        </button>

        {showHelpTip && (
          <div className="absolute left-24 top-2 z-40 w-80 p-2.5 bg-[#1b1d21] text-white text-[11px] rounded-xs shadow-lg">
            按以太网帧二层协议类型（EtherType）过滤流量，可直接选择预置二层协议、输入关键字检索或点击底部「自定义+」添加协议。
          </div>
        )}
      </div>

      {/* Body Area matching 图1 & 图3 */}
      <div className="p-4 pb-6 bg-[#f7f8fa]">
        <div className="text-xs text-gray-700 mb-3">请直接选择或搜索需要解析的协议类型</div>

        <div ref={dropdownWrapperRef} className="relative">
          {/* Trigger Button */}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className={`w-full h-8 px-3 bg-white border rounded-xs flex items-center justify-between text-xs transition-colors cursor-pointer ${
              isOpen
                ? 'border-[#0091ff] ring-1 ring-[#0091ff]/15'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <span className="text-gray-500 truncate">
              {selectedOption.label}（{selectedOption.description}）
            </span>
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            )}
          </button>

          {/* Dropdown Menu matching 图3 */}
          {isOpen && (
            <div className="absolute left-0 right-0 top-[calc(100%+7px)] z-30 bg-white border border-gray-200 rounded-xs shadow-lg">
              {/* Top center upward pointer triangle */}
              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white border-l border-t border-gray-200 rotate-45" />

              {/* Search input inside dropdown */}
              <div className="p-2 border-b border-gray-100 relative bg-white rounded-t-xs">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="请输入内容"
                  className="w-full h-7 pl-7 pr-2.5 text-xs bg-white border border-gray-200 rounded-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#0091ff]"
                />
              </div>

              {/* Scrollable options list */}
              <div className="max-h-60 overflow-y-auto divide-y divide-gray-50">
                {filteredOptions.length === 0 ? (
                  <div className="py-6 text-center text-xs text-gray-400">
                    未找到匹配的二层协议类型，可点击下方「自定义+」添加
                  </div>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = opt.value === selectedOption.value;
                    return (
                      <div
                        key={opt.value}
                        onClick={() => {
                          onChange(opt.value);
                          setIsOpen(false);
                        }}
                        className={`px-3.5 py-2 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'text-[#0091ff] bg-[#f5f9ff]/60 font-medium'
                            : 'text-gray-800 hover:bg-gray-50'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        <span
                          className={`ml-4 shrink-0 ${
                            isSelected ? 'text-[#0091ff]' : 'text-gray-400'
                          }`}
                        >
                          {opt.description}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Custom+ Bar matching 图3 */}
              <div className="px-3.5 py-2 border-t border-gray-100 bg-white rounded-b-xs">
                {!showCustomInput ? (
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(true)}
                    className="text-xs text-[#0091ff] hover:text-[#007acc] cursor-pointer font-medium"
                  >
                    自定义+
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={customProtocolName}
                      onChange={(e) => setCustomProtocolName(e.target.value)}
                      placeholder="协议名称/EtherType，如 PROFINET(0x8892)"
                      className="flex-1 min-w-[180px] h-7 px-2.5 text-xs border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                    />
                    <input
                      type="text"
                      value={customProtocolDesc}
                      onChange={(e) => setCustomProtocolDesc(e.target.value)}
                      placeholder="协议描述（选填）"
                      className="w-44 h-7 px-2.5 text-xs border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomProtocol}
                      className="px-2.5 h-7 bg-[#0091ff] hover:bg-[#007acc] text-white text-xs rounded-xs cursor-pointer"
                    >
                      确定
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCustomInput(false);
                        setCustomProtocolName('');
                        setCustomProtocolDesc('');
                      }}
                      className="px-2.5 h-7 bg-white border border-gray-300 text-gray-600 hover:bg-gray-50 text-xs rounded-xs cursor-pointer"
                    >
                      取消
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
